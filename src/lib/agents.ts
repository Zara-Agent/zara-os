export type OrbState = "idle" | "listening" | "thinking" | "talking" | "paused" | "error";

export interface Agent {
  id: string;       // backend id (SSE agent_status "agent" field, or "zara")
  display: string;  // human name shown in the UI
  accent: string;   // orb accent color
}

export const AGENTS: Agent[] = [
  { id: "zara", display: "Zara", accent: "#4FD6E0" },
  { id: "coder", display: "Rhea", accent: "#F5B45A" },
  { id: "reasoner", display: "Sia", accent: "#B48CF5" },
  { id: "ml_intern", display: "Nova", accent: "#5FD08A" },
  { id: "researcher", display: "Zoya", accent: "#5AA6F5" },
  { id: "recruiter", display: "Myra", accent: "#F58CB4" },
];

const KNOWN = new Set(AGENTS.map((a) => a.id));
const ORB_STATES = new Set<OrbState>(["idle", "listening", "thinking", "talking", "paused", "error"]);

// Pure reducer: fold one SSE event into the per-agent state map. The backend
// only ever sends "thinking"/"idle" for specialists (agent_status) and the
// full state vocabulary for Zara herself (state / snapshot). Anything else is
// ignored. Never mutates `prev`.
export function applyEvent(
  prev: Record<string, OrbState>,
  event: string,
  data: unknown,
): Record<string, OrbState> {
  if (event === "agent_status") {
    const d = data as { agent?: string; status?: string };
    if (!d.agent || !KNOWN.has(d.agent)) return prev;
    const next: OrbState = d.status === "thinking" ? "thinking" : "idle";
    if (prev[d.agent] === next) return prev;
    return { ...prev, [d.agent]: next };
  }
  if (event === "state" || event === "snapshot") {
    const s = (data as { state?: string }).state;
    if (!s || !ORB_STATES.has(s as OrbState) || prev.zara === s) return prev;
    return { ...prev, zara: s as OrbState };
  }
  return prev;
}
