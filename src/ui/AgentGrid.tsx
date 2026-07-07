import type { OrbState } from "../lib/agents";
import { AGENTS } from "../lib/agents";
import { Orb } from "../orb/Orb";

/* The home field: Zara as the hero orb, her five specialists ranged beneath.
 * Replaces the old PixiJS SpatialCanvas + AgentLabels overlay. */
export function AgentGrid({ states }: { states: Record<string, OrbState> }) {
  const [zara, ...crew] = AGENTS;
  const st = (id: string): OrbState => states[id] ?? "idle";

  return (
    <main className="agent-field">
      <div className="grid-floor" aria-hidden="true" />
      <header className="wordmark">ZARA_OS</header>
      <Orb agent={zara} state={st(zara.id)} hero index={0} />
      <div className="agent-row">
        {crew.map((a, i) => (
          <Orb key={a.id} agent={a} state={st(a.id)} index={i + 1} />
        ))}
      </div>
    </main>
  );
}
