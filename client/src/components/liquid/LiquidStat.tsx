import { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { DROP_SHINE, DROP_VIEWBOX, DropDots } from "./LiquidDrop";

interface LiquidStatProps {
  value: number;
  suffix?: string;
  label: string;
  /** one short sentence shown on hover / tap */
  note?: string;
  /** how full the drop gets (0–1) */
  level?: number;
  delay?: number;
}

/**
 * The logo drop drawn as a vessel that fills with red dots from the bottom while the number counts up.
 * Hover (or tap on touch screens): the card fills with brand red, the drop refills, the number counts
 * again and a short explanation appears.
 */
export default function LiquidStat({ value, suffix = "+", label, note, level = 0.8, delay = 0 }: LiquidStatProps) {
  const id = useId().replace(/:/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? value : 0);
  const [hot, setHot] = useState(false);
  const [run, setRun] = useState(0); // increments to replay the fill

  // count up on first view and on every replay
  useEffect(() => {
    if (!inView || reduce) return;
    setCount(0);
    const c = animate(0, value, { duration: run ? 1.3 : 2, delay: run ? 0 : delay, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setCount(Math.round(v)) });
    return () => c.stop();
  }, [inView, value, delay, reduce, run]);

  const canHover = () => window.matchMedia("(hover: hover)").matches;
  const surface = 72 - level * 66; // y of the dots' top edge when full
  const on = (v: boolean) => {
    setHot(v);
    if (v) setRun((r) => r + 1);
  };

  return (
    <div
      ref={ref}
      tabIndex={0}
      onMouseEnter={() => canHover() && on(true)}
      onMouseLeave={() => canHover() && on(false)}
      onFocus={() => canHover() && on(true)}
      onBlur={() => on(false)}
      onClick={() => { if (!canHover()) on(!hot); }}
      data-hot={hot}
      className="liquid-hover group flex h-full cursor-default flex-col items-center gap-3 rounded-[1.5rem] p-4 text-center outline-none sm:flex-row sm:items-start sm:gap-5 sm:p-6 sm:text-start"
      data-testid={`stat-${label.toLowerCase().replace(/\s/g, "-")}`}
    >
      <svg viewBox={DROP_VIEWBOX} className="h-16 w-auto shrink-0 overflow-visible sm:h-24" aria-hidden="true">
        <defs>
          <clipPath id={`lv-${id}`}>
            <motion.rect
              key={run}
              x="240" width="70" height="90"
              initial={{ y: 78 }}
              animate={inView || reduce ? { y: surface } : undefined}
              transition={{ duration: run ? 1.3 : 2.1, delay: run ? 0 : delay, ease: [0.2, 0.7, 0.2, 1] }}
            />
          </clipPath>
        </defs>
        <path d={PATH_DROP} fill="#fff" />
        <g clipPath={`url(#lv-${id})`}>
          <DropDots shine={false} />
        </g>
        <path d={PATH_DROP} fill="none" stroke={hot ? "#fff" : "hsl(var(--brand))"} strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" style={{ transition: "stroke .5s" }} />
        <path d={DROP_SHINE} fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
      <div className="min-w-0">
        <div className={`font-display text-3xl font-bold leading-none tabular-nums transition-colors duration-500 sm:text-5xl ${hot ? "text-white" : "text-wine"}`}>
          {count}
          <span className={hot ? "text-white/80" : "text-primary"}>{suffix}</span>
        </div>
        <p className={`mt-2 text-sm font-medium transition-colors duration-500 ${hot ? "text-white" : "text-muted-foreground"}`}>{label}</p>
        {note && (
          <p className={`mt-1.5 text-xs leading-relaxed transition-all duration-500 ${hot ? "translate-y-0 text-white/85 opacity-100" : "-translate-y-1 opacity-0"}`} aria-hidden={!hot}>
            {note}
          </p>
        )}
      </div>
    </div>
  );
}
