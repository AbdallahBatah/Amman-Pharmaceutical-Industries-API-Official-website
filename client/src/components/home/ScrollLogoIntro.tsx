import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
 * the whole logo shrinks up into its place in the header. Scrolling back up plays it in reverse.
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

  // hide the header logo while the intro logo owns the stage; remember the visit once it's been seen
  useMotionValueEvent(p, "change", (v) => {
    const html = document.documentElement;
    if (v < 0.985) html.setAttribute("data-intro", "playing");
    else html.removeAttribute("data-intro");
    if (v > 0.98) { try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* ignore */ } }
  });
  useEffect(() => {
    document.documentElement.setAttribute("data-intro", "playing");
    return () => document.documentElement.removeAttribute("data-intro");
  }, []);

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
  const hintOpacity = useTransform(p, [0, 0.06], [1, 0]);
  const tagOpacity = useTransform(p, [0.66, 0.74, 0.82, 0.88], [0, 1, 1, 0]);
  const tagY = useTransform(p, [0.66, 0.74], [16, 0]);
  const skipOpacity = useTransform(p, [0.9, 0.97], [1, 0]);
  const bar = useTransform(p, [0, 0.99], [0, 1]);

  const skip = () => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + el.offsetHeight - window.innerHeight + 2, behavior: "smooth" });
  };

  return (
    <section ref={track} className="relative -mb-[45svh] h-[280svh]" aria-label={ar ? "شعار شركة عمّان للصناعات الدوائية" : "Amman Pharmaceutical Industries"} data-testid="scroll-intro">
      <div className="sticky top-0 flex h-[100svh] items-center justify-center overflow-hidden px-6">
        {/* where the assembled logo sits (measured to work out the flight into the header) */}
        <div ref={place} className="pointer-events-none absolute w-[min(720px,86vw)]" style={{ aspectRatio: "962 / 192" }} aria-hidden="true" />

        <motion.div className="relative w-[min(720px,86vw)]" style={{ x: lx, y: ly, scale: ls, originX: 0.5, originY: 0.5 }}>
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

        {/* a line under the logo once it's complete */}
        <div className="pointer-events-none absolute inset-x-0 top-[calc(50%+min(100px,12vw))] flex justify-center px-6">
          <motion.p style={{ opacity: tagOpacity, y: tagY }} className="text-center font-display text-base text-wine/80 sm:text-lg">
            {ar ? "منذ ١٩٨٩ · قطرات عيون · بخاخات أنف · عناية بالشعر والرموش" : "Since 1989 · Eye drops · Nasal sprays · Hair & lash care"}
          </motion.p>
        </div>

        {/* scroll hint */}
        <motion.div style={{ opacity: hintOpacity }} className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <span>{ar ? "مرّر للأسفل" : "Scroll to begin"}</span>
          <span className="flex h-9 w-6 justify-center rounded-full border-2 border-wine/30 pt-1.5">
            <motion.span className="h-2 w-1 rounded-full bg-wine/60" animate={{ y: [0, 10, 0], opacity: [1, 0.2, 1] }} transition={{ duration: 1.6, repeat: Infinity }} />
          </span>
        </motion.div>

        {/* skip + progress */}
        <motion.button type="button" onClick={skip} style={{ opacity: skipOpacity }}
          className="absolute bottom-8 end-6 inline-flex items-center gap-1 rounded-full border border-border bg-white/80 px-4 py-2 text-sm text-foreground/70 backdrop-blur transition-colors hover:text-primary sm:end-10"
          data-testid="button-skip-intro">
          {ar ? "تخطَّ" : "Skip"} <ChevronDown className="h-4 w-4" />
        </motion.button>
        <motion.div style={{ scaleX: bar, opacity: skipOpacity, originX: ar ? 1 : 0 }} className="absolute bottom-0 left-0 h-[3px] w-full bg-primary/60" />
      </div>
    </section>
  );
}
