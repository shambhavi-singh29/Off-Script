import { X, Printer, Download, Award } from "lucide-react";

export default function FeedbackModal({
  open,
  onClose,
  roomId,
  problem,
  candidateName,
  interviewerName,
  rubric,
  verdict,
  interviewerNotes,
  code,
  language
}) {
  if (!open) return null;

  const totalScore = rubric.reduce((sum, item) => sum + Number(item.score || 0), 0);
  const maxScore = rubric.reduce((sum, item) => sum + Number(item.max || 5), 0);
  const pct = maxScore ? Math.round((totalScore / maxScore) * 100) : 0;

  function downloadMarkdown() {
    const lines = [
      `# OffScript — Technical Interview Feedback Brief`,
      ``,
      `- **Room ID:** ${roomId}`,
      `- **Date:** ${new Date().toLocaleDateString()}`,
      `- **Problem:** ${problem?.title || "Technical Screen"} (${problem?.difficulty || "Medium"})`,
      `- **Candidate:** ${candidateName || "Candidate"}`,
      `- **Interviewer:** ${interviewerName || "Interviewer"}`,
      `- **Verdict:** ${verdict}`,
      `- **Overall Score:** ${totalScore} / ${maxScore} (${pct}%)`,
      ``,
      `## Rubric Breakdown`,
      ...rubric.map(
        (r) => `- **${r.label}:** ${r.score}/${r.max}${r.note ? ` — ${r.note}` : ""}`
      ),
      ``,
      `## Interviewer Notes`,
      interviewerNotes?.trim() || "(No additional notes recorded.)",
      ``,
      `## Final Code Snapshot (${language})`,
      "```" + language,
      code,
      "```"
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `offscript-feedback-${roomId.toLowerCase()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 12,
            borderBottom: "1px solid var(--border)",
            paddingBottom: 14
          }}
        >
          <div>
            <span className="pill pill-accent" style={{ marginBottom: 8 }}>
              <Award size={12} /> OffScript Evaluation Brief
            </span>
            <h2 style={{ margin: "4px 0 4px", fontSize: 21 }}>
              {problem?.title || "Technical Interview"}
            </h2>
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>
              Room {roomId} · Candidate: <strong>{candidateName || "Unassigned"}</strong> ·
              Interviewer: <strong>{interviewerName}</strong>
            </p>
          </div>

          <button className="icon-btn no-print" onClick={onClose} title="Close">
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 16,
            padding: "12px 14px",
            borderRadius: 11,
            background: "var(--bg)",
            border: "1px solid var(--border)"
          }}
        >
          <div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>Overall Score</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>
              {totalScore} / {maxScore}{" "}
              <span style={{ fontSize: 14, color: "var(--emerald)" }}>({pct}%)</span>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)", marginBottom: 4 }}>
              Hiring Recommendation
            </div>
            <span
              className={`pill ${
                verdict.includes("Strong") || verdict === "Hire"
                  ? "pill-emerald"
                  : verdict === "No Hire"
                  ? "pill-rose"
                  : "pill-amber"
              }`}
              style={{ fontSize: 12.5, padding: "5px 12px" }}
            >
              {verdict}
            </span>
          </div>
        </div>

        <div className="report-score-grid">
          {rubric.map((item) => {
            const fill = Math.round(((item.score || 0) / (item.max || 5)) * 100);
            return (
              <div
                key={item.id}
                style={{
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: 10,
                  padding: 12
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                    fontWeight: 600
                  }}
                >
                  <span>{item.label}</span>
                  <span>
                    {item.score}/{item.max}
                  </span>
                </div>
                <div className="score-bar-track">
                  <div className="score-bar-fill" style={{ width: `${fill}%` }} />
                </div>
                <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>
                  {item.note?.trim() || "No specific remarks."}
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginBottom: 16 }}>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>Interviewer Summary Notes</h4>
          <div
            style={{
              background: "var(--bg)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: 12,
              fontSize: 13,
              lineHeight: 1.55,
              color: "var(--text-muted)",
              whiteSpace: "pre-wrap"
            }}
          >
            {interviewerNotes?.trim() || "No summary notes recorded for this session."}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>
            Final Code Snapshot ({language})
          </h4>
          <div className="code-snapshot">{code}</div>
        </div>

        <div
          className="no-print"
          style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}
        >
          <button className="btn btn-ghost" onClick={downloadMarkdown}>
            <Download size={14} />
            Download .md
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={14} />
            Print / Save PDF
          </button>
        </div>
      </div>
    </div>
  );
}