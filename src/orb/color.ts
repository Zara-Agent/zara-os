// Derive each orb's full color story from its single agent accent.
// The Zoey OS look: a 3D sphere read from one radial gradient (bright tint
// core → accent → deep shade → dark rim) plus layered translucent glows.

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const clamp01 = (k: number) => Math.min(1, Math.max(0, k));

/** Blend hex color `a` toward `b` by k (0 = a, 1 = b). Returns lowercase #rrggbb. */
export function mix(a: string, b: string, k: number): string {
  const [ar, ag, ab] = hexRgb(a);
  const [br, bg, bb] = hexRgb(b);
  const t = clamp01(k);
  const ch = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${ch(ar, br)}${ch(ag, bg)}${ch(ab, bb)}`;
}

/** Hex + opacity → "rgba(r, g, b, a)" for glow shadows. */
export function alpha(hex: string, a: number): string {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export interface OrbPalette {
  tint: string;       // bright core (top-left of the sphere)
  deep: string;       // lower-sphere shade
  rim: string;        // darkest edge
  glowSoft: string;   // widest halo
  glowMid: string;    // mid halo / thinking base
  glowStrong: string; // thinking peak
}

export function orbPalette(accent: string): OrbPalette {
  return {
    tint: mix(accent, "#ffffff", 0.55),
    deep: mix(accent, "#000000", 0.42),
    rim: mix(accent, "#000000", 0.66),
    glowSoft: alpha(accent, 0.14),
    glowMid: alpha(accent, 0.28),
    glowStrong: alpha(accent, 0.5),
  };
}
