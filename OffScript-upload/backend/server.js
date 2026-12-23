import express from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import vm from "vm";
import { Server } from "socket.io";
import { INTERVIEW_PROBLEMS, DEFAULT_RUBRIC } from "./data/problems.js";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 8080;
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json());

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"]
  }
});

// In-memory room store
const rooms = new Map();

function generateRoomId() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

function createRoomState(roomId, problemId = INTERVIEW_PROBLEMS[0].id) {
  const problem =
    INTERVIEW_PROBLEMS.find((p) => p.id === problemId) || INTERVIEW_PROBLEMS[0];

  const state = {
    roomId,
    createdAt: new Date().toISOString(),
    problemId: problem.id,
    language: "javascript",
    code: problem.starterCode.javascript,
    timer: {
      remainingSec: problem.durationMins * 60,
      running: false
    },
    participants: [],
    messages: [
      {
        id: "sys-1",
        sender: "OffScript Studio",
        role: "system",
        text: `Room ${roomId} is live. Problem loaded: ${problem.title}.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      }
    ],
    // Private interviewer-only evaluation state
    rubric: DEFAULT_RUBRIC.map((r) => ({ ...r })),
    interviewerNotes: "",
    verdict: "Pending"
  };

  rooms.set(roomId, state);
  return state;
}

function getOrCreateRoom(roomId) {
  const cleanId = roomId.toUpperCase().trim();
  if (!rooms.has(cleanId)) {
    return createRoomState(cleanId);
  }
  return rooms.get(cleanId);
}

// --- REST API ---
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    app: "OffScript",
    activeRooms: rooms.size
  });
});

app.get("/api/problems", (req, res) => {
  res.json({ problems: INTERVIEW_PROBLEMS });
});

app.post("/api/rooms", (req, res) => {
  const { problemId } = req.body || {};
  const roomId = generateRoomId();
  const room = createRoomState(roomId, problemId);
  res.status(201).json({ roomId: room.roomId, room });
});

app.get("/api/rooms/:roomId", (req, res) => {
  const room = getOrCreateRoom(req.params.roomId);
  res.json({ room });
});

// Lightweight JavaScript sandbox runner for live code execution
app.post("/api/rooms/:roomId/run", (req, res) => {
  const { code = "", language = "javascript" } = req.body || {};

  if (language !== "javascript") {
    return res.json({
      success: true,
      output: [
        `[${language} dry-run mode] Live execution is enabled for JavaScript. Use the shared editor to walk through your ${language} solution with your interviewer.`
      ],
      durationMs: 1
    });
  }

  const logs = [];
  const start = Date.now();
  const sandbox = {
    console: {
      log: (...args) =>
        logs.push(
          args
            .map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a)))
            .join(" ")
        ),
      error: (...args) => logs.push("ERR: " + args.map(String).join(" "))
    }
  };

  try {
    vm.createContext(sandbox);
    vm.runInContext(code, sandbox, { timeout: 1500 });
    res.json({
      success: true,
      output: logs.length ? logs : ["(No console output — code executed cleanly)"],
      durationMs: Date.now() - start
    });
  } catch (err) {
    res.json({
      success: false,
      output: [...logs, `Runtime Error: ${err.message}`],
      durationMs: Date.now() - start
    });
  }
});

// --- Socket.io Real-Time Sync & WebRTC Signaling ---
io.on("connection", (socket) => {
  socket.on("join-room", ({ roomId, userName, role }) => {
    const cleanId = (roomId || "DEMO01").toUpperCase().trim();
    const room = getOrCreateRoom(cleanId);

    socket.join(cleanId);
    socket.data = { roomId: cleanId, userName: userName || "Guest", role: role || "candidate" };

    room.participants = room.participants.filter((p) => p.socketId !== socket.id);
    room.participants.push({
      socketId: socket.id,
      userName: socket.data.userName,
      role: socket.data.role
    });

    // Send full state (omit private rubric if candidate)
    socket.emit("room-state", {
      roomId: room.roomId,
      problemId: room.problemId,
      language: room.language,
      code: room.code,
      timer: room.timer,
      participants: room.participants,
      messages: room.messages,
      ...(socket.data.role === "interviewer"
        ? {
            rubric: room.rubric,
            interviewerNotes: room.interviewerNotes,
            verdict: room.verdict
          }
        : {})
    });

    socket.to(cleanId).emit("peer-joined", {
      socketId: socket.id,
      userName: socket.data.userName,
      role: socket.data.role,
      participants: room.participants
    });
  });

  socket.on("code-change", ({ roomId, code, language }) => {
    const room = rooms.get(roomId?.toUpperCase());
    if (!room) return;
    if (typeof code === "string") room.code = code;
    if (language) room.language = language;
    socket.to(room.roomId).emit("code-change", { code: room.code, language: room.language });
  });

  socket.on("problem-change", ({ roomId, problemId }) => {
    const room = rooms.get(roomId?.toUpperCase());
    const problem = INTERVIEW_PROBLEMS.find((p) => p.id === problemId);
    if (!room || !problem) return;

    room.problemId = problem.id;
    room.code = problem.starterCode[room.language] || problem.starterCode.javascript;
    room.timer = { remainingSec: problem.durationMins * 60, running: false };

    io.to(room.roomId).emit("problem-change", {
      problemId: room.problemId,
      code: room.code,
      timer: room.timer
    });
  });

  socket.on("timer-update", ({ roomId, timer }) => {
    const room = rooms.get(roomId?.toUpperCase());
    if (!room || !timer) return;
    room.timer = timer;
    socket.to(room.roomId).emit("timer-update", { timer: room.timer });
  });

  socket.on("chat-message", ({ roomId, text }) => {
    const room = rooms.get(roomId?.toUpperCase());
    if (!room || !text?.trim()) return;

    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: socket.data?.userName || "Guest",
      role: socket.data?.role || "candidate",
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    room.messages.push(msg);
    io.to(room.roomId).emit("chat-message", msg);
  });

  // Private interviewer rubric sync (never broadcast to candidate)
  socket.on("rubric-update", ({ roomId, rubric, interviewerNotes, verdict }) => {
    const room = rooms.get(roomId?.toUpperCase());
    if (!room || socket.data?.role !== "interviewer") return;
    if (rubric) room.rubric = rubric;
    if (typeof interviewerNotes === "string") room.interviewerNotes = interviewerNotes;
    if (verdict) room.verdict = verdict;
  });

  // WebRTC Peer-to-Peer Signaling
  socket.on("webrtc-offer", ({ roomId, offer }) => {
    socket.to(roomId?.toUpperCase()).emit("webrtc-offer", { offer, from: socket.id });
  });

  socket.on("webrtc-answer", ({ roomId, answer }) => {
    socket.to(roomId?.toUpperCase()).emit("webrtc-answer", { answer, from: socket.id });
  });

  socket.on("webrtc-ice-candidate", ({ roomId, candidate }) => {
    socket.to(roomId?.toUpperCase()).emit("webrtc-ice-candidate", { candidate, from: socket.id });
  });

  socket.on("disconnect", () => {
    const roomId = socket.data?.roomId;
    if (!roomId || !rooms.has(roomId)) return;
    const room = rooms.get(roomId);
    room.participants = room.participants.filter((p) => p.socketId !== socket.id);
    socket.to(roomId).emit("peer-left", {
      socketId: socket.id,
      participants: room.participants
    });
  });
});

server.listen(PORT, () => {
  console.log(`OffScript backend running on http://localhost:${PORT}`);
});