import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";

export interface DotFieldHandle {
  /** start a ripple at client (viewport) coordinates */
  ripple: (clientX: number, clientY: number, strength?: number) => void;
}

interface Ripple { x: number; y: number; t0: number; s: number }

const RED = "rgba(194, 31, 69, 0.55)";
const LINE = "rgba(139, 26, 58, 0.11)";

/** fire a ripple on the page-wide drop field from anywhere: window.dispatchEvent(new CustomEvent(DROP_RIPPLE, { detail: { x, y, s } })) */
export const DROP_RIPPLE = "api:drop-ripple";

/**
 * Page-wide background of small, faint outlined logo drops in a regular grid (rendered once in Layout,
 * fixed behind the content, visible in the page's empty spaces). A drop fills with soft red from the
 * bottom up when the cursor comes near or a ripple passes over it, then slowly empties again.
 * Canvas 2D with pre-rendered sprites; pauses when idle.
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
    const path = new Path2D(PATH_DROP);
    let W = 0, H = 0, gap = 34, dh = 13, dw = 9;
    let xs = new Float32Array(0), ys = new Float32Array(0), fill = new Float32Array(0);
    let outline: HTMLCanvasElement | null = null, solid: HTMLCanvasElement | null = null;
    const mouse = { x: -9999, y: -9999, active: false };
    let frame = 0, running = false, visible = true, lastMove = 0, last = performance.now();

    // sprites: one outlined drop and one filled drop, drawn once at device resolution
    const sprite = (kind: "line" | "fill") => {
      const c = document.createElement("canvas");
      c.width = Math.ceil((dw + 2) * dpr); c.height = Math.ceil((dh + 2) * dpr);
      const g = c.getContext("2d")!;
      const s = (dh / 74) * dpr;
      g.translate(dpr, dpr); g.scale(s, s); g.translate(-249, 0);
      if (kind === "fill") { g.fillStyle = RED; g.fill(path); }
      else { g.strokeStyle = LINE; g.lineWidth = (1.1 * dpr) / s; g.stroke(path); }
      return c;
    };

    const layout = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const small = W < 640;
      gap = small ? 34 : 42; dh = small ? 11 : 13; dw = dh * (48 / 74);
      outline = sprite("line"); solid = sprite("fill");
      const cols = Math.max(1, Math.floor(W / gap)), rows = Math.max(1, Math.floor(H / gap));
      const ox = (W - (cols - 1) * gap) / 2, oy = (H - (rows - 1) * gap) / 2;
      xs = new Float32Array(cols * rows); ys = new Float32Array(cols * rows); fill = new Float32Array(cols * rows);
      let i = 0;
      for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
        xs[i] = ox + cc * gap;
        ys[i] = oy + rr * gap; i++;
      }
      draw(performance.now());
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const rs = ripples.current.filter((r) => now - r.t0 < 2600);
      ripples.current = rs;
      const sw = Math.ceil((dw + 2) * dpr), sh = Math.ceil((dh + 2) * dpr);
      let busy = rs.length > 0 || (mouse.active && now - lastMove < 900);
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i], y = ys[i];
        let dx = 0, dy = 0, target = 0;
        for (const r of rs) {
          const t = (now - r.t0) / 1000;
          const vx = x - r.x, vy = y - r.y, dist = Math.hypot(vx, vy) || 1;
          const k = Math.exp(-(((dist - t * 280) / 38) ** 2)) * Math.exp(-t * 1.1) * r.s;
          if (k > 0.02) {
            const push = Math.sin((dist - t * 280) / 10) * 5 * k;
            dx += (vx / dist) * push; dy += (vy / dist) * push;
            target = Math.max(target, Math.min(1, k * 1.4));
          }
        }
        if (mouse.active) {
          const vx = x - mouse.x, vy = y - mouse.y, dist = Math.hypot(vx, vy);
          if (dist < 95) {
            const k = 1 - dist / 95;
            dx += (vx / (dist || 1)) * 6 * k * k; dy += (vy / (dist || 1)) * 6 * k * k;
            target = Math.max(target, Math.min(1, k * 1.6));
          }
        }
        // fill rises quickly toward the target, then drains slowly
        const f = fill[i];
        fill[i] = target > f ? f + (target - f) * Math.min(1, dt * 9) : Math.max(0, f - dt * 0.45);
        if (fill[i] > 0.005) busy = true;
        const px = Math.round((x + dx) * dpr - sw / 2), py = Math.round((y + dy) * dpr - sh / 2);
        if (outline) ctx.drawImage(outline, px, py);
        if (solid && fill[i] > 0.01) {
          const h = Math.max(1, Math.round(sh * fill[i]));
          ctx.drawImage(solid, 0, sh - h, sw, h, px, py + sh - h, sw, h);
        }
      }
      return busy;
    };

    const loop = () => {
      if (!visible || document.hidden) { running = false; return; }
      const busy = draw(performance.now());
      if (busy) frame = requestAnimationFrame(loop);
      else running = false;
    };
    kick.current = () => {
      if (reduce || running) return;
      running = true; last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      mouse.active = x >= 0 && y >= 0 && x <= W && y <= H;
      mouse.x = x; mouse.y = y; lastMove = performance.now();
      if (mouse.active) kick.current();
    };
    const onLeave = () => { mouse.active = false; kick.current(); };

    const onRipple = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number; s?: number }>).detail;
      if (!d || reduce) return;
      const r = canvas.getBoundingClientRect();
      ripples.current.push({ x: d.x - r.left, y: d.y - r.top, t0: performance.now(), s: d.s ?? 1 });
      if (ripples.current.length > 8) ripples.current.shift();
      kick.current();
    };
    window.addEventListener(DROP_RIPPLE, onRipple);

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
      window.removeEventListener(DROP_RIPPLE, onRipple);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} style={{ width: "100%", height: "100%" }} aria-hidden="true" data-testid="dot-field" />;
});

export default DotField;
