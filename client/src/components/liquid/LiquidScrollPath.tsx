import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useReducedMotion } from "framer-motion";
import LiquidDrop from "./LiquidDrop";

/**
 * A wavy liquid line that runs down the page margins and crosses sides between sections.
 * The logo drop travels along it as the visitor scrolls and makes a ripple at every section.
 *
 * Mount it inside a `position: relative` <main>. Pages can mark where the path starts with
 * `data-liquid-start` (e.g. the bottom of a page hero). Add `data-liquid-handoff` when the hero
 * animates its own drop down to that point (home): the path drop then stays hidden until it arrives.
 */

type Sample = { x: number; y: number; len: number };

const STEP = 8; // px between samples
const BLEND_DESKTOP = 260; // vertical distance used to cross from one side to the other
const BLEND_MOBILE = 130;

function smoothstep(t: number) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export default function LiquidScrollPath() {
  const [location] = useLocation();
  const reduce = useReducedMotion();
  const overlayRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const rippleLayerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const samples = useRef<Sample[]>([]);
  const crossings = useRef<{ y: number; x: number }[]>([]);
  const total = useRef(0);
  const current = useRef<number | null>(null);
  const lastY = useRef<number | null>(null);
  const handoff = useRef(false);
  const raf = useRef<number>(0);

  useEffect(() => {
    if (reduce) return;
    const overlay = overlayRef.current;
    const main = overlay?.parentElement;
    if (!overlay || !main) return;

    const build = () => {
      const W = main.clientWidth;
      const H = main.scrollHeight;
      if (W === 0 || H === 0) return;
      const rtl = document.documentElement.dir === "rtl";
      const mobile = W < 768;
      const BLEND = mobile ? BLEND_MOBILE : BLEND_DESKTOP;
      const startBlend = mobile ? 70 : 220;
      const gutter = mobile ? 12 : Math.max(18, Math.min(64, (W - 1280) / 4 + 24));
      const sideX = (k: number) => {
        const left = k % 2 === 0;
        const isStart = rtl ? !left : left;
        return isStart ? gutter : W - gutter;
      };

      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const startEl = main.querySelector<HTMLElement>("[data-liquid-start]");
      const y0 = startEl ? startEl.getBoundingClientRect().bottom + window.scrollY - mainTop : 40;
      const startX = startEl ? W / 2 : sideX(0);
      handoff.current = !!startEl?.hasAttribute("data-liquid-handoff");

      // Section boundaries (top-level sections only) become the crossing points.
      const tops: number[] = [];
      main.querySelectorAll<HTMLElement>("section").forEach((s) => {
        if (s.parentElement?.closest("section")) return;
        const r = s.getBoundingClientRect();
        const y = r.top + window.scrollY - mainTop;
        if (r.height > 160 && y > y0 + BLEND * 1.5 && y < H - BLEND) tops.push(y);
      });
      tops.sort((a, b) => a - b);
      const bounds: number[] = [];
      tops.forEach((y) => {
        if (!bounds.length || y - bounds[bounds.length - 1] > BLEND * 2.2) bounds.push(y);
      });

      const end = H - 24;
      const amp = mobile ? 3 : 7;
      const pts: Sample[] = [];
      let len = 0;
      for (let y = y0; y <= end; y += STEP) {
        // which side are we on, and are we blending toward the next one?
        let k = 0;
        while (k < bounds.length && y > bounds[k] + BLEND / 2) k++;
        let x = sideX(k);
        if (k < bounds.length && y > bounds[k] - BLEND / 2) {
          const t = smoothstep((y - (bounds[k] - BLEND / 2)) / BLEND);
          x = sideX(k) + (sideX(k + 1) - sideX(k)) * t;
        }
        x += Math.sin(y / 95) * amp;
        // ease out of the centred start point
        if (startEl) {
          const t = smoothstep((y - y0) / startBlend);
          x = startX + (x - startX) * t;
        }
        if (pts.length) {
          const p = pts[pts.length - 1];
          len += Math.hypot(x - p.x, y - p.y);
        }
        pts.push({ x, y, len });
      }
      samples.current = pts;
      total.current = len;
      crossings.current = bounds.map((b) => {
        const s = pts[Math.min(pts.length - 1, Math.max(0, Math.round((b - y0) / STEP)))];
        return { y: b, x: s ? s.x : W / 2 };
      });

      const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
      baseRef.current?.setAttribute("d", d);
      trailRef.current?.setAttribute("d", d);
      setSize({ w: W, h: H });
      current.current = null;
      tick();
    };

    const locate = (targetY: number) => {
      const pts = samples.current;
      if (!pts.length) return null;
      let lo = 0, hi = pts.length - 1;
      if (targetY <= pts[0].y) return { ...pts[0], i: 0, hidden: true };
      if (targetY >= pts[hi].y) return { ...pts[hi], i: hi, hidden: false };
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (pts[mid].y < targetY) lo = mid; else hi = mid;
      }
      const a = pts[lo], b = pts[hi];
      const t = (targetY - a.y) / (b.y - a.y || 1);
      return { x: a.x + (b.x - a.x) * t, y: targetY, len: a.len + (b.len - a.len) * t, i: lo, hidden: false };
    };

    const ripple = (x: number, y: number) => {
      const layer = rippleLayerRef.current;
      if (!layer) return;
      for (let r = 0; r < 2; r++) {
        const el = document.createElement("span");
        const size = window.innerWidth < 768 ? 70 : 120;
        el.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 4}px;width:${size}px;height:${size / 2}px;border-radius:50%;border:1.5px solid hsl(343 69% 40% / .5);animation:ripple-out 1.3s ${r * 0.22}s cubic-bezier(.2,.7,.3,1) forwards;opacity:0;pointer-events:none;`;
        layer.appendChild(el);
        setTimeout(() => el.remove(), 1800);
      }
    };

    const tick = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(step);
    };

    const step = () => {
      const pts = samples.current;
      const drop = dropRef.current;
      if (!pts.length || !drop) return;
      const mainTop = main.getBoundingClientRect().top + window.scrollY;
      const target = window.scrollY + window.innerHeight * 0.44 - mainTop;
      const prev = current.current ?? target;
      const next = prev + (target - prev) * 0.16;
      const settled = Math.abs(target - next) < 0.4;
      current.current = settled ? target : next;
      const pos = locate(current.current);
      if (!pos) return;

      const v = current.current - prev;
      const stretch = 1 + Math.min(0.45, Math.abs(v) / 45);
      const a = pts[Math.max(0, pos.i - 2)], b = pts[Math.min(pts.length - 1, pos.i + 2)];
      const angle = (Math.atan2(b.x - a.x, b.y - a.y) * -180) / Math.PI;
      const hide = pos.hidden && handoff.current;
      drop.style.opacity = hide ? "0" : "1";
      drop.style.transform = `translate(${pos.x}px, ${pos.y}px) rotate(${angle * 0.8}deg) scale(${1 / Math.sqrt(stretch)}, ${stretch})`;
      trailRef.current?.setAttribute("stroke-dasharray", `${pos.hidden ? 0 : pos.len} ${total.current + 10}`);

      // ripples when passing a section boundary
      if (lastY.current !== null) {
        for (const c of crossings.current) {
          if ((lastY.current < c.y && current.current >= c.y) || (lastY.current > c.y && current.current <= c.y)) ripple(c.x, c.y);
        }
      }
      lastY.current = current.current;
      if (!settled) raf.current = requestAnimationFrame(step);
    };

    build();
    const ro = new ResizeObserver(() => build());
    ro.observe(main);
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", build);
    // content (images, queries) settles after first paint
    const t1 = setTimeout(build, 600);
    const t2 = setTimeout(build, 2000);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", build);
      clearTimeout(t1);
      clearTimeout(t2);
      cancelAnimationFrame(raf.current);
      lastY.current = null;
    };
  }, [location, reduce]);

  if (reduce) return null;

  return (
    <div ref={overlayRef} className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true" data-testid="liquid-scroll-path">
      <svg width={size.w} height={size.h} className="absolute inset-0" style={{ mixBlendMode: "multiply" }}>
        <defs>
          <linearGradient id="liquid-trail" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
            <stop offset="0" stopColor="hsl(345 70% 50%)" stopOpacity="0.55" />
            <stop offset="1" stopColor="hsl(343 69% 30%)" stopOpacity="0.75" />
          </linearGradient>
        </defs>
        <path ref={baseRef} fill="none" stroke="hsl(343 40% 50% / .14)" strokeWidth={1.25} strokeDasharray="2 7" strokeLinecap="round" />
        <path ref={trailRef} fill="none" stroke="url(#liquid-trail)" strokeWidth={2.6} strokeLinecap="round" strokeDasharray="0 99999" />
      </svg>
      <div ref={rippleLayerRef} className="absolute inset-0" />
      <div ref={dropRef} className="absolute left-0 top-0 will-change-transform" style={{ opacity: 0, transformOrigin: "0 0" }}>
        <div className="-translate-x-1/2 -translate-y-[88%] drop-shadow-[0_6px_10px_hsl(343_69%_25%/0.35)]">
          <LiquidDrop className="h-7 w-auto md:h-9" />
        </div>
      </div>
    </div>
  );
}
