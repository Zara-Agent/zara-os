import { describe, it, expect } from "vitest";
import { mix, alpha, hueRotate, saturate, orbPalette } from "./color";

describe("saturate", () => {
  it("pushes a muted color toward its pure hue", () => {
    // #806060 is a desaturated red (h=0); doubling s keeps hue & lightness
    expect(saturate("#806060", 2)).toBe("#905050");
  });

  it("clamps at full saturation", () => {
    expect(saturate("#ff0000", 5)).toBe("#ff0000");
  });

  it("is identity at k=1", () => {
    expect(saturate("#4fd6e0", 1)).toBe("#4fd6e0");
  });

  it("leaves grays untouched", () => {
    expect(saturate("#808080", 3)).toBe("#808080");
  });
});

describe("hueRotate", () => {
  it("rotates primary hues around the wheel", () => {
    expect(hueRotate("#ff0000", 120)).toBe("#00ff00");
    expect(hueRotate("#00ff00", 120)).toBe("#0000ff");
  });

  it("is identity at 0 and 360 degrees", () => {
    expect(hueRotate("#4fd6e0", 0)).toBe("#4fd6e0");
    expect(hueRotate("#4fd6e0", 360)).toBe("#4fd6e0");
  });

  it("handles negative rotation", () => {
    expect(hueRotate("#ff0000", -120)).toBe("#0000ff");
  });

  it("leaves grays untouched (no hue to rotate)", () => {
    expect(hueRotate("#808080", 90)).toBe("#808080");
  });
});

describe("mix", () => {
  it("blends two hex colors channel-wise", () => {
    expect(mix("#000000", "#ffffff", 0.5)).toBe("#808080");
  });

  it("returns the endpoints at k=0 and k=1", () => {
    expect(mix("#4FD6E0", "#000000", 0)).toBe("#4fd6e0");
    expect(mix("#4FD6E0", "#000000", 1)).toBe("#000000");
  });

  it("clamps k outside [0,1]", () => {
    expect(mix("#4FD6E0", "#000000", -2)).toBe("#4fd6e0");
    expect(mix("#4FD6E0", "#ffffff", 5)).toBe("#ffffff");
  });
});

describe("alpha", () => {
  it("converts hex + opacity to an rgba() string", () => {
    expect(alpha("#4FD6E0", 0.4)).toBe("rgba(79, 214, 224, 0.4)");
  });
});

describe("orbPalette", () => {
  const p = orbPalette("#4FD6E0"); // Zara cyan

  it("derives a lighter tint for the sphere core", () => {
    // 35% white keeps the core saturated (plasma), not chalky
    expect(p.tint).toBe("#8de4eb");
  });

  it("derives darker deep and rim shades for sphere depth", () => {
    expect(p.deep).toBe("#2e7c82");
    expect(p.rim).toBe("#1b494c");
  });

  it("derives translucent glow layers from the accent", () => {
    expect(p.glowSoft).toBe("rgba(79, 214, 224, 0.14)");
    expect(p.glowMid).toBe("rgba(79, 214, 224, 0.28)");
    expect(p.glowStrong).toBe("rgba(79, 214, 224, 0.5)");
  });
});
