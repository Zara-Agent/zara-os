import { useCallback, useEffect, useRef, useState } from "react";
import { apiGet, apiPost } from "../lib/api";

export interface ChatMsg { role: "user" | "zara"; text: string; }

export function useChat() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [sending, setSending] = useState(false);
  // Synchronous in-flight guard: `sending` state updates async, so a second
  // Enter within the same tick could slip past it and post the turn twice.
  const inFlight = useRef(false);

  useEffect(() => {
    apiGet("/api/history").then(async (r) => {
      if (!r.ok) return;
      const body = (await r.json()) as { messages?: Array<{ role: string; text: string }> };
      const hist = body.messages ?? [];
      setMessages(hist.map((m) => ({ role: m.role === "user" ? "user" : "zara", text: m.text })));
    }).catch(() => {});
  }, []);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      const r = await apiPost("/api/chat", { message: text, speak: false });
      const body = (await r.json().catch(() => ({}))) as { reply?: string; text?: string };
      const reply = body.reply ?? body.text ?? "";
      if (reply) setMessages((m) => [...m, { role: "zara", text: reply }]);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }, []);

  return { messages, send, sending };
}
