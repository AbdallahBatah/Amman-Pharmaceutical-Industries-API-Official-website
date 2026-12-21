import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

export interface EyeHandle {
  /** pupil centre in viewport coordinates (where drops should land) */
  pupil: () => { x: number; y: number };
  /** play the landing reaction: ripple on the eye, pupil contracts, then a soft blink */
  land: () => void;
}

const VB_W = 400, VB_H = 240, CX = 200, CY = 122;
const EYE = "M18 122 C 92 26, 308 26, 382 122 C 308 212, 92 212, 18 122 Z";

/** point + normal on the upper lid bezier, for the lashes */
function lidPoint(t: number) {
  const p0 = [18, 122], p1 = [92, 26], p2 = [308, 26], p3 = [382, 122];
  const u = 1 - t;
  const x = u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0];
  const y = u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  const len = Math.hypot(dx, dy);
  return { x, y, nx: dy / len, ny: -dx / len };
}

export type EyeCondition = "dry" | "red" | "allergy" | null;

/**
 * A fine-line eye illustration whose iris follows the cursor.
 * `condition` draws a problem (dry & tired, red, allergic); `healed` fades it into a clear, glossy eye.
 */
const EyeIllustration = forwardRef<EyeHandle, { className?: string; condition?: EyeCondition; healed?: boolean }>(function EyeIllustration({ className = "", condition = null, healed = false }, ref) {
  const sick = !!condition && !healed;
  const reduce = useReducedMotion();
  const svgRef = useRef<SVGSVGElement>(null);
  const lx = useMotionValue(0), ly = useMotionValue(0);
  const x = useSpring(lx, { stiffness: 120, damping: 18 });
  const y = useSpring(ly, { stiffness: 120, damping: 18 });
  const pupilScale = useMotionValue(1);
  const lid = useMotionValue(1);
  const rippleKey = useRef(0);
  const rippleGroup = useRef<SVGGElement>(null);

  const fibers = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        const r1 = 27 + (i % 3) * 2, r2 = 50 + ((i * 7) % 9);
        return `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)} L${(Math.cos(a + 0.05) * r2).toFixed(1)} ${(Math.sin(a + 0.05) * r2).toFixed(1)}`;
      }).join(""),
    [],
  );
  const lashes = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const t = 0.18 + (i / 8) * 0.64;
        const p = lidPoint(t);
        const len = 12 + Math.sin(t * Math.PI) * 9;
        const tilt = (t - 0.5) * 0.9;
        return `M${p.x.toFixed(1)} ${p.y.toFixed(1)} l${((p.nx + tilt) * len).toFixed(1)} ${(p.ny * len).toFixed(1)}`;
      }).join(""),
    [],
  );

  const rest = useRef(1);
  const blink = () => {
    if (reduce) return;
    const r = rest.current;
    animate(lid, [r, 0.06, r], { duration: 0.32, times: [0, 0.45, 1], ease: "easeInOut" });
  };
  // a dry, tired eye rests half-closed; it opens fully once healed
  useEffect(() => {
    rest.current = sick && condition === "dry" ? 0.74 : 1;
    if (reduce) { lid.set(rest.current); return; }
    animate(lid, rest.current, { duration: 0.9, ease: "easeInOut" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sick, condition, reduce]);

  // follow the cursor; wander gently on touch devices
  useEffect(() => {
    if (reduce) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = svgRef.current?.getBoundingClientRect();
      if (!r) return;
      const px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
      const py = (e.clientY - (r.top + r.height * (CY / VB_H))) / (r.height / 2);
      lx.set(Math.max(-1, Math.min(1, px * 0.8)) * 78);
      ly.set(Math.max(-1, Math.min(1, py * 0.8)) * 26);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const wander = coarse
      ? setInterval(() => { lx.set((Math.random() * 2 - 1) * 60); ly.set((Math.random() * 2 - 1) * 18); }, 2400)
      : undefined;
    const blinker = setInterval(blink, 5200);
    return () => { window.removeEventListener("pointermove", onMove); clearInterval(wander); clearInterval(blinker); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  useImperativeHandle(ref, () => ({
    pupil: () => {
      const r = svgRef.current!.getBoundingClientRect();
      const s = r.width / VB_W;
      return { x: r.left + (CX + x.get()) * s, y: r.top + (CY + y.get()) * s };
    },
    land: () => {
      if (reduce) return;
      animate(pupilScale, [1, 0.62, 1], { duration: 1.4, times: [0, 0.18, 1], ease: "easeOut" });
      const g = rippleGroup.current;
      if (g) {
        const key = ++rippleKey.current;
        for (let i = 0; i < 3; i++) {
          const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          c.setAttribute("cx", "0"); c.setAttribute("cy", "0"); c.setAttribute("r", "8");
          c.setAttribute("fill", "none"); c.setAttribute("stroke", "hsl(190 58% 46%)"); c.setAttribute("stroke-width", "1.4");
          c.style.transformBox = "fill-box"; c.style.transformOrigin = "center";
          c.animate([{ transform: "scale(1)", opacity: 0.8 }, { transform: "scale(9)", opacity: 0 }], { duration: 1300, delay: i * 180, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
          g.appendChild(c);
          setTimeout(() => { if (rippleKey.current >= key) c.remove(); }, 1800);
        }
      }
      setTimeout(blink, 900);
    },
  }), [reduce]);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${VB_W} ${VB_H}`} className={className} role="img" aria-label="Eye illustration" data-testid="eye-illustration">
      <defs>
        <clipPath id="eye-clip"><path d={EYE} /></clipPath>
      </defs>
      <motion.g style={{ scaleY: lid, transformOrigin: `${CX}px ${CY}px` }}>
        {/* sclera + iris, clipped to the eye opening */}
        <g clipPath="url(#eye-clip)">
          <path d={EYE} fill={sick ? (condition === "dry" ? "#f3eee6" : "#fdeff1") : "#fff"} style={{ transition: "fill 1.2s ease" }} />
          {/* redness: vessels from both corners */}
          <g fill="none" stroke="hsl(355 68% 56%)" strokeWidth="1.1" strokeLinecap="round" style={{ opacity: sick && (condition === "red" || condition === "allergy") ? 0.9 : 0, transition: "opacity 1.3s ease" }}>
            <path d="M34 120 C 54 114 70 118 92 110 M60 115 C 66 106 74 104 84 100 M38 128 C 58 134 76 128 98 136 M70 131 C 76 138 84 140 92 146 M48 112 C 60 104 72 104 82 94" />
            <path d="M366 120 C 346 114 330 118 308 110 M340 115 C 334 106 326 104 316 100 M362 128 C 342 134 324 128 302 136 M330 131 C 324 138 316 140 308 146 M352 112 C 340 104 328 104 318 94" />
          </g>
          {/* dryness: fine dry lines */}
          <g fill="none" stroke="hsl(30 14% 62%)" strokeWidth="1" strokeLinecap="round" style={{ opacity: sick && condition === "dry" ? 0.9 : 0, transition: "opacity 1.2s ease" }}>
            <path d="M74 108 l7 4 l-4 5 l7 4 M300 110 l-7 4 l4 5 l-7 4 M96 146 l6 -3 l3 5 l6 -2 M296 146 l-6 -3 l-3 5 l-6 -2" />
          </g>
          <motion.g style={{ x, y }}>
            <g transform={`translate(${CX} ${CY})`}>
              <circle r="62" fill="hsl(var(--aqua-soft))" />
              <path d={fibers} stroke="hsl(var(--aqua))" strokeWidth="1" strokeLinecap="round" style={{ opacity: sick && condition === "dry" ? 0.22 : 0.55, transition: "opacity 1.2s ease" }} />
              <circle r="62" fill="none" stroke="hsl(var(--brand))" strokeWidth="1.6" />
              <circle r="44" fill="none" stroke="hsl(var(--aqua))" strokeWidth=".8" strokeDasharray="2 4" opacity=".7" />
              <motion.circle r="23" fill="hsl(343 30% 18%)" style={{ scale: pupilScale }} />
              <circle cx="-15" cy="-16" r="7" fill="#fff" />
              <circle cx="12" cy="10" r="2.6" fill="#fff" opacity=".9" />
              <g ref={rippleGroup} />
              {/* healthy tear film: a glossy arc across the iris */}
              <path d="M-40 -34 C -20 -50 20 -50 40 -34" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" style={{ opacity: healed && condition ? 0.95 : 0, transition: "opacity 1s ease .3s" }} />
            </g>
          </motion.g>
          {/* soft lid shadow */}
          <path d="M18 122 C 92 26, 308 26, 382 122 C 300 70, 100 70, 18 122 Z" fill="hsl(var(--brand))" opacity=".05" />
        </g>
        {/* drawn outline */}
        <path d={EYE} fill="none" stroke="hsl(var(--brand))" strokeWidth="2" strokeLinejoin="round" />
        <path d={lashes} stroke="hsl(var(--brand))" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </motion.g>
      {/* allergy: puffy lower lid and itch marks */}
      <g fill="none" strokeLinecap="round" style={{ opacity: sick && condition === "allergy" ? 1 : 0, transition: "opacity 1.2s ease" }}>
        <path d="M60 178 C 140 226, 260 226, 340 178" stroke="hsl(355 60% 70%)" strokeWidth="2" />
        <path d="M6 70 l7 -7 l7 7 l7 -7 M374 70 l7 -7 l7 7 l7 -7 M14 176 l6 -6 l6 6 l6 -6 M366 176 l6 -6 l6 6 l6 -6" stroke="hsl(355 68% 56%)" strokeWidth="1.6" />
      </g>
      {/* sparkles once healed */}
      <g fill="none" stroke="hsl(var(--aqua))" strokeWidth="1.6" strokeLinecap="round" style={{ opacity: healed && condition ? 1 : 0, transition: "opacity .8s ease .5s" }}>
        <path d="M352 40 v14 M345 47 h14 M48 46 v10 M43 51 h10 M372 150 v8 M368 154 h8" />
      </g>
      <path d="M70 84 C 140 12, 262 12, 332 84" fill="none" stroke="hsl(var(--brand))" strokeWidth="1.2" strokeLinecap="round" opacity=".35" />
      <path d="M120 200 C 170 222, 232 222, 282 200" fill="none" stroke="hsl(var(--brand))" strokeWidth="1" strokeLinecap="round" opacity=".25" />
    </svg>
  );
});

export default EyeIllustration;
