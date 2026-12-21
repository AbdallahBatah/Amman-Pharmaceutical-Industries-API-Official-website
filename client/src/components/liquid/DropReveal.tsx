import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import LiquidDrop from "./LiquidDrop";

/**
 * A drop falls onto the slot, splashes, and the content spreads out from the impact point
 * like liquid turning into a card.
 */
export default function DropReveal({ children, index = 0, className = "" }: { children: React.ReactNode; index?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduce = useReducedMotion();
  const delay = (index % 3) * 0.14 + Math.floor(index / 3) * 0.06;
  const fall = 0.5;

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* falling drop */}
      <motion.div
        className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2"
        initial={{ y: -180, opacity: 0, scaleY: 1.3 }}
        animate={inView ? { y: [-180, -18, -10], opacity: [0, 1, 0], scaleY: [1.3, 1.25, 0.6], scaleX: [1, 0.9, 1.5] } : undefined}
        transition={{ duration: fall + 0.15, delay, times: [0, 0.78, 1], ease: "easeIn" }}
      >
        <LiquidDrop className="h-8 w-auto" />
      </motion.div>
      {/* splash ring */}
      <motion.span
        className="pointer-events-none absolute left-1/2 top-0 z-10 h-6 w-24 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[1.5px] border-aqua/60"
        initial={{ scale: 0.2, opacity: 0 }}
        animate={inView ? { scale: [0.2, 1.6], opacity: [0.7, 0] } : undefined}
        transition={{ duration: 0.9, delay: delay + fall, ease: "easeOut" }}
      />
      {/* content spreads from the impact point */}
      <motion.div
        className="h-full"
        initial={{ clipPath: "circle(0% at 50% 0%)", opacity: 0.4 }}
        animate={inView ? { clipPath: "circle(150% at 50% 0%)", opacity: 1, transitionEnd: { clipPath: "none" } } : undefined}
        transition={{ duration: 0.95, delay: delay + fall - 0.05, ease: [0.25, 0.8, 0.25, 1] }}
      >
        {children}
      </motion.div>
    </div>
  );
}
