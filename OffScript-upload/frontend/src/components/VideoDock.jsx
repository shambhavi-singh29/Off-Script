import { useEffect, useRef, useState } from "react";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  PhoneCall,
  PhoneOff
} from "lucide-react";

const ICE_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

export default function VideoDock({ socket, roomId, userName, role, remotePeer }) {
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);

  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [sharingScreen, setSharingScreen] = useState(false);
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [mediaNotice, setMediaNotice] = useState("");

  function cleanupCall() {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    setInCall(false);
    setSharingScreen(false);
    setRemoteHasVideo(false);
  }

  function createPeerConnection() {
    if (pcRef.current) return pcRef.current;

    const pc = new RTCPeerConnection(ICE_CONFIG);

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit("webrtc-ice-candidate", {
          roomId,
          candidate: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setRemoteHasVideo(true);
      }
    };

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pcRef.current = pc;
    return pc;
  }

  async function ensureLocalStream() {
    if (localStreamRef.current) return localStreamRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setCamOn(true);
      setMicOn(true);
      setInCall(true);
      setMediaNotice("");
      return stream;
    } catch {
      setMediaNotice("Camera/mic unavailable — running in audio-free studio mode.");
      return null;
    }
  }

  async function startCall() {
    const stream = await ensureLocalStream();
    if (!stream || !socket) return;

    const pc = createPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("webrtc-offer", { roomId, offer });
  }

  function toggleMic() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micOn;
    stream.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicOn(next);
  }

  function toggleCam() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camOn;
    stream.getVideoTracks().forEach((t) => (t.enabled = next));
    setCamOn(next);
  }

  async function toggleScreenShare() {
    if (!inCall) {
      await startCall();
    }
    try {
      if (!sharingScreen) {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: true
        });
        const screenTrack = screenStream.getVideoTracks()[0];
        const sender = pcRef.current
          ?.getSenders()
          .find((s) => s.track && s.track.kind === "video");

        if (sender) await sender.replaceTrack(screenTrack);
        if (localVideoRef.current) localVideoRef.current.srcObject = screenStream;

        setSharingScreen(true);
        screenTrack.onended = () => restoreCameraTrack();
      } else {
        await restoreCameraTrack();
      }
    } catch {
      // User cancelled screen picker
    }
  }

  async function restoreCameraTrack() {
    const camTrack = localStreamRef.current?.getVideoTracks()[0];
    const sender = pcRef.current
      ?.getSenders()
      .find((s) => s.track && s.track.kind === "video");

    if (sender && camTrack) await sender.replaceTrack(camTrack);
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
    setSharingScreen(false);
  }

  useEffect(() => {
    if (!socket) return;

    const handleOffer = async ({ offer }) => {
      await ensureLocalStream();
      const pc = createPeerConnection();
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("webrtc-answer", { roomId, answer });
    };

    const handleAnswer = async ({ answer }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const handleIce = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale ICE candidates
        }
      }
    };

    const handlePeerLeft = () => {
      setRemoteHasVideo(false);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    };

    socket.on("webrtc-offer", handleOffer);
    socket.on("webrtc-answer", handleAnswer);
    socket.on("webrtc-ice-candidate", handleIce);
    socket.on("peer-left", handlePeerLeft);

    return () => {
      socket.off("webrtc-offer", handleOffer);
      socket.off("webrtc-answer", handleAnswer);
      socket.off("webrtc-ice-candidate", handleIce);
      socket.off("peer-left", handlePeerLeft);
      cleanupCall();
    };
  }, [socket, roomId]);

  const localInitial = (userName || "Y")[0].toUpperCase();
  const remoteInitial = (remotePeer?.userName || "?")[0].toUpperCase();

  return (
    <div className="video-dock">
      <div className="video-grid">
        <div className="video-tile">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            style={{ display: inCall && (camOn || sharingScreen) ? "block" : "none" }}
          />
          {(!inCall || (!camOn && !sharingScreen)) && (
            <div className="video-avatar">
              <div className="avatar-circle">{localInitial}</div>
              <span>{inCall ? "Camera Off" : "Camera Standby"}</span>
            </div>
          )}
          <span className="video-label">
            {userName} ({role === "interviewer" ? "You · Host" : "You"})
          </span>
        </div>

        <div className="video-tile">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            style={{ display: remoteHasVideo ? "block" : "none" }}
          />
          {!remoteHasVideo && (
            <div className="video-avatar">
              <div
                className="avatar-circle"
                style={{
                  background: remotePeer ? "rgba(16,185,129,0.16)" : undefined,
                  borderColor: remotePeer ? "rgba(16,185,129,0.4)" : undefined,
                  color: remotePeer ? "#6ee7b7" : undefined
                }}
              >
                {remoteInitial}
              </div>
              <span>{remotePeer ? "Peer Connected" : "Waiting for peer..."}</span>
            </div>
          )}
          <span className="video-label">
            {remotePeer ? `${remotePeer.userName} (${remotePeer.role})` : "Open Slot"}
          </span>
        </div>
      </div>

      <div className="video-controls">
        <div className="control-group">
          {!inCall ? (
            <button className="btn btn-emerald btn-sm" onClick={startCall}>
              <PhoneCall size={13} />
              Start Video
            </button>
          ) : (
            <button className="btn btn-danger btn-sm" onClick={cleanupCall}>
              <PhoneOff size={13} />
              End Video
            </button>
          )}
        </div>

        <div className="control-group">
          <button
            className={`icon-btn ${inCall && !micOn ? "off" : ""}`}
            onClick={toggleMic}
            title={micOn ? "Mute Mic" : "Unmute Mic"}
            disabled={!inCall}
          >
            {micOn ? <Mic size={15} /> : <MicOff size={15} />}
          </button>
          <button
            className={`icon-btn ${inCall && !camOn ? "off" : ""}`}
            onClick={toggleCam}
            title={camOn ? "Turn Camera Off" : "Turn Camera On"}
            disabled={!inCall}
          >
            {camOn ? <Video size={15} /> : <VideoOff size={15} />}
          </button>
          <button
            className={`icon-btn ${sharingScreen ? "active" : ""}`}
            onClick={toggleScreenShare}
            title="Share Screen"
          >
            <MonitorUp size={15} />
          </button>
        </div>
      </div>

      {mediaNotice && (
        <div style={{ marginTop: 7, fontSize: 11, color: "#fcd34d" }}>
          {mediaNotice}
        </div>
      )}
    </div>
  );
}