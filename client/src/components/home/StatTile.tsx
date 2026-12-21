import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/**
 * Classic stat tile: white card with a wine top rule. The number counts up the first time the tile
 * scrolls into view; on hover the card lifts and a short note slides in under the label.
 */
export default function StatTile({ value, suffix = "+", label, note, index = 0 }: { value: number; suffix?: string; label: string; note?: string; index?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? value : 0);

  useEffect(() => {
    if (!inView || reduce) { if (reduce) setN(value); return; }
    const c = animate(0, value, { duration: 1.6, delay: index * 0.12, ease: [0.2, 0.7, 0.2, 1], onUpdate: (v) => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView, reduce, value, index]);

  return (
    <div
      ref={ref}
      tabIndex={0}
      className="card-rise group flex h-full flex-col rounded-md border border-border border-t-4 !border-t-primary bg-white p-6 outline-none sm:p-7"
      data-testid={`stat-${label}`}
    >
      <p className="font-display text-4xl font-extrabold leading-none text-ink tabular-nums sm:text-5xl" aria-label={`${value}${suffix}`}>
        {n}
        <span className="text-primary">{suffix}</span>
      </p>
      <p className="mt-3 font-display text-sm font-bold uppercase tracking-[0.12em] text-slate rtl:tracking-normal rtl:text-base">{label}</p>
      {note && (
        <p className="mt-0 max-h-0 overflow-hidden text-sm leading-relaxed text-slate opacity-0 transition-all duration-500 group-hover:mt-3 group-hover:max-h-24 group-hover:opacity-100 group-focus-visible:mt-3 group-focus-visible:max-h-24 group-focus-visible:opacity-100">
          {note}
        </p>
      )}
    </div>
  );
}
