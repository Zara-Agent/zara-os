import { useCallback, useState } from "react";
import { LoginGate } from "./ui/LoginGate";
import { ChatDock } from "./ui/ChatDock";
import { AgentGrid } from "./ui/AgentGrid";
import { useAgentStore } from "./hooks/useAgentStore";

function Shell() {
  const states = useAgentStore();
  return (
    <>
      <AgentGrid states={states} />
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
