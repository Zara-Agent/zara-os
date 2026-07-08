import { useEffect, useRef } from "react";
import type { OrbState } from "../lib/agents";
import { fibonacciSphere, rotateY, project, type Vec3 } from "./geometry";
import { mix, hueRotate, saturate } from "./color";

/* The Zoey-OS particle sphere: a canvas point cloud of glowing dots on a
 * slowly rotating sphere. Each dot is a pre-rendered radial-gradient sprite
 * (hot core + soft halo) so the additive 'lighter' blend gives a cheap bloom.
 * The color story is two-tone like zoeyos.com: the agent accent flows into a
 * +45° hue across the sphere diagonal, with ~12% brighter white-hot sparks.
 * Live state drives rotation speed, brightness and pulse tempo. */

interface StateCfg {
  speed: number;  // rad/s rotation
  bright: number; // overall dot intensity
  pulse: number;  // brightness swing amplitude
  period: number; // pulse period seconds
}

const CFG: Record<OrbState, StateCfg> = {
  idle:      { speed: 0.16, bright: 1.0,  pulse: 0.10, period: 3.8 },
  listening: { speed: 0.45, bright: 1.15, pulse: 0.20, period: 1.7 },
  thinking:  { speed: 0.85, bright: 1.25, pulse: 0.22, period: 1.3 },
  talking:   { speed: 0.45, bright: 1.2,  pulse: 0.28, period: 0.9 },
  paused:    { speed: 0.04, bright: 0.55, pulse: 0.04, period: 7.0 },
  error:     { speed: 0.10, bright: 0.8,  pulse: 0.35, period: 2.4 },
};

const TILT = 0.35;      // fixed x-axis lean so the lattice reads as 3D
const PALETTE_N = 6;    // sprites along the accent → +45° hue ramp
const SPARK_FRACTION = 0.12;

/** Pre-render one glowing dot: white-hot core into `color` halo. */
function makeSprite(color: string, hot: number): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, mix(color, "#ffffff", hot));
  grad.addColorStop(0.22, color);
  grad.addColorStop(0.55, `${color}30`);
  grad.addColorStop(1, `${color}00`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Deterministic per-dot pseudo-random in [0,1) so renders are stable. */
function dotRand(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function OrbCanvas({ accent, state, hero = false, phase = 0 }: {
  accent: string;
  state: OrbState;
  hero?: boolean;
  phase?: number; // per-agent offset so the field never syncs
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return; // jsdom / test env

    // Sparse like Zoey: the sphere must stay airy and see-through, not a
    // knitted solid. Jitter breaks the fibonacci weave into organic scatter.
    const points: Vec3[] = fibonacciSphere(hero ? 900 : 450).map((p, i) => {
      const j = 0.06;
      const v: Vec3 = [
        p[0] + (dotRand(i * 3 + 1) - 0.5) * j,
        p[1] + (dotRand(i * 3 + 2) - 0.5) * j,
        p[2] + (dotRand(i * 3 + 3) - 0.5) * j,
      ];
      const len = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / len, v[1] / len, v[2] / len];
    });
    // push the accent toward neon before building sprites — additive blending
    // over black washes color out, so start hotter than the UI accent
    const acc = saturate(accent, 1.6);
    const accent2 = hueRotate(acc, 45);
    const sprites: HTMLCanvasElement[] = [];
    for (let i = 0; i < PALETTE_N; i++) {
      sprites.push(makeSprite(mix(acc, accent2, i / (PALETTE_N - 1)), 0.3));
    }
    const spark = makeSprite(mix(acc, "#ffffff", 0.55), 0.9);

    let raf = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.offsetWidth || 1;
      canvas.width = w * dpr;
      canvas.height = w * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cosT = Math.cos(TILT);
    const sinT = Math.sin(TILT);

    const draw = (now: number) => {
      const t = now / 1000 + phase;
      const cfg = CFG[stateRef.current] ?? CFG.idle;
      const w = canvas.width;
      const cx = w / 2;
      const radius = (w / 2) * 0.82;
      const angle = t * cfg.speed;
      const breathe = 1 + cfg.pulse * Math.sin((t * 2 * Math.PI) / cfg.period);
      // small sprites carry less halo area, so lift them to match the hero
      const bright = cfg.bright * breathe * (hero ? 1 : 1.3);
      const dotBase = Math.max(1.4, w / 95);

      ctx.clearRect(0, 0, w, w);
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < points.length; i++) {
        const [rx, ry, rz] = rotateY(points[i], angle);
        // fixed tilt around X so rotation bands run diagonally, like Zoey
        const y2 = ry * cosT - rz * sinT;
        const z2 = ry * sinT + rz * cosT;
        const p = project([rx, y2, z2], radius);
        const rnd = dotRand(i);
        const isSpark = rnd > 1 - SPARK_FRACTION;
        // wide per-dot variance: some dots barely-there, some vivid — that
        // uneven scatter is what makes Zoey's sphere read as organic
        const base = 0.45 + 0.55 * dotRand(i * 5 + 2);
        const tw = 0.7 + 0.3 * Math.sin(t * 1.5 + i * 1.7);
        const depthGlow = 0.18 + 0.82 * Math.pow(p.depth, 1.7);
        // two-tone across the screen diagonal (stable while rotating)
        const mixT = Math.min(1, Math.max(0, (p.x - p.y) / (2 * radius) + 0.5));
        // directional light: the accent2 side burns brighter, like Zoey's
        // magenta rim against the dimmer orange face
        const lit = 0.7 + 0.9 * mixT;
        const a = Math.min(
          1,
          depthGlow * bright * lit * (isSpark ? 1.1 : base * tw),
        );
        if (a < 0.03) continue;
        const sprite = isSpark
          ? spark
          : sprites[Math.round(mixT * (PALETTE_N - 1))];
        // sprite carries its own halo, so it draws ~3x the core size
        const sv = 0.7 + 0.8 * dotRand(i * 7 + 4);
        const s =
          dotBase * (0.6 + 0.8 * p.depth) * p.scale * sv * (isSpark ? 3.8 : 2.5);
        ctx.globalAlpha = a;
        ctx.drawImage(sprite, cx + p.x - s / 2, cx + p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;

      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [accent, hero, phase]);

  return <canvas ref={ref} className="orb-canvas" aria-hidden="true" />;
}
