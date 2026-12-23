import { useEffect, useState } from "react";
import { createRoom, fetchProblems } from "./api";
import Lobby from "./components/Lobby";
import Studio from "./components/Studio";

export default function App() {
  const [problems, setProblems] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchProblems()
      .then((list) => {
        if (active) setProblems(list);
      })
      .catch(() => {
        if (active) {
          setError("Could not reach backend on http://localhost:8080. Make sure backend is running.");
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateRoom({ userName, role, problemId }) {
    setError("");
    setLoading(true);
    try {
      const data = await createRoom(problemId);
      setSession({
        roomId: data.roomId,
        userName,
        role
      });
    } catch (err) {
      setError(err.message || "Failed to create room.");
    } finally {
      setLoading(false);
    }
  }

  function handleJoinRoom({ userName, role, roomId }) {
    setError("");
    setSession({
      roomId: roomId.toUpperCase(),
      userName,
      role
    });
  }

  function handleLeave() {
    setSession(null);
  }

  if (session) {
    return <Studio session={session} problems={problems} onLeave={handleLeave} />;
  }

  return (
    <Lobby
      problems={problems}
      onCreateRoom={handleCreateRoom}
      onJoinRoom={handleJoinRoom}
      loading={loading}
      error={error}
    />
  );
}