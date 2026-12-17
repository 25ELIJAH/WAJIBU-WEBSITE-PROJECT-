"use client";

import { useEffect, useRef } from "react";

export type Phase = "typing" | "checking" | "passed" | "failed";

const COUNT = 150;
const points = Array.from({ length: COUNT }, (_, i) => {
  // spread evenly over a sphere (Fibonacci lattice)
  const y = 1 - (2 * (i + 0.5)) / COUNT;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, digit: String((i * 7 + Math.floor(i / 10) * 3) % 10) };
});

const WHITE = [235, 235, 238];
const RED = [229, 106, 122];
const GREEN = [110, 190, 165];

/**
 * A dense globe of digits that turns slowly, its near side drifting left. It turns red on a wrong code, and on the right
 * one it crumples inwards and gives way to a ring that draws itself, then a tick. Decorative only.
 */
export default function DigitSphere({ phase }: { phase: Phase }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef(phase);
  now.current = phase;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    let frame = 0;
    let turn = 0;
    let red = 0;
    let gone = 0; // 0 = whole globe, 1 = fully crumpled
    let last = performance.now();

    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const p = now.current;
      red += ((p === "failed" ? 1 : 0) - red) * Math.min(1, dt * 6);
      gone = p === "passed" ? Math.min(1, gone + dt / 0.55) : 0;
      turn -= (p === "passed" ? 2.4 : 0.28) * dt;

      const px = window.devicePixelRatio || 1;
      const w = el.clientWidth;
      if (el.width !== Math.round(w * px)) el.width = el.height = Math.round(w * px);
      ctx.setTransform(px, 0, 0, px, 0, 0);
      ctx.clearRect(0, 0, w, w);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const ease = 1 - Math.pow(1 - gone, 3);
      const to = p === "passed" ? GREEN : RED;
      const mix = p === "passed" ? ease : red;
      ctx.fillStyle = `rgb(${WHITE.map((c, k) => Math.round(c + (to[k] - c) * mix)).join(",")})`;
      ctx.filter = gone > 0 ? `blur(${ease * 2}px)` : "none";

      const radius = w * 0.43 * (1 - 0.68 * ease);
      const [sy, cy, sx, cx] = [Math.sin(turn), Math.cos(turn), Math.sin(0.28), Math.cos(0.28)];
      for (const q of points) {
        const x = q.x * cy + q.z * sy;
        const z0 = q.z * cy - q.x * sy;
        const y = q.y * cx - z0 * sx;
        const depth = (q.y * sx + z0 * cx + 1) / 2; // 0 = far side, 1 = nearest
        ctx.globalAlpha = (0.07 + 0.93 * Math.pow(depth, 2.3)) * (1 - gone * gone);
        ctx.font = `600 ${(5.4 + 4.6 * depth) * (w / 176) * (1 - 0.4 * ease)}px ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`;
        ctx.fillText(q.digit, w / 2 + x * radius, w / 2 + y * radius * (1 - 0.35 * ease));
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="otp-sphere" data-phase={phase} aria-hidden="true">
      <canvas ref={canvas} />
      <svg viewBox="0 0 52 52">
        <circle cx="26" cy="26" r="24" pathLength={1} transform="rotate(-90 26 26)" />
        <path d="M17.5 27 l6 6 l11.5 -12.5" pathLength={1} />
      </svg>
    </div>
  );
}
