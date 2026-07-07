import type { CSSProperties } from "react";
import type { Agent, OrbState } from "../lib/agents";
import { orbPalette } from "./color";
import { OrbCanvas } from "./OrbCanvas";
import "./orbs.css";

/* One agent presence: a particle-sphere canvas (see OrbCanvas) inside a
 * CSS glow shell, with the name and live state beneath. The halo, ping ring
 * and label colors hang off the CSS vars set here and the data-state
 * attribute — see orbs.css. */
export function Orb({ agent, state, hero = false, index = 0 }: {
  agent: Agent;
  state: OrbState;
  hero?: boolean;
  index?: number;
}) {
  const p = orbPalette(agent.accent);
  const vars = {
    "--orb-accent": agent.accent,
    "--orb-tint": p.tint,
    "--orb-deep": p.deep,
    "--orb-rim": p.rim,
    "--orb-glow-soft": p.glowSoft,
    "--orb-glow-mid": p.glowMid,
    "--orb-glow-strong": p.glowStrong,
    "--orb-delay": `${index * -0.7}s`, // negative: start mid-phase, never in sync
  } as CSSProperties;

  return (
    <figure
      className={hero ? "agent agent-hero" : "agent"}
      style={vars}
      data-state={state}
      {...(hero ? { "data-hero": "true" } : {})}
      aria-label={`${agent.display} ${state}`}
    >
      <div className="orb" aria-hidden="true">
        <OrbCanvas accent={agent.accent} state={state} hero={hero} phase={index * 2.6} />
      </div>
      <figcaption>
        <span className="agent-name">{agent.display}</span>
        <span className="agent-state">{state}</span>
      </figcaption>
    </figure>
  );
}
