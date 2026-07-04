import { useEffect, useState } from "react";
import { AGENTS, applyEvent, type OrbState } from "../lib/agents";
import { connectStream } from "../lib/sse";

const seed = (): Record<string, OrbState> =>
  Object.fromEntries(AGENTS.map((a) => [a.id, "idle" as OrbState]));

export function useAgentStore(): Record<string, OrbState> {
  const [states, setStates] = useState<Record<string, OrbState>>(seed);
  useEffect(() => {
    return connectStream((event, data) => {
      setStates((prev) => applyEvent(prev, event, data));
    });
  }, []);
  return states;
}
