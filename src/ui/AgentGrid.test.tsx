import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AgentGrid } from "./AgentGrid";
import { AGENTS, type OrbState } from "../lib/agents";

const allIdle = (): Record<string, OrbState> =>
  Object.fromEntries(AGENTS.map((a) => [a.id, "idle" as OrbState]));

describe("AgentGrid", () => {
  it("renders every agent by display name", () => {
    render(<AgentGrid states={allIdle()} />);
    for (const a of AGENTS) expect(screen.getByText(a.display)).toBeInTheDocument();
  });

  it("marks Zara as the hero orb", () => {
    render(<AgentGrid states={allIdle()} />);
    expect(screen.getByLabelText("Zara idle")).toHaveAttribute("data-hero", "true");
    expect(screen.getByLabelText("Rhea idle")).not.toHaveAttribute("data-hero");
  });

  it("reflects each agent's live state in the cell and its status line", () => {
    render(<AgentGrid states={{ ...allIdle(), reasoner: "thinking" }} />);
    const sia = screen.getByLabelText("Sia thinking");
    expect(sia).toHaveAttribute("data-state", "thinking");
    expect(sia).toHaveTextContent("thinking");
  });

  it("defaults agents missing from the state map to idle", () => {
    render(<AgentGrid states={{}} />);
    expect(screen.getByLabelText("Zara idle")).toHaveAttribute("data-state", "idle");
  });

  it("paints each cell with its agent accent via CSS custom property", () => {
    render(<AgentGrid states={allIdle()} />);
    const style = screen.getByLabelText("Zara idle").getAttribute("style") ?? "";
    expect(style).toContain("--orb-accent: #4FD6E0");
  });
});
