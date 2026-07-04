import { useCallback, useEffect, useState } from "react";
import { probeAuth, registerPasskey, loginPasskey, type AuthState } from "../lib/auth";

export function LoginGate({ onAuthed }: { onAuthed: () => void }) {
  const [state, setState] = useState<AuthState>("unknown");
  const [probing, setProbing] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const probe = useCallback(() => {
    setProbing(true); setError(null);
    probeAuth()
      .then((s) => { if (s === "logged-in") onAuthed(); else setState(s); })
      // A thrown probe (network blip) is indeterminate, not "logged out" —
      // surface Retry rather than a Log-in button that would also fail.
      .catch(() => setState("unknown"))
      .finally(() => setProbing(false));
  }, [onAuthed]);

  useEffect(() => { probe(); }, [probe]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null);
    try { await fn(); onAuthed(); }
    catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };

  const wrap = (children: React.ReactNode) => (
    <div style={{ display: "grid", placeItems: "center", height: "100%", color: "#F7F1E4", fontFamily: "Inter, system-ui, sans-serif" }}>
      <div style={{ textAlign: "center" }}>
        <h1 style={{ fontWeight: 600 }}>Zara OS</h1>
        {children}
        {error && <p style={{ color: "#FF6B5A", marginTop: 12 }}>{error}</p>}
      </div>
    </div>
  );

  const btn = { background: "#F5B45A", color: "#1A1408", border: "none", borderRadius: 10, padding: "10px 18px", fontWeight: 600, cursor: "pointer" };

  if (probing) return wrap(<p style={{ color: "#8B7E62" }}>checking…</p>);
  // probe finished but couldn't determine auth (e.g. a transient backend 5xx) —
  // offer a retry instead of stranding the user on "checking…" forever.
  if (state === "unknown")
    return wrap(<button style={btn} disabled={busy} onClick={probe}>Retry</button>);
  if (state === "no-credential")
    return wrap(<button style={btn} disabled={busy} onClick={() => run(registerPasskey)}>Register passkey</button>);
  return wrap(<button style={btn} disabled={busy} onClick={() => run(loginPasskey)}>Log in</button>);
}
