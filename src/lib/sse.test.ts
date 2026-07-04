import { describe, it, expect, vi } from "vitest";
import { connectStream } from "./sse";

// Minimal fake EventSource that lets the test push events.
class FakeES {
  static instances: FakeES[] = [];
  url: string;
  listeners: Record<string, ((e: MessageEvent) => void)[]> = {};
  onerror: ((e: unknown) => void) | null = null;
  closed = false;
  constructor(url: string) { this.url = url; FakeES.instances.push(this); }
  addEventListener(type: string, fn: (e: MessageEvent) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  emit(type: string, data: unknown) {
    for (const fn of this.listeners[type] ?? []) fn({ data: JSON.stringify(data) } as MessageEvent);
  }
  close() { this.closed = true; }
}

describe("connectStream", () => {
  it("dispatches named events with parsed data", () => {
    FakeES.instances = [];
    const seen: Array<[string, unknown]> = [];
    const dispose = connectStream((ev, data) => seen.push([ev, data]), { EventSourceCtor: FakeES as unknown as typeof EventSource });
    const es = FakeES.instances[0];
    es.emit("agent_status", { agent: "coder", status: "thinking" });
    es.emit("state", { state: "talking", activity: "hi" });
    expect(seen).toEqual([
      ["agent_status", { agent: "coder", status: "thinking" }],
      ["state", { state: "talking", activity: "hi" }],
    ]);
    dispose();
    expect(es.closed).toBe(true);
  });

  it("reconnects on error (opens a new EventSource)", () => {
    vi.useFakeTimers();
    FakeES.instances = [];
    const dispose = connectStream(() => {}, { EventSourceCtor: FakeES as unknown as typeof EventSource });
    expect(FakeES.instances.length).toBe(1);
    FakeES.instances[0].onerror?.({});
    vi.advanceTimersByTime(3000);
    expect(FakeES.instances.length).toBe(2);
    dispose();
    vi.useRealTimers();
  });
});
