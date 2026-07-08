import { useEffect, useRef } from "react";
import type { OrbState } from "../lib/agents";
import { fibonacciSphere, rotateY, project, type Vec3 } from "./geometry";
import { mix, hueRotate } from "./color";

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

    const points: Vec3[] = fibonacciSphere(hero ? 2400 : 1500);
    const accent2 = hueRotate(accent, 45);
    const sprites: HTMLCanvasElement[] = [];
    for (let i = 0; i < PALETTE_N; i++) {
      sprites.push(makeSprite(mix(accent, accent2, i / (PALETTE_N - 1)), 0.45));
    }
    const spark = makeSprite(mix(accent, "#ffffff", 0.55), 0.9);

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
      const bright = cfg.bright * breathe;
      const dotBase = Math.max(1.4, w / 120);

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
        // slow per-dot shimmer; sparks stay hot
        const tw = 0.82 + 0.18 * Math.sin(t * 1.5 + i * 1.7);
        const depthGlow = 0.25 + 0.75 * Math.pow(p.depth, 1.7);
        const a = Math.min(1, depthGlow * bright * (isSpark ? 1 : tw));
        if (a < 0.03) continue;
        // two-tone across the screen diagonal (stable while rotating)
        const mixT = Math.min(1, Math.max(0, (p.x - p.y) / (2 * radius) + 0.5));
        const sprite = isSpark
          ? spark
          : sprites[Math.round(mixT * (PALETTE_N - 1))];
        // sprite carries its own halo, so it draws ~3x the core size
        const s =
          dotBase * (0.6 + 0.8 * p.depth) * p.scale * (isSpark ? 3.8 : 2.5);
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
