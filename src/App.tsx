import { useCallback, useState } from "react";
import { LoginGate } from "./ui/LoginGate";
import { AgentLabels } from "./ui/AgentLabels";
import { ChatDock } from "./ui/ChatDock";
import { SpatialCanvas } from "./canvas/SpatialCanvas";
import { useAgentStore } from "./hooks/useAgentStore";

function Shell() {
  const states = useAgentStore();
  return (
    <>
      <SpatialCanvas states={states} />
      <AgentLabels states={states} />
      <ChatDock />
    </>
  );
}

export function App() {
  const [authed, setAuthed] = useState(false);
  // Stable ref so LoginGate's probe effect (keyed on onAuthed) never re-fires.
  const onAuthed = useCallback(() => setAuthed(true), []);
  if (!authed) return <LoginGate onAuthed={onAuthed} />;
  return <Shell />;
}
