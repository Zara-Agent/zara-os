import { describe, it, expect, vi, beforeEach } from "vitest";
import { probeAuth, registerPasskey, loginPasskey } from "./auth";
import { bufferToB64url } from "./base64url";

function mockFetchSequence(responses: Array<{ status: number; json?: unknown }>) {
  const fn = vi.fn();
  for (const r of responses) {
    fn.mockResolvedValueOnce({
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.json ?? {},
    });
  }
  vi.stubGlobal("fetch", fn);
  return fn;
}

beforeEach(() => vi.unstubAllGlobals());

describe("probeAuth", () => {
  // Order matters: login/begin is probed FIRST (bootstrap-200 is ambiguous
  // between logged-in and a fresh credential-less backend).
  it("returns no-credential when login/begin is 404 (fresh backend)", async () => {
    // A fresh backend leaves reads open, so bootstrap would be 200 — but we
    // must NOT reach it; the 404 from login/begin short-circuits to register.
    mockFetchSequence([{ status: 404 }]);
    expect(await probeAuth()).toBe("no-credential");
  });

  it("returns logged-in when a credential exists and bootstrap is 200", async () => {
    mockFetchSequence([{ status: 200, json: {} }, { status: 200 }]);
    expect(await probeAuth()).toBe("logged-in");
  });

  it("returns logged-out when a credential exists but bootstrap is 403", async () => {
    mockFetchSequence([{ status: 200, json: {} }, { status: 403 }]);
    expect(await probeAuth()).toBe("logged-out");
  });

  it("returns unknown when login/begin errors non-404 (e.g. 500)", async () => {
    mockFetchSequence([{ status: 500 }]);
    expect(await probeAuth()).toBe("unknown");
  });
});

describe("registerPasskey", () => {
  it("drives begin -> credentials.create -> complete and encodes the response", async () => {
    const fetchFn = mockFetchSequence([
      { status: 200, json: { challenge: "YWJj", user: { id: "ZGVm", name: "owner" }, excludeCredentials: [] } },
      { status: 200, json: { ok: true } },
    ]);
    const create = vi.fn().mockResolvedValue({
      id: "cred-id",
      rawId: new Uint8Array([1, 2, 3]).buffer,
      type: "public-key",
      response: {
        clientDataJSON: new Uint8Array([4, 5]).buffer,
        attestationObject: new Uint8Array([6, 7]).buffer,
        getTransports: () => ["internal"],
      },
      getClientExtensionResults: () => ({}),
    });
    vi.stubGlobal("navigator", { credentials: { create } } as unknown as Navigator);

    await registerPasskey();

    // credentials.create got a real ArrayBuffer challenge (decoded from b64url)
    const opts = create.mock.calls[0][0].publicKey;
    expect(opts.challenge).toBeInstanceOf(ArrayBuffer);
    // complete was POSTed with the b64url-encoded attestation
    const completeBody = JSON.parse(fetchFn.mock.calls[1][1].body);
    expect(completeBody.response.attestationObject).toBe(bufferToB64url(new Uint8Array([6, 7]).buffer));
    expect(completeBody.rawId).toBe(bufferToB64url(new Uint8Array([1, 2, 3]).buffer));
  });

  it("throws if complete is not ok", async () => {
    mockFetchSequence([
      { status: 200, json: { challenge: "YWJj", user: { id: "ZGVm", name: "s" }, excludeCredentials: [] } },
      { status: 400, json: { error: "verification failed" } },
    ]);
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn().mockResolvedValue({
          id: "x", rawId: new Uint8Array([1]).buffer, type: "public-key",
          response: { clientDataJSON: new Uint8Array([1]).buffer, attestationObject: new Uint8Array([1]).buffer, getTransports: () => [] },
          getClientExtensionResults: () => ({}),
        }),
      },
    } as unknown as Navigator);
    await expect(registerPasskey()).rejects.toThrow();
  });
});

describe("loginPasskey", () => {
  it("drives begin -> credentials.get -> complete", async () => {
    const fetchFn = mockFetchSequence([
      { status: 200, json: { challenge: "YWJj", allowCredentials: [{ id: "ZGVm", type: "public-key" }] } },
      { status: 200, json: { ok: true } },
    ]);
    const get = vi.fn().mockResolvedValue({
      id: "cred-id",
      rawId: new Uint8Array([9]).buffer,
      type: "public-key",
      response: {
        clientDataJSON: new Uint8Array([1]).buffer,
        authenticatorData: new Uint8Array([2]).buffer,
        signature: new Uint8Array([3]).buffer,
        userHandle: new Uint8Array([4]).buffer,
      },
      getClientExtensionResults: () => ({}),
    });
    vi.stubGlobal("navigator", { credentials: { get } } as unknown as Navigator);

    await loginPasskey();

    const opts = get.mock.calls[0][0].publicKey;
    expect(opts.allowCredentials[0].id).toBeInstanceOf(ArrayBuffer);
    const completeBody = JSON.parse(fetchFn.mock.calls[1][1].body);
    expect(completeBody.response.signature).toBe(bufferToB64url(new Uint8Array([3]).buffer));
  });
});
