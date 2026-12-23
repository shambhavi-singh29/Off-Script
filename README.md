<div align="center">

# OffScript

### Real-Time 1-on-1 Technical Mock-Interview & Collaborative Evaluation Studio

*Pair peer-to-peer WebRTC video and screen sharing with a live Socket.io collaborative code editor, sandboxed JavaScript execution, role-isolated interviewer scoring rubrics, and one-click exportable Feedback Briefs.*

<p>
  <img src="https://img.shields.io/badge/React-Vite-0F766E?style=for-the-badge&logo=react&logoColor=white" alt="React + Vite" />
  <img src="https://img.shields.io/badge/Node.js-Express-14B8A6?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js + Express" />
  <img src="https://img.shields.io/badge/Socket.io-Real--Time-102423?style=for-the-badge&logo=socket.io&logoColor=white" alt="Socket.io" />
  <img src="https://img.shields.io/badge/WebRTC-P2P%20Video-0D9488?style=for-the-badge&logo=webrtc&logoColor=white" alt="WebRTC" />
</p>

</div>

---

## Screenshots

### 1. Studio Lobby & Role Selection
Launch a timed interview room with a starter coding problem or join an active session using a 6-character room code as either an **Interviewer** or **Candidate**.

<p align="center">
  <img src="OffScript-upload/screenshots/lobby.png.png" alt="OffScript Lobby and Role Selection" width="100%" />
</p>

### 2. Live Collaborative Studio & Private Rubric Drawer
Split-screen workspace pairing a synced code editor and sandboxed JavaScript console on the left with docked 1-on-1 WebRTC video tiles, live chat, and an interviewer-only scoring rubric & hints drawer on the right.

<p align="center">
  <img src="OffScript-upload/screenshots/studio.png.png" alt="OffScript Live Collaborative Studio and Private Rubric" width="100%" />
</p>

### 3. Structured Evaluation & Feedback Brief
Compile rubric scores, hiring recommendation, summary notes, and the candidate's final code snapshot into a print-ready PDF or downloadable Markdown (`.md`) report.

<p align="center">
  <img src="OffScript-upload/screenshots/feedback-brief.png.png" alt="OffScript Structured Evaluation Feedback Brief" width="100%" />
</p>

---

## Key Capabilities

| Module | What It Does |
| :--- | :--- |
| **Live Synced Code Pad** | Broadcasts keystrokes, language switches, starter-code resets, and problem changes across peers in real time via **Socket.io** rooms. |
| **Sandboxed JS Execution** | Executes candidate JavaScript server-side inside an isolated Node.js `vm` context with timeout protection and streams formatted console logs and runtime duration back to the workspace. |
| **1-on-1 WebRTC Studio** | Establishes peer-to-peer camera, microphone, and screen-sharing streams via `RTCPeerConnection` and Socket.io SDP/ICE signaling, with clean standby avatars when testing without media devices. |
| **Role-Isolated Interviewer Drawer** | Keeps the 0–5 evaluation sliders (*Problem Solving*, *Code Quality*, *Time & Space Complexity*, *Communication*), per-criterion notes, hiring verdicts, and follow-up hints strictly hidden from candidate views. |
| **Synchronized Countdown Timer** | Host-controlled interview timer synced across all participants in the room with low-time urgency indicators. |
| **One-Click Feedback Brief** | Compiles visual score bars, verdict badges, interviewer remarks, and the final code snapshot into a printable PDF (`window.print()`) or downloadable `.md` evaluation brief. |

---

## System Architecture

```mermaid
flowchart LR
    INT["Interviewer Client<br/>(Editor · Video · Private Rubric · Timer)"]
    CAN["Candidate Client<br/>(Editor · Video · Chat · Scratchpad)"]
    SRV["Express + Socket.io Server<br/>(Room State · WebRTC Signaling · Role Filter)"]
    VM["Node.js VM Sandbox<br/>(Isolated JS Code Runner)"]

    INT <-->|Socket.io Events| SRV
    CAN <-->|Socket.io Events| SRV
    INT <-->|WebRTC P2P Media| CAN
    SRV <-->|POST /api/rooms/:id/run| VM
```

