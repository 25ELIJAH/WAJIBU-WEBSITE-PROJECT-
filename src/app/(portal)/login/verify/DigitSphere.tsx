"use client";

import { useEffect, useRef } from "react";

export type Phase = "typing" | "checking" | "passed" | "failed";

const COUNT = 84;
const points = Array.from({ length: COUNT }, (_, i) => {
  // spread evenly over a sphere (Fibonacci lattice)
  const y = 1 - (2 * (i + 0.5)) / COUNT;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, digit: String(i % 10) };
});

/**
 * A slowly turning globe of digits with the WAJIBU mark in the middle. It speeds up while the code is checked, turns red
 * on a wrong code, and collapses into a tick that draws itself on the right one. Decorative only.
 */
export default function DigitSphere({ phase }: { phase: Phase }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const now = useRef(phase);
  now.current = phase;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let turn = 0;
    let speed = 0.5;
    let size = 1; // 1 = full globe, 0 = collapsed behind the tick
    let last = performance.now();

    const draw = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const p = now.current;
      speed += ((p === "checking" ? 3.2 : p === "failed" ? 0.9 : 0.5) - speed) * Math.min(1, dt * 4);
      size += ((p === "passed" ? 0 : 1) - size) * Math.min(1, dt * (p === "passed" ? 6 : 3));
      if (!still) turn += speed * dt;

      const px = window.devicePixelRatio || 1;
      const w = el.clientWidth;
      if (el.width !== Math.round(w * px)) el.width = el.height = Math.round(w * px);
      ctx.setTransform(px, 0, 0, px, 0, 0);
      ctx.clearRect(0, 0, w, w);
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const radius = w * 0.43 * size;
      const [sy, cy, sx, cx] = [Math.sin(turn), Math.cos(turn), Math.sin(0.35), Math.cos(0.35)];
      for (const q of points) {
        const x = q.x * cy + q.z * sy;
        const z0 = q.z * cy - q.x * sy;
        const y = q.y * cx - z0 * sx;
        const depth = (q.y * sx + z0 * cx + 1) / 2; // 0 = far side, 1 = nearest
        ctx.globalAlpha = (0.12 + 0.88 * depth * depth) * size;
        ctx.font = `500 ${(6 + 5.5 * depth) * (w / 124)}px ui-monospace, Menlo, Consolas, monospace`;
        ctx.fillText(q.digit, w / 2 + x * radius, w / 2 + y * radius);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="pt-sphere" data-phase={phase} aria-hidden="true">
      <canvas ref={canvas} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/wajibu_logo.jpeg" alt="" width={34} height={34} />
      <svg viewBox="0 0 52 52">
        <circle cx="26" cy="26" r="23" pathLength={1} />
        <path d="M16 27 l7 7 l14 -15" pathLength={1} />
      </svg>
    </div>
  );
}
