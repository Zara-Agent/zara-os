import { apiGet, apiPost } from "./api";
import { b64urlToBuffer, bufferToB64url } from "./base64url";

export type AuthState = "unknown" | "no-credential" | "logged-out" | "logged-in";

// The zara_session cookie is HttpOnly, so we can't read it. Infer state from
// the API: bootstrap 200 = authorized; 403 = gated, then login/begin tells us
// whether a credential even exists yet (404) or we just need to log in.
export async function probeAuth(): Promise<AuthState> {
  const boot = await apiGet("/api/bootstrap");
  if (boot.ok) return "logged-in";
  if (boot.status !== 403) return "unknown";
  const begin = await apiPost("/api/auth/login/begin");
  if (begin.status === 404) return "no-credential";
  return "logged-out";
}

export async function registerPasskey(): Promise<void> {
  const beginResp = await apiPost("/api/auth/register/begin");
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

  const done = await apiPost("/api/auth/register/complete", payload);
  if (!done.ok) throw new Error(`register/complete failed (${done.status})`);
}

export async function loginPasskey(): Promise<void> {
  const beginResp = await apiPost("/api/auth/login/begin");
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

  const done = await apiPost("/api/auth/login/complete", payload);
  if (!done.ok) throw new Error(`login/complete failed (${done.status})`);
}
