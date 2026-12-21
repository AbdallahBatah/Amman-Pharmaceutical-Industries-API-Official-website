import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "wouter";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PATH_DROP } from "@/components/brand/logoPaths";
import { useI18n } from "@/lib/i18n";
import LiquidDrop, { DROP_SHINE, DROP_VIEWBOX, DropDots } from "./LiquidDrop";

/**
 * Scroll indicator: the logo drop, fixed at the edge of the screen, fills with red dots as the
 * visitor scrolls down the page. At the end of the page it drips once. Clicking it scrolls back to top.
 * (Replaces the earlier line-based scroll path.)
 */
export default function ScrollDrop() {
  const { lang } = useI18n();
  const [location] = useLocation();
  const reduce = useReducedMotion();
  const id = useId().replace(/:/g, "");
  const fillRef = useRef<SVGRectElement>(null);
  const fullRef = useRef(false);
  const [drips, setDrips] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 4 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      // the fill rect slides up from below the drop (y 76) to its tip (y 2)
      if (fillRef.current) fillRef.current.style.transform = `translateY(${(1 - p) * 74}px)`;
      setProgress(p);
      const full = p > 0.985;
      if (full && !fullRef.current && !reduce) setDrips((d) => d + 1);
      fullRef.current = full;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const t = setTimeout(update, 800);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [location, reduce]);

  const ar = lang === "ar";
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
      className="scroll-drop group fixed end-2 top-1/2 z-40 -translate-y-1/2 rounded-full p-1.5 outline-none transition-transform duration-300 hover:scale-110 focus-visible:ring-2 focus-visible:ring-primary/40 sm:end-4"
      aria-label={ar ? `تقدّم القراءة ${Math.round(progress * 100)}٪ — العودة لأعلى الصفحة` : `Reading progress ${Math.round(progress * 100)}% — back to top`}
      title={ar ? "العودة لأعلى الصفحة" : "Back to top"}
      data-testid="scroll-drop"
    >
      <svg viewBox={DROP_VIEWBOX} className="h-10 w-auto overflow-visible drop-shadow-[0_4px_8px_hsl(343_40%_25%/0.12)] sm:h-14" aria-hidden="true">
        <defs>
          <clipPath id={`sd-${id}`}>
            <rect ref={fillRef} x="240" y="2" width="70" height="90" style={{ transform: "translateY(74px)", transition: reduce ? "none" : "transform .35s cubic-bezier(.2,.7,.2,1)" }} />
          </clipPath>
        </defs>
        <path d={PATH_DROP} fill="#fff" />
        <g clipPath={`url(#sd-${id})`}>
          <DropDots shine={false} />
        </g>
        <path d={PATH_DROP} fill="none" stroke="hsl(var(--brand))" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path d={DROP_SHINE} fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
      {/* a single drip at the end of the page */}
      <AnimatePresence>
        {drips > 0 && (
          <motion.span
            key={drips}
            className="pointer-events-none absolute left-1/2 top-full block"
            initial={{ opacity: 0, y: -10, x: "-50%", scale: 0.4 }}
            animate={{ opacity: [0, 1, 1, 0], y: [-10, -4, 46, 70], scale: [0.4, 0.8, 0.8, 0.6] }}
            transition={{ duration: 1.4, times: [0, 0.25, 0.8, 1], ease: "easeIn" }}
          >
            <LiquidDrop className="h-4 w-auto" />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
