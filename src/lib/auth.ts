import { apiGet, apiPost } from "./api";
import { ENDPOINTS } from "./contract";
import { b64urlToBuffer, bufferToB64url } from "./base64url";

export type AuthState = "unknown" | "no-credential" | "logged-out" | "logged-in";

// The zara_session cookie is HttpOnly, so we can't read it. Infer state from
// the API. Subtlety: GET /api/bootstrap returns 200 BOTH when logged in AND on
// a fresh backend that has no credential yet (reads stay open until a passkey
// is registered), so bootstrap alone can't tell those apart — trusting it would
// skip first-run registration and drop the user into an unauthenticated shell
// whose writes silently 403. POST /api/auth/login/begin disambiguates: it 404s
// when no credential exists. Probe it FIRST, then let bootstrap decide session.
export async function probeAuth(): Promise<AuthState> {
  const begin = await apiPost(ENDPOINTS.authLoginBegin);
  if (begin.status === 404) return "no-credential";
  if (!begin.ok) return "unknown";
  // A credential exists; bootstrap is now authoritative (403s without a session).
  const boot = await apiGet(ENDPOINTS.bootstrap);
  if (boot.ok) return "logged-in";
  if (boot.status === 403) return "logged-out";
  return "unknown";
}

export async function registerPasskey(): Promise<void> {
  const beginResp = await apiPost(ENDPOINTS.authRegisterBegin);
  if (!beginResp.ok) throw new Error(`register/begin failed (${beginResp.status})`);
  const opts = await beginResp.json();

  const publicKey: PublicKeyCredentialCreationOptions = {
    ...opts,
    challenge: b64urlToBuffer(opts.challenge),
    user: { ...opts.user, id: b64urlToBuffer(opts.user.id) },
    excludeCredentials: (opts.excludeCredentials ?? []).map((c: { id: string }) => ({
      ...c, id: b64urlToBuffer(c.id),
    })),
  };

  const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential;
  const att = cred.response as AuthenticatorAttestationResponse;
  const payload = {
    id: cred.id,
    rawId: bufferToB64url(cred.rawId),
    type: cred.type,
    response: {
      clientDataJSON: bufferToB64url(att.clientDataJSON),
      attestationObject: bufferToB64url(att.attestationObject),
      transports: typeof att.getTransports === "function" ? att.getTransports() : [],
    },
    clientExtensionResults: cred.getClientExtensionResults(),
  };

  const done = await apiPost(ENDPOINTS.authRegisterComplete, payload);
  if (!done.ok) throw new Error(`register/complete failed (${done.status})`);
}

export async function loginPasskey(): Promise<void> {
  const beginResp = await apiPost(ENDPOINTS.authLoginBegin);
  if (!beginResp.ok) throw new Error(`login/begin failed (${beginResp.status})`);
  const opts = await beginResp.json();

  const publicKey: PublicKeyCredentialRequestOptions = {
    ...opts,
    challenge: b64urlToBuffer(opts.challenge),
    allowCredentials: (opts.allowCredentials ?? []).map((c: { id: string; type: string }) => ({
      ...c, id: b64urlToBuffer(c.id),
    })),
  };

  const assertion = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential;
  const asr = assertion.response as AuthenticatorAssertionResponse;
  const payload = {
    id: assertion.id,
    rawId: bufferToB64url(assertion.rawId),
    type: assertion.type,
    response: {
      clientDataJSON: bufferToB64url(asr.clientDataJSON),
      authenticatorData: bufferToB64url(asr.authenticatorData),
      signature: bufferToB64url(asr.signature),
      userHandle: asr.userHandle ? bufferToB64url(asr.userHandle) : null,
    },
    clientExtensionResults: assertion.getClientExtensionResults(),
  };

  const done = await apiPost(ENDPOINTS.authLoginComplete, payload);
  if (!done.ok) throw new Error(`login/complete failed (${done.status})`);
}
