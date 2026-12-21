import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { LOGO_VIEWBOX, PATH_A, PATH_P, PATH_I, PATH_IPLAIN, PATH_WORD_EN, PATH_WORD_AR } from "@/components/brand/logoPaths";
import { DropDots } from "@/components/liquid/LiquidDrop";
import { useI18n } from "@/lib/i18n";

const SESSION_KEY = "api-scroll-intro";

/** Whether to show the scroll intro: once per browser session, never with reduced motion. */
export function shouldShowScrollIntro(reduce: boolean | null) {
  if (reduce || typeof window === "undefined") return false;
  try { return !sessionStorage.getItem(SESSION_KEY); } catch { return true; }
}

/** a scroll-linked transform for one letter: scattered → assembled between `from` and `to` progress */
function useLetter(p: MotionValue<number>, from: number, to: number, x0: number, y0: number, r0: number) {
  const k = useTransform(p, [from, to], [0, 1], { clamp: true });
  const ease = useTransform(k, (v) => 1 - Math.pow(1 - v, 3));
  return {
    x: useTransform(ease, (v) => x0 * (1 - v)),
    y: useTransform(ease, (v) => y0 * (1 - v)),
    rotate: useTransform(ease, (v) => r0 * (1 - v)),
    opacity: useTransform(k, [0, 0.35, 1], [0.12, 0.7, 1]),
    filter: useTransform(k, (v) => `blur(${(1 - v) * 5}px)`),
  };
}

/**
 * Scroll-driven opening for the home page (first visit of a session). A tall section with a sticky,
 * full-screen stage: as the visitor scrolls, the separate letters A · P · I drift in from where they are
 * scattered and lock together, the dotted drop falls into the "i", the company name slides in, and finally
 * the whole logo shrinks up into the header logo (which stays visible throughout) and melts into it. Scrolling back up plays it in reverse.
 * Then the hero and the rest of the site carry on underneath. Skip button jumps straight to the hero.
 */
export default function ScrollLogoIntro() {
  const reduce = useReducedMotion();
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [show, setShow] = useState(false);
  useLayoutEffect(() => { setShow(shouldShowScrollIntro(reduce)); }, [reduce]);
  if (!show) return null;
  return <Stage ar={ar} />;
}

