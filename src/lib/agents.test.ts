import { describe, it, expect } from "vitest";
import { AGENTS, applyEvent, type OrbState } from "./agents";

const seed = (): Record<string, OrbState> => Object.fromEntries(AGENTS.map((a) => [a.id, "idle"]));

describe("AGENTS roster", () => {
  it("has the six agents in order with backend ids", () => {
    expect(AGENTS.map((a) => a.id)).toEqual(["zara", "coder", "reasoner", "ml_intern", "researcher", "recruiter"]);
    expect(AGENTS.map((a) => a.display)).toEqual(["Zara", "Rhea", "Sia", "Nova", "Zoya", "Myra"]);
  });
});

describe("applyEvent", () => {
  it("sets a specialist's state from agent_status", () => {
    const next = applyEvent(seed(), "agent_status", { agent: "coder", status: "thinking" });
    expect(next.coder).toBe("thinking");
    expect(next.reasoner).toBe("idle"); // others unchanged
  });

  it("maps idle status back to idle", () => {
    let s = applyEvent(seed(), "agent_status", { agent: "reasoner", status: "thinking" });
    s = applyEvent(s, "agent_status", { agent: "reasoner", status: "idle" });
    expect(s.reasoner).toBe("idle");
  });

  it("drives zara from the state event", () => {
    const next = applyEvent(seed(), "state", { state: "talking", activity: "hi" });
    expect(next.zara).toBe("talking");
  });

  it("seeds zara from a snapshot", () => {
    const next = applyEvent(seed(), "snapshot", { state: "listening" });
    expect(next.zara).toBe("listening");
  });

  it("ignores unknown agents and unrelated events", () => {
    const base = seed();
    expect(applyEvent(base, "agent_status", { agent: "nope", status: "thinking" })).toEqual(base);
    expect(applyEvent(base, "notifs", [])).toEqual(base);
  });

  it("does not mutate the previous state object", () => {
    const base = seed();
    applyEvent(base, "agent_status", { agent: "coder", status: "thinking" });
    expect(base.coder).toBe("idle");
  });
});
