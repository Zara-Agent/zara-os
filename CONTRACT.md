# Backend contract (for porting the frontend)

zara-os is a **frontend only**. The backend is `../zara-desktop/web_server.py`
("Gateway v2"), reached at `/api/*` (in dev, Vite proxies `/api` →
`http://localhost:8079`).

**If you rewrite or replace this UI, depend on exactly one module:**
[`src/lib/contract.ts`](src/lib/contract.ts) — it holds every endpoint path,
request body, and response type, plus small framework-agnostic client
functions (`getHistory`, `sendChat`) and the SSE event catalog. It is verified
against the live backend. Nothing else in the app should hardcode an `/api/...`
path.

## Endpoints at a glance

| Path | Method | Shape | Notes |
|------|--------|-------|-------|
| `/api/bootstrap` | GET | snapshot-ish | 200 when logged-in **or** fresh (no passkey); 403 once a passkey exists and you have no session |
| `/api/history` | GET | `{ messages: [{role,text,when}] }` | envelope, **not** a bare array |
| `/api/history` | DELETE | — | clears history (mutating → needs session/token) |
| `/api/chat` | POST | req `{message,speak}` → `{reply}` | older backends returned `{text}`; `sendChat` handles both |
| `/api/stream` | GET (SSE) | named events | see below |
| `/api/auth/register/{begin,complete}` | POST | WebAuthn options | passkey enrolment |
| `/api/auth/login/{begin,complete}` | POST | WebAuthn options | `login/begin` **404s when no passkey is registered** — used to detect first run |

## SSE events (`/api/stream`)

`snapshot` (full state on connect), `state` (Zara orb state), `agent_status`
(`{agent,status:"thinking"|"idle"}` for the 5 specialists), `notifs`, `perms`,
`voice`. The orb reducer in `src/lib/agents.ts` consumes `snapshot`/`state`/
`agent_status`; the rest are available for a richer UI.

## Auth / writes

The `zara_session` cookie is HttpOnly. Reads stay open until a passkey is
registered; after that, reads and all writes need the session. Mutating calls
(POST/DELETE) require **either** that session cookie **or** the per-launch
`X-Zara-Token` header — this frontend uses the cookie set by the passkey login
ceremony, so **writes only work after login**. `probeAuth()` in
`src/lib/auth.ts` resolves the four-way auth state; gate the app on it.
