import { useState } from "react";
import { useChat } from "../hooks/useChat";

export function ChatDock() {
  const { messages, send, sending } = useChat();
  const [draft, setDraft] = useState("");
  const submit = async () => { const t = draft; setDraft(""); await send(t); };

  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 560, margin: "0 auto", padding: 12, fontFamily: "Inter, system-ui, sans-serif" }}>
      <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", background: m.role === "user" ? "#BE7E25" : "rgba(31,26,17,.9)", color: "#F7F1E4", borderRadius: 12, padding: "6px 12px", maxWidth: "80%" }}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }} style={{ display: "flex", gap: 8 }}>
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Talk to Zara…" aria-label="message"
          style={{ flex: 1, background: "#16130D", border: "1px solid #473A23", borderRadius: 10, color: "#F7F1E4", padding: "10px 12px" }} />
        <button type="submit" disabled={sending} style={{ background: "#F5B45A", border: "none", borderRadius: 10, padding: "0 16px", fontWeight: 600, cursor: "pointer" }}>Send</button>
      </form>
    </div>
  );
}
