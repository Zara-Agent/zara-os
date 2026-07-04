export type SseHandler = (event: string, data: unknown) => void;

const EVENTS = ["snapshot", "state", "agent_status", "notifs", "perms", "voice"] as const;

// Opens the backend SSE stream and re-dispatches each named event as parsed
// JSON. On connection error it closes and reconnects after a short delay
// (the browser's EventSource also auto-retries, but we recreate explicitly so
// a proxy hiccup can't wedge us in a half-open state). Disposer stops it.
export function connectStream(
  onEvent: SseHandler,
  opts: { EventSourceCtor?: typeof EventSource } = {},
): () => void {
  const Ctor = opts.EventSourceCtor ?? EventSource;
  let es: EventSource | null = null;
  let disposed = false;
  let retry: ReturnType<typeof setTimeout> | null = null;

  const open = () => {
    if (disposed) return;
    es = new Ctor("/api/stream", { withCredentials: true });
    for (const name of EVENTS) {
      es.addEventListener(name, (e: MessageEvent) => {
        try { onEvent(name, JSON.parse(e.data)); } catch { /* ignore malformed frame */ }
      });
    }
    es.onerror = () => {
      es?.close();
      if (disposed) return;
      retry = setTimeout(open, 3000);
    };
  };

  open();

  return () => {
    disposed = true;
    if (retry) clearTimeout(retry);
    es?.close();
  };
}
