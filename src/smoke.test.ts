import { describe, it, expect } from "vitest";

describe("toolchain", () => {
  it("runs vitest and evaluates TypeScript", () => {
    const two: number = 1 + 1;
    expect(two).toBe(2);
  });
});
