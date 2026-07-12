import { useCallback, useEffect, useRef, useState } from "react";
import { getHistory, sendChat } from "../lib/contract";

export interface ChatMsg { role: "user" | "zara"; text: string; }

export function useChat() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [sending, setSending] = useState(false);
  // Synchronous in-flight guard: `sending` state updates async, so a second
  // Enter within the same tick could slip past it and post the turn twice.
  const inFlight = useRef(false);

  useEffect(() => {
    getHistory().then((hist) => {
      setMessages(hist.map((m) => ({ role: m.role === "user" ? "user" : "zara", text: m.text })));
    }).catch(() => {});
  }, []);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      const reply = await sendChat(text, false);
      if (reply) setMessages((m) => [...m, { role: "zara", text: reply }]);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }, []);

  return { messages, send, sending };
}
