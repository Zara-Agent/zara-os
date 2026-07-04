import { useState } from "react";
import { LoginGate } from "./ui/LoginGate";
import { AgentLabels } from "./ui/AgentLabels";
import { SpatialCanvas } from "./canvas/SpatialCanvas";
import { useAgentStore } from "./hooks/useAgentStore";

function Shell() {
  const states = useAgentStore();
  return (
    <>
      <SpatialCanvas states={states} />
      <AgentLabels states={states} />
    </>
  );
}

export function App() {
  const [authed, setAuthed] = useState(false);
  if (!authed) return <LoginGate onAuthed={() => setAuthed(true)} />;
  return <Shell />;
}