---

## Tech Stack

- **Frontend:** React, Vite, Socket.io Client, WebRTC API (`RTCPeerConnection`), Lucide React, Custom Warm Alabaster & Studio Teal CSS (`Inter` + `JetBrains Mono`)
- **Backend:** Node.js, Express.js, Socket.io, Node `vm` Sandbox, CORS, dotenv
- **Real-Time Sync:** Room-scoped Socket.io state engine (`join-room`, `code-change`, `problem-change`, `timer-update`, `rubric-update`, `chat-message`, and WebRTC `offer`/`answer`/`ice-candidate` signaling)

---

## API & Real-Time Reference

| Type | Endpoint / Event | Description |
| :--- | :--- | :--- |
| `REST` | `GET /api/problems` | Returns the curated coding challenge bank, starter templates, and interviewer hints |
| `REST` | `POST /api/rooms` | Creates a new interview session room and returns its 6-character room code |
| `REST` | `POST /api/rooms/:roomId/run` | Executes JavaScript inside the server-side sandbox and returns console output & latency |
| `Socket` | `join-room` / `room-state` | Connects a peer as `interviewer` or `candidate` and hydrates role-filtered room state |
| `Socket` | `code-change` / `problem-change` | Syncs live code edits, language changes, and problem switches across peers |
| `Socket` | `timer-update` / `rubric-update` | Syncs countdown timer state to the room and saves private rubric updates server-side |
| `Socket` | `webrtc-offer` / `answer` / `ice-candidate` | Relays peer-to-peer WebRTC signaling messages for video and screen sharing |

---

## Run Locally

### 1. Clone the repository

```bash
git clone [https://github.com/shambhavi-singh29/Off-Script.git](https://github.com/shambhavi-singh29/Off-Script.git)
cd Off-Script/OffScript-upload
```

### 2. Start the Backend (`http://localhost:8080`)

```bash
cd backend
npm install
npm run dev
```

### 3. Start the Frontend (`http://localhost:5173`)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Test Two-Peer Sync
1. Open **`http://localhost:5173`** in **Tab 1**, choose **Interviewer**, select a coding problem, and click **Create New Interview Room**.
2. Copy the 6-character room code from the top studio bar.
3. Open **`http://localhost:5173`** in **Tab 2**, choose **Candidate**, paste the room code, and click **Join**.
4. Type in the editor, hit **Run Code**, start the timer, adjust the private **Rubric** sliders in Tab 1, and click **Feedback Brief** to preview or export the report.

---

## Project Structure

```text
Off-Script/
├── OffScript-upload/
│   ├── backend/
│   │   ├── data/
│   │   │   └── problems.js            # Curated coding problems, starter code & interviewer hints
│   │   ├── server.js                  # Express API, VM code runner, Socket.io & WebRTC signaling
│   │   └── package.json
│   ├── frontend/
│   │   ├── index.html
│   │   └── src/
│   │       ├── api.js                 # REST API helper for problems, rooms & sandbox execution
│   │       ├── App.jsx                # Lobby-to-Studio session router
│   │       ├── index.css              # Warm alabaster white & studio teal theme + print styles
│   │       └── components/
│   │           ├── Lobby.jsx          # Role selection, room creation & room-code join
│   │           ├── Studio.jsx         # Split-pane editor, console, timer, chat & private rubric
│   │           ├── VideoDock.jsx      # Docked WebRTC video tiles, mute/cam & screen sharing
│   │           └── FeedbackModal.jsx  # Printable PDF & downloadable Markdown feedback brief
│   └── screenshots/
│       ├── lobby.png.png
│       ├── studio.png.png
│       └── feedback-brief.png.png
└── README.md
```
