import { useState } from "react";
import {
  Code2,
  Video,
  ClipboardCheck,
  FileText,
  ArrowRight,
  Sparkles,
  Users
} from "lucide-react";

export default function Lobby({ problems, onCreateRoom, onJoinRoom, loading, error }) {
  const [userName, setUserName] = useState("Shambhavi");
  const [role, setRole] = useState("interviewer");
  const [problemId, setProblemId] = useState(problems[0]?.id || "lru-cache");
  const [joinCode, setJoinCode] = useState("");

  function handleCreate(e) {
    e.preventDefault();
    if (!userName.trim()) return;
    onCreateRoom({
      userName: userName.trim(),
      role,
      problemId: problemId || problems[0]?.id || "lru-cache"
    });
  }

  function handleJoin(e) {
    e.preventDefault();
    if (!userName.trim() || !joinCode.trim()) return;
    onJoinRoom({
      userName: userName.trim(),
      role,
      roomId: joinCode.trim().toUpperCase()
    });
  }

  return (
    <div className="lobby-shell">
      <nav className="lobby-nav">
        <div className="brand">
          <div className="brand-mark">
            <Code2 size={18} />
          </div>
          <span>OffScript</span>
          <span className="pill pill-accent">Mock-Interview Studio</span>
        </div>
        <span className="pill pill-emerald">● Live WebRTC + Socket.io</span>
      </nav>

      <main className="lobby-grid">
        <section className="lobby-hero">
          <span className="pill">Built for 1-on-1 technical screens</span>
          <h1>Run realistic coding interviews without tab chaos.</h1>
          <p>
            Pair peer-to-peer WebRTC video with a real-time collaborative code pad,
            live JavaScript execution, a private interviewer scoring rubric, and
            one-click structured feedback reports.
          </p>

          <div className="feature-list">
            <div className="feature-card">
              <Code2 size={18} color="#818cf8" />
              <h4>Live Synced Editor</h4>
              <p>Keystrokes, problem switches, and JS console output stay synced across peers.</p>
            </div>
            <div className="feature-card">
              <Video size={18} color="#34d399" />
              <h4>1-on-1 WebRTC Studio</h4>
              <p>Docked camera tiles, mic/cam toggles, and one-click screen sharing.</p>
            </div>
            <div className="feature-card">
              <ClipboardCheck size={18} color="#fbbf24" />
              <h4>Private Rubric Drawer</h4>
              <p>Interviewer-only scoring sliders, problem hints, and timestamped notes.</p>
            </div>
            <div className="feature-card">
              <FileText size={18} color="#fb7185" />
              <h4>Instant Feedback Brief</h4>
              <p>Compile scores, verdict, notes, and final code snapshot into a printable PDF.</p>
            </div>
          </div>
        </section>

        <section className="lobby-card">
          <h2>Enter Studio</h2>
          <p className="sub">Start a new room or join an active session with a code.</p>

          <form onSubmit={handleCreate}>
            <div className="field">
              <label>Your Display Name</label>
              <input
                className="input"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g., Shambhavi"
                required
              />
            </div>

            <div className="field">
              <label>Select Role</label>
              <div className="role-toggle">
                <button
                  type="button"
                  className={`role-option ${role === "interviewer" ? "active" : ""}`}
                  onClick={() => setRole("interviewer")}
                >
                  <strong>Interviewer</strong>
                  <span>Timer control, hints & private rubric</span>
                </button>
                <button
                  type="button"
                  className={`role-option ${role === "candidate" ? "active" : ""}`}
                  onClick={() => setRole("candidate")}
                >
                  <strong>Candidate</strong>
                  <span>Clean editor, runner & live video</span>
                </button>
              </div>
            </div>

            <div className="field">
              <label>Starter Coding Problem</label>
              <select
                className="select"
                value={problemId}
                onChange={(e) => setProblemId(e.target.value)}
              >
                {problems.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.difficulty} · {p.durationMins}m)
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p style={{ color: "#fda4af", fontSize: 12, marginBottom: 12 }}>{error}</p>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: "100%" }}
              disabled={loading || !userName.trim()}
            >
              <Sparkles size={15} />
              {loading ? "Creating Room..." : "Create New Interview Room"}
              <ArrowRight size={15} />
            </button>
          </form>

          <div className="divider">or join existing room</div>

          <form onSubmit={handleJoin} className="join-row">
            <input
              className="input"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Room code (e.g. DEMO01)"
              maxLength={8}
            />
            <button
              type="submit"
              className="btn btn-ghost"
              disabled={!joinCode.trim() || !userName.trim()}
            >
              <Users size={15} />
              Join
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}