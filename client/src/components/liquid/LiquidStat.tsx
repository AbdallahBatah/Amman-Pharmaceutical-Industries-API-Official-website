import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { DROP_VIEWBOX } from "./LiquidDrop";

interface LiquidStatProps {
  value: number;
  suffix?: string;
  label: string;
  /** how full the drop gets (0–1) */
  level?: number;
  delay?: number;
}

/** The logo drop drawn as a vessel that fills up (light tint + drawn wave line) while the number counts up. */
export default function LiquidStat({ value, suffix = "+", label, level = 0.8, delay = 0 }: LiquidStatProps) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, value, { duration: 2, delay, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setCount(Math.round(v)) });
    return () => c.stop();
  }, [inView, value, delay, reduce]);

  // periodic wave (period 47 = drop width) drawn two periods wide for a seamless loop
  const wave = (y: number, amp: number) => {
    let d = `M202 ${y}`;
    for (let i = 0; i < 4; i++) {
      const x = 202 + i * 47;
      d += ` Q${x + 11.75} ${y - amp} ${x + 23.5} ${y} T${x + 47} ${y}`;
    }
    return `${d} V80 H202 Z`;
  };
  const top = 72 - level * 62; // y of the liquid surface when full

  return (
    <div ref={ref} className="flex flex-col items-center gap-3 p-4 text-center sm:flex-row sm:gap-5 sm:p-6 sm:text-start" data-testid={`stat-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <svg viewBox={DROP_VIEWBOX} className="h-16 w-auto shrink-0 overflow-visible sm:h-24" aria-hidden="true">
        <defs>
          <clipPath id={`cl-${id}`}><path d={PATH_DROP} /></clipPath>
        </defs>
        <path d={PATH_DROP} fill="#fff" />
        <g clipPath={`url(#cl-${id})`}>
          <motion.g initial={{ y: 74 - top + 6 }} animate={inView || reduce ? { y: 0 } : undefined} transition={{ duration: 2.1, delay, ease: [0.2, 0.7, 0.2, 1] }}>
            <path d={wave(top + 2, 2.4)} fill="hsl(var(--aqua) / .12)" className="animate-wave-slow" style={{ transformBox: "fill-box" }} />
            <path d={wave(top + 3, 2)} fill="hsl(var(--aqua) / .22)" stroke="hsl(var(--aqua))" strokeWidth="1.3" vectorEffect="non-scaling-stroke" className="animate-wave" style={{ transformBox: "fill-box" }} />
          </motion.g>
        </g>
        {/* drawn outline + highlight */}
        <path d={PATH_DROP} fill="none" stroke="hsl(var(--brand))" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d="M263 31 q-5 7 -5 14" fill="none" stroke="hsl(var(--brand))" strokeWidth="1.4" strokeLinecap="round" opacity=".5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="min-w-0">
        <div className="font-display text-3xl font-bold leading-none text-wine tabular-nums sm:text-5xl">
          {count}
          <span className="text-primary">{suffix}</span>
        </div>
        <p className="mt-2 text-sm font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
