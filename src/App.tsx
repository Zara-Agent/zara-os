import { useCallback, useState } from "react";
import { LoginGate } from "./ui/LoginGate";
import { ChatDock } from "./ui/ChatDock";
import { AgentGrid } from "./ui/AgentGrid";
import { BackgroundOrb } from "./orb/BackgroundOrb";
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
  // BackgroundOrb is the always-present ambient backdrop (fixed, z-index 0);
  // the login gate and the shell both render above it.
  return (
    <>
      <BackgroundOrb />
      {authed ? <Shell /> : <LoginGate onAuthed={onAuthed} />}
    </>
  );
}
