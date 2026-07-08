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

/** Rotate a hex color's hue by `deg` degrees (HSL space), keeping s/l. */
export function hueRotate(hex: string, deg: number): string {
  const [r, g, b] = hexRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d > 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  h = (((h + deg / 360) % 1) + 1) % 1;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  const seg = Math.floor(h * 6) % 6;
  const rgb1 = [
    [c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x],
  ][seg];
  const ch = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${ch(rgb1[0])}${ch(rgb1[1])}${ch(rgb1[2])}`;
}

/** Scale a hex color's HSL saturation by `k` (clamped to full), keeping h/l. */
export function saturate(hex: string, k: number): string {
  const [r, g, b] = hexRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return hex.toLowerCase(); // gray: nothing to saturate
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  const s = Math.min(1, (d / (1 - Math.abs(2 * l - 1))) * k);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  const seg = Math.floor(h * 6) % 6;
  const rgb1 = [
    [c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x],
  ][seg];
  const ch = (v: number) =>
    Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${ch(rgb1[0])}${ch(rgb1[1])}${ch(rgb1[2])}`;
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
    tint: mix(accent, "#ffffff", 0.35),
    deep: mix(accent, "#000000", 0.42),
    rim: mix(accent, "#000000", 0.66),
    glowSoft: alpha(accent, 0.14),
    glowMid: alpha(accent, 0.28),
    glowStrong: alpha(accent, 0.5),
  };
}
