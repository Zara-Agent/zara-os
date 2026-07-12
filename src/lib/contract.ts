// Single source of truth for the Zara backend HTTP + SSE API this app consumes.
//
// Why this file exists: zara-os is a frontend over the backend in
// zara-desktop/web_server.py ("Gateway v2"). When the UI is rewritten/ported
// later, the new frontend should only need to depend on THIS module (plus the
// `api.ts` fetch transport) to talk to the backend — every endpoint path,
// request body, and response shape lives here, verified against the live
// backend. Keep this file framework-agnostic (no React) so any stack can reuse
// it.
//
// Backend contract quirks worth knowing (all encoded below):
//   • GET  /api/history          → { messages: [...] }  (envelope, NOT a bare array)
//   • POST /api/chat             → { reply }             (older builds: { text })
//   • POST /api/auth/login/begin → 404 when no passkey is registered yet
//   • Mutating calls (POST/DELETE) need a valid session cookie OR the per-launch
//     X-Zara-Token header. This frontend relies on the session cookie set by the
//     passkey login ceremony, so writes only work after login.
//   • Reads stay open until a passkey is registered; afterwards they 403 without
//     a session — which is how probeAuth() distinguishes logged-in vs logged-out.

import { apiGet, apiPost } from "./api";
import type { OrbState } from "./agents";

// ── Endpoint paths ────────────────────────────────────────────────────────────
export const ENDPOINTS = {
  bootstrap: "/api/bootstrap",
  history: "/api/history",
  chat: "/api/chat",
  stream: "/api/stream",
  authRegisterBegin: "/api/auth/register/begin",
  authRegisterComplete: "/api/auth/register/complete",
  authLoginBegin: "/api/auth/login/begin",
  authLoginComplete: "/api/auth/login/complete",
} as const;

// ── HTTP request/response shapes ──────────────────────────────────────────────
export interface HistoryMessage {
  role: string;              // "user" for the human; anything else = Zara
  text: string;
  when?: number | string;    // backend timestamp (unused by the current UI)
}
export interface HistoryResponse {
  messages: HistoryMessage[];
}

export interface ChatRequest {
  message: string;
  speak?: boolean;           // false = text-only (no TTS)
}
export interface ChatReply {
  reply?: string;
  text?: string;             // legacy field name from older backends
}

// ── SSE stream (/api/stream) ──────────────────────────────────────────────────
// Named events the backend emits. Consumers subscribe to the ones they need.
export const SSE_EVENTS = [
  "snapshot",     // full state on connect (and after gateway warmup)
  "state",        // Zara's own orb state changed
  "agent_status", // a specialist agent went thinking/idle
  "notifs",       // notification list changed
  "perms",        // permission/pending-action list changed
  "voice",        // STT/TTS status changed
] as const;
export type SseEvent = (typeof SSE_EVENTS)[number];

export interface AgentStatusFrame {
  agent: string;                        // agent id: coder/reasoner/ml_intern/researcher/recruiter
  status: "thinking" | "idle" | string;
}
export interface StateFrame {
  state: OrbState | string;
}
export interface SnapshotFrame {
  state: OrbState | string;
  activity?: string;
  notifications?: unknown[];
  permissions?: { paused: boolean; pending: unknown[]; allowed: string[] };
  voice?: Record<string, unknown>;
  skills?: Array<{ name: string; desc?: string; cat?: string; tags?: string[] }>;
}

// ── Typed clients ─────────────────────────────────────────────────────────────
// These wrap api.ts and normalize the backend's envelope/field quirks so
// callers get clean data. A future frontend can call these directly.

export async function getHistory(): Promise<HistoryMessage[]> {
  const r = await apiGet(ENDPOINTS.history);
  if (!r.ok) return [];
  const body = (await r.json().catch(() => ({}))) as HistoryResponse;
  return body.messages ?? [];
}

export async function sendChat(message: string, speak = false): Promise<string> {
  const r = await apiPost(ENDPOINTS.chat, { message, speak } satisfies ChatRequest);
  const body = (await r.json().catch(() => ({}))) as ChatReply;
  return body.reply ?? body.text ?? "";
}
