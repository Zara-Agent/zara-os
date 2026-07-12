import { useEffect, useRef } from "react";
import { fibonacciSphere, type Vec3 } from "./geometry";

/* Zoey-OS-style ambient backdrop: a large dotted particle sphere (like
 * zoeyos.com) sitting behind the whole app, with the wordmark/content layered
 * on top. Tiny crisp dots on the intact fibonacci spiral rows, two-tone
 * orange -> magenta, slowly rotating with a gentle breathe so the surface
 * flows and the silhouette subtly swells — not a rigid ball, not a lumpy blob.
 *
 * Rendering is deliberately GPU-SAFE and LIGHTWEIGHT:
 *  - plain solid `arc` fills with `source-over`, NO offscreen-sprite `drawImage`
 *    and NO `globalCompositeOperation = "lighter"`. Brave (and some Chromium
 *    builds) with hardware-accelerated 2D canvas on Wayland paint an
 *    additive-sprite canvas as fully blank; solid arcs render everywhere.
 *    (The per-agent OrbCanvas still uses the sprite technique — separate
 *    follow-up.)
 *  - the frame's rotation trig is computed once (not per dot), per-dot random
 *    values are precomputed once, and nothing is allocated inside the loop, so
 *    it stays cheap enough to leave running behind the whole app.
 *  - capped to ~30fps (the rotation is slow enough that this is invisible) to
 *    keep the laptop free for normal use. Browsers also pause rAF when the tab
 *    is hidden, so it costs nothing in the background.
 *
 * Fixed + full viewport + pointer-events:none: purely decorative, never
 * intercepts clicks. Transparent canvas — the page's dark body colour shows
 * through. Honours prefers-reduced-motion by painting one static frame. */

const TILT = 0.35;
const SPEED = 0.2;       // rad/s rotation
const BRIGHT = 1.0;
const PULSE = 0.06;      // gentle breathe amplitude
const PERIOD = 4.6;      // breathe seconds
const N_DOTS = 5200;
const RADIUS_FRAC = 0.32; // sphere radius as a fraction of min(viewport)
const FRAME_MS = 33;      // ~30fps cap
// Seed the clock well past zero so the very first painted frame is already
// mid-motion — otherwise load looks like a static/rigid sphere for a beat.
const TIME_SEED = 37;

const DOT_COLOR = "#ff9a3c"; // single warm-orange dot color (matches the wordmark)

/** Deterministic per-dot pseudo-random in [0,1). */
function dotRand(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function BackgroundOrb() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return; // jsdom / context unavailable: skip silently

    const points: Vec3[] = fibonacciSphere(N_DOTS);
    const n = points.length;

    // precompute per-dot constants once (were re-derived every frame)
    const baseArr = new Float32Array(n);
    const svArr = new Float32Array(n);
    const phaseArr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      baseArr[i] = 0.55 + 0.45 * dotRand(i * 5 + 2);
      svArr[i] = 0.9 + 0.2 * dotRand(i * 7 + 4);
      phaseArr[i] = i * 1.7; // twinkle phase
    }

    let raf = 0;
    let W = 0;
    let H = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      // Size the buffer from the canvas's OWN rendered size, not innerWidth/
      // Height — a 100%-vs-innerWidth mismatch (scrollbars) would stretch the
      // buffer on display and render the round sphere as an oval.
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);

    const draw = (t: number) => {
      const cx = W / 2;
      const cy = H * 0.44;
      const radius = Math.min(W, H) * RADIUS_FRAC;
      const twoR = 2 * radius;
      const angle = t * SPEED;
      const cosA = Math.cos(angle); // rotation trig: once per frame, not per dot
      const sinA = Math.sin(angle);
      const breathe = 1 + PULSE * Math.sin((t * 2 * Math.PI) / PERIOD);
      const bright = BRIGHT * breathe;
      const dotBase = Math.max(0.7, radius / 390);
      // breathe deformation time terms (constant across dots this frame)
      const d0 = t * 0.6;
      const d1 = -t * 0.46;
      const d2 = t * 0.75;
      const tw0 = t * 1.5;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = DOT_COLOR; // one colour for every dot — set once, not per dot

      for (let i = 0; i < n; i++) {
        const u = points[i];
        const ux = u[0];
        const uy = u[1];
        const uz = u[2];
        // gentle breathe that keeps the spiral rows intact
        const def =
          1 +
          0.07 * Math.sin(ux * 2.4 + d0) +
          0.05 * Math.sin(uy * 3.0 + d1) +
          0.035 * Math.sin(uz * 3.8 + d2);
        const dx = ux * def;
        const dy = uy * def;
        const dz = uz * def;
        // rotateY (inlined with the frame's cosA/sinA)
        const rx = dx * cosA + dz * sinA;
        const rz = -dx * sinA + dz * cosA;
        // fixed X tilt so rotation bands run diagonally, like Zoey
        const y2 = dy * cosT - rz * sinT;
        const z2 = dy * sinT + rz * cosT;
        // perspective project (inlined; no per-dot allocation)
        const scale = 6 / (6 - z2 * 0.9);
        const ox = rx * radius * scale;
        const oy = y2 * radius * scale;
        const depth = (z2 + 1) / 2;

        const twinkle = 0.7 + 0.3 * Math.sin(tw0 + phaseArr[i]);
        const depthGlow = 0.2 + 0.8 * depth * Math.sqrt(depth); // cheaper than pow(,1.5)
        const mixT = Math.min(1, Math.max(0, (ox - oy) / twoR + 0.5));
        const lit = 0.55 + 0.75 * mixT;
        const a = Math.min(1, depthGlow * bright * lit * baseArr[i] * twinkle);
        if (a < 0.04) continue;

        const rad = dotBase * (0.55 + 0.85 * depth) * scale * svArr[i];
        const px = cx + ox;
        const py = cy + oy;

        // fillRect instead of arc+fill — at these tiny sizes a square dot is
        // visually identical to a circle but many times cheaper to rasterize
        // (no path construction), which is what keeps the whole field smooth.
        // soft halo only on the brighter (front) dots — dim ones don't need it
        if (a > 0.22) {
          const hr = rad * 1.9;
          ctx.globalAlpha = a * 0.2;
          ctx.fillRect(px - hr, py - hr, hr * 2, hr * 2);
        }
        ctx.globalAlpha = a;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }
      ctx.globalAlpha = 1;
    };

    if (reduced) {
      draw(TIME_SEED);
    } else {
      let last = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        if (now - last < FRAME_MS) return; // ~30fps cap
        last = now;
        draw(now / 1000 + TIME_SEED);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
