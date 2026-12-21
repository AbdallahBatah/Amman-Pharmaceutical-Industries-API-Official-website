import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useReducedMotion } from "framer-motion";

export interface DotFieldHandle {
  /** start a ripple at client (viewport) coordinates */
  ripple: (clientX: number, clientY: number, strength?: number) => void;
}

interface Ripple { x: number; y: number; t0: number; s: number }

/**
 * A calm grid of fine dots that behaves like the surface of a tear film: it ripples where a
 * drop lands and bends gently around the cursor. Canvas 2D, pauses when idle or off-screen.
 */
const DotField = forwardRef<DotFieldHandle, { className?: string }>(function DotField({ className = "" }, ref) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ripples = useRef<Ripple[]>([]);
  const kick = useRef<() => void>(() => {});

  useImperativeHandle(ref, () => ({
    ripple: (cx, cy, s = 1) => {
      const c = canvasRef.current;
      if (!c || reduce) return;
      const r = c.getBoundingClientRect();
      ripples.current.push({ x: cx - r.left, y: cy - r.top, t0: performance.now(), s });
      if (ripples.current.length > 8) ripples.current.shift();
      kick.current();
    },
  }), [reduce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0, gap = 24;
    let dots: { x: number; y: number }[] = [];
    const mouse = { x: -9999, y: -9999, active: false };
    let frame = 0, running = false, visible = true, lastMove = 0;

    const layout = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W < 640 ? 20 : 26;
      dots = [];
      const ox = (W % gap) / 2, oy = (H % gap) / 2;
      for (let y = oy; y < H; y += gap) for (let x = ox; x < W; x += gap) dots.push({ x, y });
      draw(performance.now());
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const rs = ripples.current.filter((r) => now - r.t0 < 2600);
      ripples.current = rs;
      for (const d of dots) {
        let dx = 0, dy = 0, glow = 0;
        for (const r of rs) {
          const t = (now - r.t0) / 1000;
          const front = t * 260;
          const vx = d.x - r.x, vy = d.y - r.y;
          const dist = Math.hypot(vx, vy) || 1;
          const k = Math.exp(-(((dist - front) / 34) ** 2)) * Math.exp(-t * 1.25) * r.s;
          if (k > 0.01) {
            const push = Math.sin((dist - front) / 9) * 7 * k;
            dx += (vx / dist) * push; dy += (vy / dist) * push; glow += k;
          }
        }
        if (mouse.active) {
          const vx = d.x - mouse.x, vy = d.y - mouse.y;
          const dist = Math.hypot(vx, vy);
          if (dist < 110) {
            const k = (1 - dist / 110) ** 2;
            dx += (vx / (dist || 1)) * 9 * k; dy += (vy / (dist || 1)) * 9 * k; glow += k * 0.6;
          }
        }
        const g = Math.min(1, glow);
        // calm dots are faint maroon; disturbed dots turn clear-aqua and grow slightly
        ctx.fillStyle = g > 0.05 ? `hsla(190, 58%, 44%, ${0.22 + g * 0.6})` : "hsla(343, 45%, 40%, 0.22)";
        ctx.beginPath();
        ctx.arc(d.x + dx, d.y + dy, 1.25 + g * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      return rs.length > 0 || (mouse.active && now - lastMove < 900);
    };

    const loop = () => {
      if (!visible || document.hidden) { running = false; return; }
      const busy = draw(performance.now());
      if (busy) frame = requestAnimationFrame(loop);
      else running = false;
    };
    kick.current = () => {
      if (reduce || running) return;
      running = true;
      frame = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      mouse.active = x >= 0 && y >= 0 && x <= W && y <= H && e.pointerType !== "touch";
      mouse.x = x; mouse.y = y; lastMove = performance.now();
      if (mouse.active) kick.current();
    };
    const onLeave = () => { mouse.active = false; kick.current(); };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick.current(); });
    io.observe(canvas);
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect(); io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} style={{ width: "100%", height: "100%" }} aria-hidden="true" data-testid="dot-field" />;
});

export default DotField;
