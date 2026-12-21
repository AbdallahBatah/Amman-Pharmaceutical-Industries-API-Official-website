import { useMemo, useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

/**
 * Scattered drops float in and merge into one liquid body (via the #goo filter).
 * The merged body carries a label — e.g. the number of news articles.
 */
export default function GatheringDrops({ count = 10, label, sublabel, className = "" }: { count?: number; label: string; sublabel?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const reduce = useReducedMotion();
  const n = Math.max(6, Math.min(14, count));
  const drops = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + (i % 2 ? 0.4 : -0.2);
        const r = 120 + ((i * 37) % 70);
        return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.75, s: 18 + ((i * 13) % 22), d: i * 0.07 };
      }),
    [n],
  );

  return (
    <div ref={ref} className={`relative aspect-square w-full max-w-[340px] ${className}`} data-testid="gathering-drops">
      <div className="absolute inset-0" style={{ filter: "url(#goo)" }} aria-hidden="true">
        {/* core that grows as drops arrive */}
        <motion.span
          className="absolute left-1/2 top-1/2 rounded-full"
          style={{ width: "46%", aspectRatio: "1", x: "-50%", y: "-50%", background: "hsl(350 72% 92%)" }}
          initial={reduce ? false : { scale: 0.25 }}
          animate={inView ? { scale: [0.25, 1.05, 0.97, 1] } : undefined}
          transition={{ duration: 2.2, ease: "easeOut", times: [0, 0.75, 0.88, 1] }}
        />
        {drops.map((d, i) => (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/2 rounded-full bg-[hsl(350_72%_92%)]"
            style={{ width: d.s, height: d.s, marginLeft: -d.s / 2, marginTop: -d.s / 2 }}
            initial={reduce ? { opacity: 0 } : { x: d.x, y: d.y, opacity: 0 }}
            animate={inView && !reduce ? { x: [d.x, d.x * 0.9, 0], y: [d.y, d.y * 0.9, 0], opacity: [0, 1, 1] } : undefined}
            transition={{ duration: 1.6, delay: d.d, ease: [0.5, 0, 0.75, 0], times: [0, 0.2, 1] }}
          />
        ))}
        {/* a drip that keeps falling toward the cards below */}
        {!reduce && (
          <motion.span
            className="absolute left-1/2 top-[68%] h-4 w-4 -ml-2 rounded-full bg-[hsl(350_72%_92%)]"
            animate={inView ? { y: [0, 0, 150], scaleY: [1, 1.4, 1.2], opacity: [1, 1, 0] } : undefined}
            transition={{ duration: 2.4, delay: 2.4, repeat: Infinity, repeatDelay: 1.2, ease: "easeIn", times: [0, 0.35, 1] }}
          />
        )}
      </div>
      <motion.div
        className="absolute inset-0 flex flex-col items-center justify-center text-center text-wine"
        initial={reduce ? false : { opacity: 0, scale: 0.8 }}
        animate={inView ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 1.5, duration: 0.6 }}
      >
        <span className="font-display text-5xl font-bold leading-none">{label}</span>
        {sublabel && <span className="mt-1 text-sm text-muted-foreground">{sublabel}</span>}
      </motion.div>
      {/* drawn outline ring around the merged body */}
      <motion.span
        className="pointer-events-none absolute left-1/2 top-1/2 w-[50%] rounded-full border-[1.5px] border-primary"
        style={{ aspectRatio: "1", x: "-50%", y: "-50%" }}
        initial={reduce ? false : { opacity: 0, scale: 0.6 }}
        animate={inView ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 1.6, duration: 0.6 }}
      />
    </div>
  );
}
