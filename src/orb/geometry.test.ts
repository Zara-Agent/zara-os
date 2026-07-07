import { describe, it, expect } from "vitest";
import { fibonacciSphere, rotateY, project } from "./geometry";

describe("fibonacciSphere", () => {
  const pts = fibonacciSphere(500);

  it("returns the requested number of points", () => {
    expect(pts).toHaveLength(500);
  });

  it("places every point on the unit sphere", () => {
    for (const [x, y, z] of pts) {
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 6);
    }
  });

  it("spans the sphere pole to pole", () => {
    const ys = pts.map((p) => p[1]);
    expect(Math.max(...ys)).toBeCloseTo(1, 6);
    expect(Math.min(...ys)).toBeCloseTo(-1, 6);
  });
});

describe("rotateY", () => {
  it("rotating by PI flips x and z", () => {
    const [x, y, z] = rotateY([1, 0.5, 0], Math.PI);
    expect(x).toBeCloseTo(-1);
    expect(y).toBeCloseTo(0.5);
    expect(z).toBeCloseTo(0);
  });

  it("rotating by 0 is identity", () => {
    expect(rotateY([0.3, -0.2, 0.9], 0)).toEqual([0.3, -0.2, 0.9]);
  });
});

describe("project", () => {
  it("front points project larger than back points", () => {
    const front = project([0, 0, 1], 100);
    const back = project([0, 0, -1], 100);
    expect(front.scale).toBeGreaterThan(back.scale);
  });

  it("maps depth to [0,1] with the front at 1", () => {
    expect(project([0, 0, 1], 100).depth).toBeCloseTo(1);
    expect(project([0, 0, -1], 100).depth).toBeCloseTo(0);
  });

  it("scales screen position by the perspective factor", () => {
    const p = project([0.5, 0, 0], 100);
    expect(p.x).toBeCloseTo(50 * p.scale);
    expect(p.y).toBeCloseTo(0);
  });
});
