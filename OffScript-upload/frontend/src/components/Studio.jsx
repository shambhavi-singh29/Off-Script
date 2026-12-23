import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  Code2,
  Copy,
  Check,
  Play,
  Pause,
  RotateCcw,
  Terminal,
  ClipboardCheck,
  Lightbulb,
  MessageSquare,
  Send,
  FileText,
  LogOut,
  ChevronDown,
  ChevronUp,
  Lock,
  Users,
  StickyNote
} from "lucide-react";
import { API_BASE, runCode } from "../api";
import VideoDock from "./VideoDock";
import FeedbackModal from "./FeedbackModal";

const DEFAULT_RUBRIC = [
  { id: "problem_solving", label: "Problem Solving & Approach", score: 0, max: 5, note: "" },
  { id: "code_quality", label: "Code Quality & Edge Cases", score: 0, max: 5, note: "" },
  { id: "complexity", label: "Time & Space Complexity", score: 0, max: 5, note: "" },
  { id: "communication", label: "Communication & Trade-offs", score: 0, max: 5, note: "" }
];

const VERDICTS = ["Strong Hire", "Hire", "Leaning No", "No Hire"];

function formatTime(totalSec) {
  const safe = Math.max(0, Number(totalSec) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function Studio({ session, problems, onLeave }) {
  const { roomId, userName, role } = session;
  const isInterviewer = role === "interviewer";

  const [socket, setSocket] = useState(null);
  const [problemId, setProblemId] = useState(problems[0]?.id || "lru-cache");
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(problems[0]?.starterCode?.javascript || "");
  const [timer, setTimer] = useState({
    remainingSec: (problems[0]?.durationMins || 35) * 60,
    running: false
  });
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");

  // Private interviewer state
  const [rubric, setRubric] = useState(DEFAULT_RUBRIC);
  const [interviewerNotes, setInterviewerNotes] = useState("");
  const [verdict, setVerdict] = useState("Pending");

  // Candidate personal scratchpad
  const [scratchpad, setScratchpad] = useState(
    "// Jot down approach, edge cases, or Big-O notes here...\n"
  );

  // UI state
  const [copied, setCopied] = useState(false);
  const [showPrompt, setShowPrompt] = useState(true);
  const [activeTab, setActiveTab] = useState(isInterviewer ? "rubric" : "chat");
  const [running, setRunning] = useState(false);
  const [consoleState, setConsoleState] = useState({
    success: true,
    output: ["Ready. Click 'Run Code' to execute JavaScript in the sandbox."],
    durationMs: null
  });
  const [reportOpen, setReportOpen] = useState(false);

  const lineNumRef = useRef(null);
  const chatEndRef = useRef(null);

  const currentProblem = useMemo(
    () => problems.find((p) => p.id === problemId) || problems[0],
    [problems, problemId]
  );

  const remotePeer = useMemo(
    () => participants.find((p) => p.socketId !== socket?.id) || null,
    [participants, socket]
  );

  const candidateName = useMemo(() => {
    if (!isInterviewer) return userName;
    const found = participants.find((p) => p.role === "candidate");
    return found?.userName || remotePeer?.userName || "Candidate";
  }, [isInterviewer, userName, participants, remotePeer]);

  const interviewerName = useMemo(() => {
    if (isInterviewer) return userName;
    const found = participants.find((p) => p.role === "interviewer");
    return found?.userName || "Interviewer";
  }, [isInterviewer, userName, participants]);

  // Connect Socket.io & sync room state
  useEffect(() => {
    const s = io(API_BASE, { transports: ["websocket", "polling"] });
    setSocket(s);

    s.on("connect", () => {
      s.emit("join-room", { roomId, userName, role });
    });

    s.on("room-state", (state) => {
      setProblemId(state.problemId);
      setLanguage(state.language || "javascript");
      setCode(state.code || "");
      if (state.timer) setTimer(state.timer);
      setParticipants(state.participants || []);
      setMessages(state.messages || []);
      if (state.rubric) setRubric(state.rubric);
      if (typeof state.interviewerNotes === "string") {
        setInterviewerNotes(state.interviewerNotes);
      }
      if (state.verdict) setVerdict(state.verdict);
    });

    s.on("peer-joined", ({ participants: list }) => {
      setParticipants(list || []);
    });

    s.on("peer-left", ({ participants: list }) => {
      setParticipants(list || []);
    });

    s.on("code-change", ({ code: nextCode, language: nextLang }) => {
      if (typeof nextCode === "string") setCode(nextCode);
      if (nextLang) setLanguage(nextLang);
    });

    s.on("problem-change", ({ problemId: nextPid, code: nextCode, timer: nextTimer }) => {
      setProblemId(nextPid);
      if (typeof nextCode === "string") setCode(nextCode);
      if (nextTimer) setTimer(nextTimer);
    });

    s.on("timer-update", ({ timer: nextTimer }) => {
      if (nextTimer) setTimer(nextTimer);
    });

    s.on("chat-message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      s.disconnect();
    };
  }, [roomId, userName, role]);

  // Local 1-second timer tick when running
  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => {
      setTimer((prev) => {
        if (!prev.running) return prev;
        if (prev.remainingSec <= 1) {
          return { remainingSec: 0, running: false };
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timer.running]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeTab]);

  function copyRoomCode() {
    navigator.clipboard?.writeText(roomId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  function handleCodeChange(nextCode) {
    setCode(nextCode);
    socket?.emit("code-change", { roomId, code: nextCode, language });
  }

  function handleLanguageChange(nextLang) {
    const starter = currentProblem?.starterCode?.[nextLang] || code;
    setLanguage(nextLang);
    setCode(starter);
    socket?.emit("code-change", { roomId, code: starter, language: nextLang });
  }

  function handleProblemChange(nextPid) {
    setProblemId(nextPid);
    socket?.emit("problem-change", { roomId, problemId: nextPid });
  }

  function handleResetCode() {
    const starter = currentProblem?.starterCode?.[language] || "";
    setCode(starter);
    socket?.emit("code-change", { roomId, code: starter, language });
  }

  function handleEditorKeyDown(e) {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      const next = code.slice(0, start) + "  " + code.slice(end);
      handleCodeChange(next);
      requestAnimationFrame(() => {
        e.target.selectionStart = e.target.selectionEnd = start + 2;
      });
    }
  }

  async function handleRunCode() {
    setRunning(true);
    try {
      const res = await runCode(roomId, { code, language });
      setConsoleState({
        success: res.success,
        output: res.output || [],
        durationMs: res.durationMs
      });
    } catch (err) {
      setConsoleState({
        success: false,
        output: [`Error contacting sandbox: ${err.message}`],
        durationMs: null
      });
    } finally {
      setRunning(false);
    }
  }

  function toggleTimer() {
    const next = { ...timer, running: !timer.running };
    setTimer(next);
    socket?.emit("timer-update", { roomId, timer: next });
  }

  function resetTimer() {
    const next = {
      remainingSec: (currentProblem?.durationMins || 35) * 60,
      running: false
    };
    setTimer(next);
    socket?.emit("timer-update", { roomId, timer: next });
  }

  function syncRubric(nextRubric, nextNotes, nextVerdict) {
    socket?.emit("rubric-update", {
      roomId,
      rubric: nextRubric,
      interviewerNotes: nextNotes,
      verdict: nextVerdict
    });
  }

  function updateRubricItem(id, patch) {
    const next = rubric.map((r) => (r.id === id ? { ...r, ...patch } : r));
    setRubric(next);
    syncRubric(next, interviewerNotes, verdict);
  }

  function handleNotesChange(val) {
    setInterviewerNotes(val);
    syncRubric(rubric, val, verdict);
  }

  function handleVerdictChange(val) {
    setVerdict(val);
    syncRubric(rubric, interviewerNotes, val);
  }

  function sendChat(e) {
    e.preventDefault();
    if (!chatInput.trim() || !socket) return;
    socket.emit("chat-message", { roomId, text: chatInput.trim() });
    setChatInput("");
  }

  function sendHintToChat(hintText) {
    if (!socket) return;
    socket.emit("chat-message", { roomId, text: `Hint: ${hintText}` });
    setActiveTab("chat");
  }

  const lineCount = Math.max(20, code.split("\n").length);
  const totalScore = rubric.reduce((sum, r) => sum + Number(r.score || 0), 0);
  const maxScore = rubric.reduce((sum, r) => sum + Number(r.max || 5), 0);

  return (
    <div className="studio-shell">
      {/* Top Studio Bar */}
      <header className="studio-topbar">
        <div className="topbar-left">
          <div className="brand">
            <div className="brand-mark" style={{ width: 28, height: 28 }}>
              <Code2 size={15} />
            </div>
            <span>OffScript</span>
          </div>

          <button className="room-chip" onClick={copyRoomCode} title="Copy Room Code">
            <span>ROOM {roomId}</span>
            {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
          </button>

          <span className="pill">
            <Users size={12} /> {participants.length || 1} online
          </span>

          <span className={`pill ${isInterviewer ? "pill-accent" : "pill-emerald"}`}>
            {isInterviewer ? "Interviewer Mode" : "Candidate Mode"}
          </span>
        </div>

        <div className="topbar-center">
          <div className="timer-box">
            <span
              className={`timer-readout ${timer.remainingSec <= 300 ? "urgent" : ""}`}
            >
              {formatTime(timer.remainingSec)}
            </span>
            {isInterviewer && (
              <>
                <button
                  className="icon-btn"
                  style={{ width: 28, height: 28 }}
                  onClick={toggleTimer}
                  title={timer.running ? "Pause Timer" : "Start Timer"}
                >
                  {timer.running ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  className="icon-btn"
                  style={{ width: 28, height: 28 }}
                  onClick={resetTimer}
                  title="Reset Timer"
                >
                  <RotateCcw size={13} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="topbar-right">
          {isInterviewer && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setReportOpen(true)}
            >
              <FileText size={14} />
              Feedback Brief
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onLeave}>
            <LogOut size={14} />
            Leave
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="studio-main">
        {/* Left 65%: Problem + Collaborative Editor + Console */}
        <section className="left-pane">
          <div className="problem-bar">
            <div className="problem-header">
              <div className="problem-title-row">
                <strong style={{ fontSize: 15 }}>
                  {currentProblem?.title || "Coding Challenge"}
                </strong>
                <span
                  className={`pill ${
                    currentProblem?.difficulty === "Easy"
                      ? "pill-emerald"
                      : currentProblem?.difficulty === "Hard"
                      ? "pill-rose"
                      : "pill-amber"
                  }`}
                >
                  {currentProblem?.difficulty || "Medium"}
                </span>
                <span className="pill">{currentProblem?.category}</span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {isInterviewer && (
                  <select
                    className="select"
                    style={{ width: "auto", padding: "5px 10px", fontSize: 12 }}
                    value={problemId}
                    onChange={(e) => handleProblemChange(e.target.value)}
                  >
                    {problems.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowPrompt((v) => !v)}
                >
                  {showPrompt ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  {showPrompt ? "Hide Prompt" : "Show Prompt"}
                </button>
              </div>
            </div>

            {showPrompt && currentProblem && (
              <div className="problem-body">
                {currentProblem.prompt}
                {currentProblem.examples?.map((ex, idx) => (
                  <div key={idx} className="problem-example">
                    {ex}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="editor-toolbar">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <select
                className="select"
                style={{ width: 132, padding: "5px 9px", fontSize: 12 }}
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python (Dry-Run)</option>
              </select>

              <button className="btn btn-ghost btn-sm" onClick={handleResetCode}>
                <RotateCcw size={13} />
                Reset Starter
              </button>
            </div>

            <button
              className="btn btn-emerald btn-sm"
              onClick={handleRunCode}
              disabled={running}
            >
              <Play size={13} />
              {running ? "Running..." : "Run Code"}
            </button>
          </div>

          <div className="editor-wrap">
            <div className="line-numbers" ref={lineNumRef}>
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1}>{i + 1}</div>
              ))}
            </div>
            <textarea
              className="code-textarea"
              spellCheck={false}
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={(e) => {
                if (lineNumRef.current) {
                  lineNumRef.current.scrollTop = e.target.scrollTop;
                }
              }}
            />
          </div>

          <div className="console-pane">
            <div className="console-header">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Terminal size={13} />
                Console Output
                {consoleState.durationMs !== null && (
                  <span
                    className={`pill ${
                      consoleState.success ? "pill-emerald" : "pill-rose"
                    }`}
                  >
                    {consoleState.success ? "OK" : "Error"} · {consoleState.durationMs}ms
                  </span>
                )}
              </span>

              <button
                className="btn btn-ghost btn-sm"
                style={{ padding: "3px 8px", fontSize: 11 }}
                onClick={() =>
                  setConsoleState({ success: true, output: [], durationMs: null })
                }
              >
                Clear
              </button>
            </div>

            <div className="console-output">
              {consoleState.output.length === 0 ? (
                <span style={{ color: "var(--text-dim)" }}>
                  Console cleared. Run your code to inspect logs.
                </span>
              ) : (
                consoleState.output.map((line, i) => (
                  <div
                    key={i}
                    style={{
                      color:
                        !consoleState.success && i === consoleState.output.length - 1
                          ? "#fda4af"
                          : "#cbd5e1"
                    }}
                  >
                    <span style={{ color: "#475569", marginRight: 8 }}>&gt;</span>
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Right 35%: Docked Video + Rubric/Hints/Chat */}
        <aside className="right-pane">
          <VideoDock
            socket={socket}
            roomId={roomId}
            userName={userName}
            role={role}
            remotePeer={remotePeer}
          />

          <div className="dock-tabs">
            {isInterviewer ? (
              <>
                <button
                  className={`dock-tab ${activeTab === "rubric" ? "active" : ""}`}
                  onClick={() => setActiveTab("rubric")}
                >
                  <ClipboardCheck size={14} />
                  Rubric
                </button>
                <button
                  className={`dock-tab ${activeTab === "hints" ? "active" : ""}`}
                  onClick={() => setActiveTab("hints")}
                >
                  <Lightbulb size={14} />
                  Hints
                </button>
                <button
                  className={`dock-tab ${activeTab === "chat" ? "active" : ""}`}
                  onClick={() => setActiveTab("chat")}
                >
                  <MessageSquare size={14} />
                  Chat
                </button>
              </>
            ) : (
              <>
                <button
                  className={`dock-tab ${activeTab === "chat" ? "active" : ""}`}
                  onClick={() => setActiveTab("chat")}
                >
                  <MessageSquare size={14} />
                  Live Chat
                </button>
                <button
                  className={`dock-tab ${activeTab === "scratchpad" ? "active" : ""}`}
                  onClick={() => setActiveTab("scratchpad")}
                >
                  <StickyNote size={14} />
                  Scratchpad
                </button>
              </>
            )}
          </div>

          <div className="dock-content">
            {/* Interviewer Private Rubric */}
            {isInterviewer && activeTab === "rubric" && (
              <div>
                <div className="rubric-banner">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Lock size={13} /> Private — hidden from candidate
                  </span>
                  <strong>
                    {totalScore} / {maxScore}
                  </strong>
                </div>

                {rubric.map((item) => (
                  <div key={item.id} className="rubric-item">
                    <div className="rubric-row">
                      <span>{item.label}</span>
                      <span className="pill pill-accent">
                        {item.score} / {item.max}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={item.max}
                      step={1}
                      value={item.score}
                      onChange={(e) =>
                        updateRubricItem(item.id, { score: Number(e.target.value) })
                      }
                      className="rubric-slider"
                    />
                    <input
                      className="rubric-note"
                      placeholder="Quick observation for this criterion..."
                      value={item.note}
                      onChange={(e) => updateRubricItem(item.id, { note: e.target.value })}
                    />
                  </div>
                ))}

                <div className="rubric-item">
                  <div className="rubric-row" style={{ marginBottom: 4 }}>
                    <span>Hiring Verdict</span>
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
                      {verdict}
                    </span>
                  </div>
                  <div className="verdict-row">
                    {VERDICTS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        className={`verdict-btn ${verdict === v ? "active" : ""}`}
                        onClick={() => handleVerdictChange(v)}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field" style={{ marginTop: 10 }}>
                  <label>Summary Notes (included in PDF Brief)</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Key strengths, areas to improve, follow-up questions..."
                    value={interviewerNotes}
                    onChange={(e) => handleNotesChange(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  onClick={() => setReportOpen(true)}
                >
                  <FileText size={14} />
                  Preview & Export Feedback Brief
                </button>
              </div>
            )}

            {/* Interviewer Private Hints */}
            {isInterviewer && activeTab === "hints" && (
              <div>
                <div className="rubric-banner">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <Lightbulb size={13} /> Interviewer Guide & Follow-Ups
                  </span>
                </div>

                {(currentProblem?.interviewerHints || []).map((hint, idx) => (
                  <div key={idx} className="rubric-item">
                    <p
                      style={{
                        margin: "0 0 9px",
                        fontSize: 12.5,
                        lineHeight: 1.5,
                        color: "var(--text)"
                      }}
                    >
                      {hint}
                    </p>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => sendHintToChat(hint)}
                    >
                      <Send size={12} />
                      Share Hint in Chat
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Candidate Private Scratchpad */}
            {!isInterviewer && activeTab === "scratchpad" && (
              <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
                <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--text-muted)" }}>
                  Personal notes (only visible on your screen):
                </p>
                <textarea
                  className="input"
                  style={{
                    flex: 1,
                    fontFamily: "var(--font-mono)",
                    fontSize: 12.5,
                    resize: "none"
                  }}
                  value={scratchpad}
                  onChange={(e) => setScratchpad(e.target.value)}
                />
              </div>
            )}

            {/* Shared Live Chat */}
            {activeTab === "chat" && (
              <div className="chat-wrap">
                <div className="chat-list">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`chat-msg ${m.role === "system" ? "system" : ""}`}
                    >
                      <div className="chat-meta">
                        <strong>
                          {m.sender} {m.role !== "system" ? `(${m.role})` : ""}
                        </strong>
                        <span>{m.timestamp}</span>
                      </div>
                      <div>{m.text}</div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>

                <form className="chat-form" onSubmit={sendChat}>
                  <input
                    className="input"
                    placeholder="Send a message or link..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={!chatInput.trim()}
                  >
                    <Send size={14} />
                  </button>
                </form>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Downloadable / Printable Interview Feedback Brief */}
      <FeedbackModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        roomId={roomId}
        problem={currentProblem}
        candidateName={candidateName}
        interviewerName={interviewerName}
        rubric={rubric}
        verdict={verdict}
        interviewerNotes={interviewerNotes}
        code={code}
        language={language}
      />
    </div>
  );
}