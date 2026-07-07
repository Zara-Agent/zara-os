// Dev-only harness: renders the agent field with a spread of live states,
// no auth gate, no backend. Open http://localhost:5173/orb-dev.html
import { createRoot } from "react-dom/client";
import { AgentGrid } from "./ui/AgentGrid";

createRoot(document.getElementById("root")!).render(
  <AgentGrid
    states={{
      zara: "thinking",
      coder: "idle",
      reasoner: "talking",
      ml_intern: "idle",
      researcher: "paused",
      recruiter: "error",
    }}
  />,
);