function Stage({ ar }: { ar: boolean }) {
  const track = useRef<HTMLElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: track, offset: ["start start", "end end"] });
  const [dock, setDock] = useState({ dx: 0, dy: -300, s: 0.25 });

  // where the assembled logo has to travel to: the header logo
  useEffect(() => {
    const measure = () => {
      const box = place.current?.getBoundingClientRect();
      const target = document.querySelector<SVGElement>("header [data-testid=img-logo]")?.getBoundingClientRect();
      if (!box || !target || !box.width) return;
      setDock({
        s: target.width / box.width,
        dx: target.left + target.width / 2 - (box.left + box.width / 2),
        dy: target.top + target.height / 2 - (box.top + box.height / 2),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    const t = setTimeout(measure, 400);
    return () => { window.removeEventListener("resize", measure); clearTimeout(t); };
  }, [ar]);

  // remember the visit once the intro has been seen to the end
  useMotionValueEvent(p, "change", (v) => {
    if (v > 0.98) { try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* ignore */ } }
  });

  // ── timeline (0 → 1 over the section's scroll) ──
  const A = useLetter(p, 0.02, 0.36, -300, 170, -38);
  const P = useLetter(p, 0.06, 0.4, 40, -280, 26);
  const I = useLetter(p, 0.1, 0.44, 300, 190, 42);
  const dropY = useTransform(p, [0.44, 0.56], [-460, 0], { clamp: true });
  const dropOpacity = useTransform(p, [0.42, 0.46, 0.58, 0.62], [0, 1, 1, 0]);
  const iWithDrop = useTransform(p, [0.56, 0.6], [0, 1]);
  const iPlain = useTransform(iWithDrop, (v) => 1 - v);
  const splash = useTransform(p, [0.56, 0.66], [0, 1], { clamp: true });
  const splashScale = useTransform(splash, [0, 1], [0.3, 2]);
  const splashOpacity = useTransform(splash, [0, 0.1, 1], [0, 0.8, 0]);
  const wordX = useTransform(p, [0.6, 0.74], [ar ? 40 : -40, 0], { clamp: true });
  const wordOpacity = useTransform(p, [0.6, 0.74], [0, 1]);
  const fly = useTransform(p, [0.82, 0.99], [0, 1], { clamp: true });
  const flyE = useTransform(fly, (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2));
  const lx = useTransform(flyE, (v) => dock.dx * v);
  const ly = useTransform(flyE, (v) => dock.dy * v);
  const ls = useTransform(flyE, (v) => 1 + (dock.s - 1) * v);
  // the header logo stays put the whole time: the big logo melts into it as it arrives
  const logoOpacity = useTransform(p, [0.93, 0.99], [1, 0]);
  const layerVis = useTransform(p, (v) => (v >= 0.995 ? "hidden" : "visible"));
  const hintOpacity = useTransform(p, [0, 0.14], [1, 0]);
  const hintY = useTransform(p, [0, 0.14], [0, 30]);
  const tagOpacity = useTransform(p, [0.66, 0.74, 0.82, 0.88], [0, 1, 1, 0]);
  const tagY = useTransform(p, [0.66, 0.74], [16, 0]);
  const skipOpacity = useTransform(p, [0.9, 0.97], [1, 0]);
  const bar = useTransform(p, [0, 0.99], [0, 1]);

  // the arrow plays the intro for you: a slow scroll to the point where the logo is complete
  const playThrough = () => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const to = top + (el.offsetHeight - window.innerHeight) * 0.78;
    const from = window.scrollY, t0 = performance.now(), dur = 2600;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const skip = () => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + el.offsetHeight - window.innerHeight + 2, behavior: "smooth" });
  };

  return (
    <section ref={track} className="relative -mb-[45svh] h-[280svh]" aria-label={ar ? "شعار شركة عمّان للصناعات الدوائية" : "Amman Pharmaceutical Industries"} data-testid="scroll-intro">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden px-6">
        {/* the logo layer sits above the header so it can fly right into the header logo */}
        {createPortal(
          <motion.div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center px-6" style={{ visibility: layerVis }} aria-hidden="true">
            {/* where the assembled logo sits (measured to work out the flight into the header) */}
        <div ref={place} className="pointer-events-none absolute w-[min(720px,86vw)]" style={{ aspectRatio: "962 / 192" }} aria-hidden="true" />

        <motion.div className="relative w-[min(720px,86vw)]" style={{ x: lx, y: ly, scale: ls, opacity: logoOpacity, originX: 0.5, originY: 0.5 }}>
          <motion.div animate={{ y: [-5, 5, -5] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
          <svg viewBox={LOGO_VIEWBOX} className="w-full overflow-visible" role="img" aria-hidden="true">
            <g fill="hsl(var(--brand))" fillRule="evenodd">
              <motion.path d={PATH_A} style={{ ...A, transformBox: "fill-box", transformOrigin: "50% 50%" }} />
              <motion.path d={PATH_P} style={{ ...P, transformBox: "fill-box", transformOrigin: "50% 50%" }} />
              <motion.g style={{ ...I, transformBox: "fill-box", transformOrigin: "50% 50%" }}>
                <motion.path d={PATH_IPLAIN} style={{ opacity: iPlain }} />
                <motion.path d={PATH_I} style={{ opacity: iWithDrop }} />
              </motion.g>
              <motion.g style={{ x: wordX, opacity: wordOpacity }}>
                <path d={PATH_WORD_EN} />
                <path d={PATH_WORD_AR} />
              </motion.g>
            </g>
            {/* the dotted drop falling into the i */}
            <motion.g style={{ y: dropY, opacity: dropOpacity }}>
              <DropDots />
            </motion.g>
            <motion.ellipse cx="272" cy="8" rx="34" ry="8" fill="none" stroke="hsl(var(--liquid))" strokeWidth="1.6"
              style={{ scale: splashScale, opacity: splashOpacity, transformBox: "fill-box", transformOrigin: "50% 50%" }} />
          </svg>
          </motion.div>
        </motion.div>

          </motion.div>,
          document.body,
        )}

        {/* a line under the logo once it's complete */}
        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+min(100px,12vw))] flex justify-center px-6">
          <motion.p style={{ opacity: tagOpacity, y: tagY }} className="text-center font-display text-base text-wine/80 sm:text-lg">
            {ar ? "منذ ١٩٨٩ · قطرات عيون · بخاخات أنف · عناية بالشعر والرموش" : "Since 1989 · Eye drops · Nasal sprays · Hair & lash care"}
          </motion.p>
        </div>

        {/* scroll hint: makes it obvious the page is alive and waiting for a scroll */}
        <motion.div style={{ opacity: hintOpacity, y: hintY }} className="absolute inset-x-0 bottom-[max(4.5rem,12svh)] flex flex-col items-center gap-3 px-6 text-center">
          <p className="font-display text-base font-medium text-wine sm:text-lg">
            {ar ? "مرّر للأسفل لتكتمل الصورة" : "Scroll down to bring it together"}
          </p>
          <button type="button" onClick={playThrough}
            className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg shadow-primary/30 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            aria-label={ar ? "مرّر للأسفل" : "Scroll down"} data-testid="button-intro-scroll">
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/30" />
            <motion.span className="relative flex flex-col items-center" animate={{ y: [-3, 5, -3] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}>
              <ChevronDown className="h-6 w-6" strokeWidth={2.5} />
              <ChevronDown className="-mt-3.5 h-6 w-6 opacity-50" strokeWidth={2.5} />
            </motion.span>
          </button>
          <span className="text-xs text-muted-foreground">{ar ? "أو اضغط على السهم" : "or tap the arrow"}</span>
        </motion.div>

        {/* skip + progress */}
        <motion.button type="button" onClick={skip} style={{ opacity: skipOpacity }}
          className="absolute bottom-8 start-6 inline-flex items-center gap-1 rounded-full border border-border bg-white/80 px-4 py-2 text-sm text-foreground/70 backdrop-blur transition-colors hover:text-primary sm:start-10"
          data-testid="button-skip-intro">
          {ar ? "تخطَّ" : "Skip"} <ChevronDown className="h-4 w-4" />
        </motion.button>
        <motion.div style={{ scaleX: bar, opacity: skipOpacity, originX: ar ? 1 : 0 }} className="absolute bottom-0 left-0 h-[3px] w-full bg-primary/60" />
      </div>
    </section>
  );
}
