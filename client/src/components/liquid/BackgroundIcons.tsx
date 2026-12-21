import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";

/** fire a soft "splash" on the background icons from anywhere: window.dispatchEvent(new CustomEvent(DROP_RIPPLE, { detail: { x, y } })) */
export const DROP_RIPPLE = "api:drop-ripple";

const STROKE = [139, 26, 58]; // wine
const BASE_ALPHA = 0.17; // outline at rest: soft but visible
const HOT_ALPHA = 0.42; // outline when the cursor is near
const FILL = "rgba(194, 31, 69, 0.12)"; // soft blush fill when near

/** Fine line icons on a 24×24 grid. `closed` icons get a soft fill when the cursor comes near. */
const ICONS: { d: string; closed?: boolean; logo?: boolean }[] = [
  { d: PATH_DROP, closed: true, logo: true }, // the logo drop
  { d: "M2 12C5 6.6 19 6.6 22 12C19 17.4 5 17.4 2 12Z M15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12Z", closed: true }, // eye
  { d: "M9.2 2.5H14.8V6.5H9.2Z M10 6.5H14V9.5L13.2 17.5H10.8L10 9.5Z M12 20C11.2 21 11.2 21.9 12 22.1C12.8 21.9 12.8 21 12 20Z" }, // dropper
  { d: "M10.6 2H13.4L14 6.5H10Z M8.6 6.5H15.4V8.6H8.6Z M8 8.6H16V20.5A1.5 1.5 0 0 1 14.5 22H9.5A1.5 1.5 0 0 1 8 20.5Z M8 14H16", closed: true }, // nasal spray
  { d: "M8.6 6.6A2.4 2.4 0 1 1 3.8 6.6A2.4 2.4 0 1 1 8.6 6.6Z M20.2 6A2.4 2.4 0 1 1 15.4 6A2.4 2.4 0 1 1 20.2 6Z M14.4 17.6A2.4 2.4 0 1 1 9.6 17.6A2.4 2.4 0 1 1 14.4 17.6Z M8.6 6.5L15.4 6.1 M7.3 8.8L10.7 15.4 M16.9 8.3L13.4 15.4" }, // molecule
  { d: "M4.5 19.5C4.5 10.5 10.5 4.5 19.5 4.5C19.5 13.5 13.5 19.5 4.5 19.5Z M4.5 19.5L13.5 10.5", closed: true }, // leaf
  { d: "M3 10C7 15 17 15 21 10 M6 12.6L4.4 15.2 M9.4 13.8L8.7 16.8 M14.6 13.8L15.3 16.8 M18 12.6L19.6 15.2" }, // lashes
  { d: "M12 5V19 M5 12H19" }, // plus
];

interface Item { icon: number; side: 0 | 1; gx: number; vy: number; size: number; rot: number; spin: number; depth: number; hot: number }

/** small deterministic PRNG so the layout is the same on every visit */
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/**
 * Page background: a handful of very faint line icons (logo drop, eye, dropper, nasal spray, molecule,
 * leaf, lashes) placed only in the side margins, never behind the content column. They drift slowly with
 * scroll (parallax) and gently fill/darken when the cursor comes near or a splash passes.
 * Rendered once in Layout, fixed behind the page. Canvas 2D; only redraws on scroll, pointer or splash.
 */
