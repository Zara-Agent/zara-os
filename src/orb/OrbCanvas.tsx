import { useEffect, useRef } from "react";
import type { OrbState } from "../lib/agents";
import { fibonacciSphere, rotateY, project, type Vec3 } from "./geometry";
import { mix } from "./color";

/* The Zoey-OS particle sphere: a canvas point cloud of glowing dots on a
 * slowly rotating sphere. Live state drives rotation speed, brightness and
 * pulse tempo. The ambient halo stays in CSS (box-shadow on .orb). */

interface StateCfg {
  speed: number;  // rad/s rotation
  bright: number; // overall dot intensity
  pulse: number;  // brightness swing amplitude
  period: number; // pulse period seconds
}

const CFG: Record<OrbState, StateCfg> = {
  idle:      { speed: 0.16, bright: 0.95, pulse: 0.10, period: 3.8 },
  listening: { speed: 0.45, bright: 1.20, pulse: 0.22, period: 1.7 },
  thinking:  { speed: 0.85, bright: 1.30, pulse: 0.25, period: 1.3 },
  talking:   { speed: 0.45, bright: 1.25, pulse: 0.30, period: 0.9 },
  paused:    { speed: 0.04, bright: 0.50, pulse: 0.04, period: 7.0 },
  error:     { speed: 0.10, bright: 0.75, pulse: 0.35, period: 2.4 },
};

function hexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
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

    const points: Vec3[] = fibonacciSphere(hero ? 2200 : 1300);
    // brighter dots lean toward the tint, so the cloud shimmers in-hue
    const [ar, ag, ab] = hexRgb(accent);
    const [tr, tg, tb] = hexRgb(mix(accent, "#ffffff", 0.5));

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

    const draw = (now: number) => {
      const t = now / 1000 + phase;
      const cfg = CFG[stateRef.current] ?? CFG.idle;
      const w = canvas.width;
      const cx = w / 2;
      const radius = (w / 2) * 0.8; // headroom: perspective scale peaks ~1.18x
      const angle = t * cfg.speed;
      const breathe = 1 + cfg.pulse * Math.sin((t * 2 * Math.PI) / cfg.period);
      const bright = cfg.bright * breathe;
      const dotBase = Math.max(1.2, w / 110);

      ctx.clearRect(0, 0, w, w);
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < points.length; i++) {
        const [x, y, z] = rotateY(points[i], angle);
        const p = project([x, y, z], radius);
        // depth shading + a slow per-dot twinkle
        const tw = 0.8 + 0.2 * Math.sin(t * 1.5 + i * 1.7);
        const a = Math.min(1, (0.1 + 0.85 * p.depth * p.depth) * bright * tw);
        if (a < 0.02) continue;
        const k = p.depth * p.depth; // front dots pull toward the hot tint
        const r = Math.round(ar + (tr - ar) * k);
        const g = Math.round(ag + (tg - ag) * k);
        const b = Math.round(ab + (tb - ab) * k);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a})`;
        const size = dotBase * (0.5 + 0.8 * p.depth) * p.scale;
        ctx.beginPath();
        ctx.arc(cx + p.x, cx + p.y, size / 2, 0, Math.PI * 2);
        ctx.fill();
      }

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
