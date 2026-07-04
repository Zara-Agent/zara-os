import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useChat } from "./useChat";

function stubFetch(map: Record<string, { status: number; json: unknown }>) {
  const fn = vi.fn(async (url: string) => {
    const key = Object.keys(map).find((k) => url.includes(k))!;
    const r = map[key];
    return { ok: r.status < 300, status: r.status, json: async () => r.json };
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}
beforeEach(() => vi.unstubAllGlobals());

describe("useChat", () => {
  it("loads history on mount", async () => {
    stubFetch({ "/api/history": { status: 200, json: { messages: [{ role: "user", text: "hi" }, { role: "zara", text: "hey" }] } } });
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.messages.length).toBe(2));
    expect(result.current.messages[1]).toEqual({ role: "zara", text: "hey" });
  });

  it("send appends the user message then the reply", async () => {
    stubFetch({
      "/api/history": { status: 200, json: { messages: [] } },
      "/api/chat": { status: 200, json: { reply: "on it" } },
    });
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.messages.length).toBe(0));
    await act(async () => { await result.current.send("do a thing"); });
    expect(result.current.messages.map((m) => m.text)).toEqual(["do a thing", "on it"]);
  });

  it("ignores a concurrent second send (no double-post)", async () => {
    const fn = stubFetch({
      "/api/history": { status: 200, json: { messages: [] } },
      "/api/chat": { status: 200, json: { reply: "on it" } },
    });
    const { result } = renderHook(() => useChat());
    await waitFor(() => expect(result.current.messages.length).toBe(0));
    await act(async () => {
      const p1 = result.current.send("do a thing");
      const p2 = result.current.send("do a thing"); // in-flight → dropped
      await Promise.all([p1, p2]);
    });
    const chatCalls = fn.mock.calls.filter(([url]) => String(url).includes("/api/chat"));
    expect(chatCalls.length).toBe(1);
    expect(result.current.messages.map((m) => m.text)).toEqual(["do a thing", "on it"]);
  });
});
