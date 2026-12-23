export const API_BASE = "http://localhost:8080";

export async function fetchProblems() {
  const res = await fetch(`${API_BASE}/api/problems`);
  if (!res.ok) throw new Error("Failed to load interview problems");
  const data = await res.json();
  return data.problems || [];
}

export async function createRoom(problemId) {
  const res = await fetch(`${API_BASE}/api/rooms`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ problemId })
  });
  if (!res.ok) throw new Error("Failed to create interview room");
  return res.json();
}

export async function runCode(roomId, { code, language }) {
  const res = await fetch(`${API_BASE}/api/rooms/${roomId}/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, language })
  });
  if (!res.ok) throw new Error("Execution request failed");
  return res.json();
}