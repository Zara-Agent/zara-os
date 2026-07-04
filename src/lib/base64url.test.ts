import { describe, it, expect } from "vitest";
import { b64urlToBuffer, bufferToB64url } from "./base64url";

const bytes = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf));

describe("base64url", () => {
  it("decodes base64url (no padding, url alphabet) to bytes", () => {
    // "abc123" in base64url is "YWJjMTIz" (matches backend allowCredentials id)
    expect(bytes(b64urlToBuffer("YWJjMTIz"))).toEqual([...new TextEncoder().encode("abc123")]);
  });

  it("decodes strings whose length is not a multiple of 4 (missing padding)", () => {
    // one byte 0xff -> base64 "/w==" -> base64url "_w"
    expect(bytes(b64urlToBuffer("_w"))).toEqual([0xff]);
  });

  it("encodes bytes to base64url with url alphabet and no padding", () => {
    const buf = new Uint8Array([0xff, 0xfe, 0xfd]).buffer;
    const s = bufferToB64url(buf);
    expect(s).not.toContain("+");
    expect(s).not.toContain("/");
    expect(s).not.toContain("=");
  });

  it("round-trips arbitrary bytes", () => {
    const original = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255, 128, 64]);
    expect(bytes(b64urlToBuffer(bufferToB64url(original.buffer)))).toEqual([...original]);
  });
});
