// Point-cloud sphere math for the Zoey-OS-style particle orbs.
// Pure functions so the geometry is unit-testable without a canvas.

export type Vec3 = [number, number, number];

/** Evenly distribute n points on the unit sphere (fibonacci lattice). */
export function fibonacciSphere(n: number): Vec3[] {
  const pts: Vec3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = golden * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return pts;
}

/** Rotate a point around the Y axis. */
export function rotateY([x, y, z]: Vec3, a: number): Vec3 {
  if (a === 0) return [x, y, z];
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [x * c + z * s, y, -x * s + z * c];
}

export interface Projected {
  x: number;
  y: number;
  scale: number; // perspective size factor
  depth: number; // 0 = far side, 1 = nearest the viewer
}

/** Perspective-project a unit-sphere point to screen offsets from center. */
export function project([x, y, z]: Vec3, radius: number, f = 6): Projected {
  const scale = f / (f - z * 0.9); // keep the divisor safely positive
  return {
    x: x * radius * scale,
    y: y * radius * scale,
    scale,
    depth: (z + 1) / 2,
  };
}