export default function BackgroundIcons({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const paths = ICONS.map((i) => new Path2D(i.d));
    let W = 0, H = 0, V = 1, gutter = 0;
    let items: Item[] = [];
    const mouse = { x: -9999, y: -9999 };
    const splashes: { x: number; y: number; t0: number }[] = [];
    let frame = 0, running = false, last = performance.now();

    const layout = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const small = W < 640;
      // the content column is max-w-7xl (1280px) with 16–24px padding: icons live outside it
      gutter = Math.max(small ? 14 : 96, (W - 1280) / 2 + (small ? 8 : 20));
      V = Math.max(H * 2.2, 1500); // virtual band the icons wrap around in, taller than the viewport
      const perSide = small ? 4 : Math.round(V / 260);
      const rand = rng(small ? 7 : 11);
      items = [];
      for (const side of [0, 1] as const) {
        for (let k = 0; k < perSide; k++) {
          const size = small ? 22 + rand() * 6 : 30 + rand() * 16;
          const wide = gutter > size * 1.8;
          items.push({
            icon: (k * 3 + side * 5 + Math.floor(rand() * 2)) % ICONS.length,
            side,
            // inside a wide margin: anywhere in it; narrow margin: hug the edge, partly cropped
            gx: wide ? size * 0.7 + rand() * (gutter - size * 1.4) : -size * 0.15 + rand() * size * 0.35,
            vy: ((k + 0.25 + rand() * 0.5) / perSide) * V,
            size,
            rot: (rand() - 0.5) * 0.7,
            spin: (rand() - 0.5) * 0.0006,
            depth: 0.18 + rand() * 0.3,
            hot: 0,
          });
        }
      }
      draw(performance.now());
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sy = reduce ? 0 : window.scrollY;
      while (splashes.length && now - splashes[0].t0 > 1800) splashes.shift();
      let busy = splashes.length > 0;
      for (const it of items) {
        const s = it.size;
        const x = it.side === 0 ? it.gx : W - it.gx;
        let y = (((it.vy - sy * it.depth) % V) + V) % V - s; // wrap well outside the viewport
        if (y < -s * 2 || y > H + s * 2) { it.hot = 0; continue; }
        // proximity to the cursor or a passing splash
        let target = Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 150);
        for (const sp of splashes) {
          const t = (now - sp.t0) / 1000, d = Math.hypot(x - sp.x, y - sp.y);
          target = Math.max(target, Math.exp(-(((d - t * 520) / 90) ** 2)) * Math.exp(-t * 1.2));
        }
        it.hot += (target - it.hot) * Math.min(1, dt * (target > it.hot ? 7 : 2.2));
        if (Math.abs(target - it.hot) > 0.01) busy = true;
        const icon = ICONS[it.icon];
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.translate(x, y);
        ctx.rotate(it.rot + sy * it.spin);
        const lift = 1 + it.hot * 0.08;
        if (icon.logo) { const k = (s / 74) * lift; ctx.scale(k, k); ctx.translate(-273, -37); }
        else { const k = (s / 24) * lift; ctx.scale(k, k); ctx.translate(-12, -12); }
        const unit = icon.logo ? 74 / s : 24 / s; // keeps strokes ~1.2px whatever the icon size
        if (icon.closed && it.hot > 0.02) { ctx.globalAlpha = it.hot; ctx.fillStyle = FILL; ctx.fill(paths[it.icon]); ctx.globalAlpha = 1; }
        const a = BASE_ALPHA + (HOT_ALPHA - BASE_ALPHA) * it.hot;
        ctx.strokeStyle = `rgba(${STROKE[0]}, ${STROKE[1]}, ${STROKE[2]}, ${a})`;
        ctx.lineWidth = 1.4 * unit;
        ctx.lineCap = "round"; ctx.lineJoin = "round";
        ctx.stroke(paths[it.icon]);
      }
      return busy;
    };

    const loop = () => {
      running = false;
      if (document.hidden) return;
      if (draw(performance.now())) { running = true; frame = requestAnimationFrame(loop); }
    };
    const kick = () => {
      if (running) return;
      running = true; last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const onScroll = () => kick();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      kick();
    };
    const onLeave = () => { mouse.x = mouse.y = -9999; kick(); };
    const onSplash = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (!d) return;
      const r = canvas.getBoundingClientRect();
      splashes.push({ x: d.x - r.left, y: d.y - r.top, t0: performance.now() });
      if (splashes.length > 4) splashes.shift();
      kick();
    };

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(canvas);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (!reduce) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
      window.addEventListener(DROP_RIPPLE, onSplash);
    }
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener(DROP_RIPPLE, onSplash);
    };
  }, [reduce]);

  return <canvas ref={canvasRef} className={`pointer-events-none ${className}`} style={{ width: "100%", height: "100%" }} aria-hidden="true" data-testid="bg-icons" />;
}
