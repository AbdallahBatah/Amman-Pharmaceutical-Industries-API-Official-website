import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { LOGO_VIEWBOX, PATH_A, PATH_P, PATH_I, PATH_IPLAIN, PATH_DROP, PATH_WORD_EN, PATH_WORD_AR } from "@/components/brand/logoPaths";
import LiquidDrop from "@/components/liquid/LiquidDrop";

const SESSION_KEY = "api-logo-intro";
const spring = { type: "spring", stiffness: 110, damping: 14, mass: 0.9 } as const;

/** Whether the intro should play (once per browser session, never with reduced motion). */
export function shouldPlayIntro(reduce: boolean | null) {
  if (reduce || typeof window === "undefined") return false;
  try { return !sessionStorage.getItem(SESSION_KEY); } catch { return true; }
}

/**
 * Opening animation on the home page. The API logo assembles in the centre of the screen and a
 * clear drop falls into the "i". Then the logo flies up into its place in the header while the
 * drop detaches and falls to the bottom of the hero, where the page's liquid path begins.
 * Nothing stays on the page afterwards — the header logo is the only logo.
 * Click, scroll or press any key to skip.
 */
export default function LogoIntro({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(0); // 0 assemble · 1 drop falls · 2 landed · 3 name · 4 fly out
  const [gone, setGone] = useState(false);
  const wrap = useAnimationControls();
  const veil = useAnimationControls();
  const drip = useAnimationControls();
  const logoBox = useRef<HTMLDivElement>(null);
  const anchor = useRef<SVGRectElement>(null);
  const dripEl = useRef<HTMLDivElement>(null);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* ignore */ }
    document.documentElement.removeAttribute("data-intro");
    setGone(true);
    onDone();
  };

  useEffect(() => {
    if (reduce) { finish(); return; }
    document.documentElement.setAttribute("data-intro", "playing");
    const t = [
      setTimeout(() => setPhase(1), 850),
      setTimeout(() => setPhase(2), 1400),
      setTimeout(() => setPhase(3), 1650),
      setTimeout(() => flyOut(), 2500),
    ];
    const skip = () => finish();
    window.addEventListener("wheel", skip, { once: true, passive: true });
    window.addEventListener("touchmove", skip, { once: true, passive: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      t.forEach(clearTimeout);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
      window.removeEventListener("keydown", skip);
      document.documentElement.removeAttribute("data-intro");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flyOut = async () => {
    if (finished.current) return;
    setPhase(4);
    const box = logoBox.current?.getBoundingClientRect();
    const target = document.querySelector<SVGElement>("header [data-testid=img-logo]")?.getBoundingClientRect();
    const a = anchor.current?.getBoundingClientRect();
    const hero = document.querySelector<HTMLElement>("[data-testid=hero-section-home]")?.getBoundingClientRect();

    // the drop detaches and falls to the bottom-centre of the hero
    if (a && dripEl.current) {
      // the drop element's box is the drop itself; x/y below are its top-left corner
      const h = a.height, w = (h * 53) / 78;
      const startX = a.left + a.width / 2 - w / 2, startY = a.bottom - h;
      const endX = window.innerWidth / 2 - w / 2;
      const endY = (hero ? Math.min(hero.bottom, window.innerHeight) : window.innerHeight) - h - 2;
      dripEl.current.style.height = `${h}px`;
      dripEl.current.style.width = `${w}px`;
      drip.set({ x: startX, y: startY, opacity: 1, scale: 1 });
      drip.start({
        x: [startX, startX, endX],
        y: [startY, startY + 10, endY],
        scale: [1, 1, 36 / Math.max(1, a.height)],
        transition: { duration: 1.1, times: [0, 0.2, 1], ease: ["easeOut", "easeIn"] },
      }).then(() => drip.start({ opacity: 0, transition: { duration: 0.3 } }));
    }
    // the logo shrinks into the header
    if (box && target) {
      const s = target.width / box.width;
      const dx = target.left + target.width / 2 - (box.left + box.width / 2);
      const dy = target.top + target.height / 2 - (box.top + box.height / 2);
      wrap.start({ x: dx, y: dy, scale: s, transition: { duration: 0.95, ease: [0.65, 0, 0.25, 1] } });
    } else {
      wrap.start({ opacity: 0, transition: { duration: 0.5 } });
    }
    veil.start({ opacity: 0, transition: { duration: 0.8, delay: 0.25 } });
    setTimeout(finish, 1150);
  };

  if (gone || reduce) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60]" onClick={finish} aria-hidden="true" data-testid="logo-intro">
      <motion.div className="absolute inset-0 liquid-bg" animate={veil} initial={{ opacity: 1 }} />
      <div className="absolute inset-0 flex items-center justify-center px-6">
        <motion.div ref={logoBox} animate={wrap} className="w-[min(720px,88vw)]" style={{ originX: 0.5, originY: 0.5 }}>
          <svg viewBox={LOGO_VIEWBOX} className="w-full overflow-visible">
            <g fill="hsl(var(--brand))" fillRule="evenodd">
              <motion.path d={PATH_A} initial={{ x: -140, y: 60, rotate: -16, opacity: 0, filter: "blur(6px)" }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1, filter: "blur(0px)" }} transition={{ ...spring, opacity: { duration: 0.4 }, filter: { duration: 0.6 } }} />
              <motion.path d={PATH_P} initial={{ y: -170, rotate: 12, opacity: 0, filter: "blur(6px)" }} animate={{ y: 0, rotate: 0, opacity: 1, filter: "blur(0px)" }} transition={{ ...spring, delay: 0.12, opacity: { duration: 0.4, delay: 0.12 }, filter: { duration: 0.6, delay: 0.12 } }} />
              <motion.path d={phase >= 2 ? PATH_I : PATH_IPLAIN} initial={{ x: 160, y: 50, rotate: 18, opacity: 0, filter: "blur(6px)" }} animate={{ x: 0, y: 0, rotate: 0, opacity: 1, filter: "blur(0px)" }} transition={{ ...spring, delay: 0.24, opacity: { duration: 0.4, delay: 0.24 }, filter: { duration: 0.6, delay: 0.24 } }} />
              <rect ref={anchor} x="250.5" y="1" width="44" height="71" fill="transparent" />
              <motion.g initial={{ opacity: 0, x: -24 }} animate={phase >= 3 ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}>
                <path d={PATH_WORD_EN} />
                <path d={PATH_WORD_AR} />
              </motion.g>
            </g>
            {phase >= 1 && (
              <motion.path
                d={PATH_DROP}
                fill="hsl(var(--aqua-soft))"
                stroke="hsl(var(--brand))"
                strokeWidth="2"
                style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
                initial={{ y: -220, scaleY: 1.2, scaleX: 0.92 }}
                animate={phase === 1 ? { y: [-220, 0, 0], scaleY: [1.2, 0.84, 1], scaleX: [0.92, 1.12, 1] } : { opacity: 0 }}
                transition={phase === 1 ? { duration: 0.55, times: [0, 0.75, 1], ease: "easeIn" } : { duration: 0.35 }}
              />
            )}
            {phase >= 2 && (
              <motion.ellipse cx="272" cy="8" rx="34" ry="8" fill="none" stroke="hsl(var(--aqua))" strokeWidth="1.6"
                initial={{ scale: 0.3, opacity: 0.8 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.8 }}
                style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
            )}
          </svg>
        </motion.div>
      </div>
      {/* the detached drop */}
      <motion.div ref={dripEl} animate={drip} initial={{ opacity: 0 }} className="absolute left-0 top-0" style={{ originX: 0.5, originY: 1, height: 40 }}>
        <LiquidDrop className="h-full w-full" />
      </motion.div>
    </div>,
    document.body,
  );
}
