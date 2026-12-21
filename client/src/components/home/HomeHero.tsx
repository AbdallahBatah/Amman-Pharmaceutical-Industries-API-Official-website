import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, MousePointer2, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import LiquidDrop from "@/components/liquid/LiquidDrop";
import DotField, { type DotFieldHandle } from "@/components/liquid/DotField";
import EyeIllustration, { type EyeHandle } from "./EyeIllustration";
import LogoIntro, { shouldPlayIntro } from "./LogoIntro";

/** Eye-drop packshots shown above the eye (cut out from the product photos in attached_assets). */
const PRODUCTS = [
  { key: "iviva", name: "i ViVA", ar: "آي ڤيڤا", pos: { left: "1%", top: "10%" }, bob: "0s" },
  { key: "isotears", name: "ISOTEARS", ar: "آيزوتيرز", pos: { left: "27%", top: "1%" }, bob: "-1.5s" },
  { key: "dott-clear", name: "DOTT Clear Eyes", ar: "دوت كلير آيز", pos: { left: "53%", top: "1%" }, bob: "-3s" },
  { key: "hydreye", name: "hydrEYE", ar: "هايدر آي", pos: { left: "79%", top: "10%" }, bob: "-4.5s" },
];

type Drop = { id: number; x0: number; y0: number; x1: number; y1: number; tx: number; ty: number };

/**
 * Home hero (eye-care theme, flat drawn style).
 * - On the first visit of a session, LogoIntro assembles the API logo full-screen, then flies it
 *   into the header and drops the logo drop to the bottom of the hero (start of the liquid path).
 *   No logo stays on the page: the header logo is the only one.
 * - Interactive stage: hover (or tap) a real eye-drop product and a drawn drop falls into the eye;
 *   the eye follows the cursor, its pupil reacts, and the dot field behind ripples like a tear film.
 */
export default function HomeHero({ backgroundImage }: { backgroundImage?: string | null }) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const reduce = useReducedMotion();
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;
  const [intro, setIntro] = useState<"pending" | "playing" | "done">("pending");
  const phase = intro === "done" ? 3 : 0;
  const [drops, setDrops] = useState<Drop[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const [coarse, setCoarse] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const productRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const eyeRef = useRef<EyeHandle>(null);
  const dotsRef = useRef<DotFieldHandle>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const lastUser = useRef(0);
  const lastDrop = useRef<number[]>([]);
  const nextId = useRef(1);

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    setIntro(shouldPlayIntro(reduce) ? "playing" : "done");
  }, [reduce]);

  const release = useCallback((i: number, byUser: boolean) => {
    if (reduce) return;
    const now = performance.now();
    if (now - (lastDrop.current[i] || 0) < 900) return;
    lastDrop.current[i] = now;
    if (byUser) lastUser.current = now;
    const stage = stageRef.current, btn = productRefs.current[i], eye = eyeRef.current;
    if (!stage || !btn || !eye) return;
    const s = stage.getBoundingClientRect(), b = btn.getBoundingClientRect(), p = eye.pupil();
    setActive(i);
    setDrops((d) => [...d.slice(-3), {
      id: nextId.current++,
      x0: b.left + b.width / 2 - s.left, y0: b.bottom - s.top - b.height * 0.08,
      x1: p.x - s.left, y1: p.y - s.top, tx: p.x, ty: p.y,
    }]);
  }, [reduce]);

  const landed = (d: Drop) => {
    setDrops((all) => all.filter((x) => x.id !== d.id));
    eyeRef.current?.land();
    dotsRef.current?.ripple(d.tx, d.ty, 1);
    setActive(null);
  };

  // gentle autoplay while nobody is interacting and the hero is on screen
  useEffect(() => {
    if (reduce || phase < 3) return;
    let i = 0, visible = true;
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; });
    if (sectionRef.current) io.observe(sectionRef.current);
    const first = setTimeout(() => release(1, false), 600);
    const id = setInterval(() => {
      if (!visible || document.hidden || performance.now() - lastUser.current < 6000) return;
      i = (i + 1) % PRODUCTS.length;
      release(i, false);
    }, 4200);
    return () => { clearTimeout(first); clearInterval(id); io.disconnect(); };
  }, [phase, reduce, release]);

  // ripple the dot field wherever the visitor clicks in the hero
  const onHeroClick = (e: React.MouseEvent) => dotsRef.current?.ripple(e.clientX, e.clientY, 0.8);

  // fade the scroll hint once the visitor scrolls
  useEffect(() => {
    const f = () => { if (hintRef.current) hintRef.current.style.opacity = String(Math.max(0, 1 - window.scrollY / 120)); };
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  const reveal = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: phase >= 3 ? { opacity: 1, y: 0 } : {}, transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] } };

  return (
    <section ref={sectionRef} onClick={onHeroClick} className="relative overflow-hidden liquid-bg" data-testid="hero-section-home" data-liquid-start>
      {intro === "playing" && <LogoIntro onDone={() => setIntro("done")} />}
      <DotField ref={dotsRef} className="absolute inset-0" />
      {backgroundImage && (
        <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }} />
      )}

      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl items-center gap-4 px-4 pb-24 pt-8 sm:px-6 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1fr_1.05fr] lg:gap-10 lg:pb-28">
        {/* ── text ── */}
        <div className="relative z-10 order-2 text-center lg:order-1 lg:text-start">
          <motion.p {...reveal(0)} className="mb-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-medium text-primary lg:justify-start">
            {(ar ? ["قطرات العيون", "بخاخات الأنف", "الأذن والجلد"] : ["Eye drops", "Nasal sprays", "Ear & skin care"]).map((x, i) => (
              <span key={x} className="inline-flex items-center gap-3">
                {i > 0 && <span className="h-1 w-1 rounded-full bg-aqua" />}
                {x}
              </span>
            ))}
          </motion.p>
          <h1 className="font-display" data-testid="text-hero-title">
            <span className="sr-only">{t("hero.title")} — </span>
            <motion.span {...reveal(0.06)} className="block text-balance text-[2.5rem] font-semibold leading-[1.08] text-wine sm:text-6xl lg:text-[4.1rem]">
              {ar ? <>رعاية صافية،<br /><span className="text-primary">قطرةً بعد قطرة</span></> : <>Clear care,<br /><span className="text-primary">drop by drop.</span></>}
            </motion.span>
          </h1>
          <motion.p {...reveal(0.14)} className="mx-auto mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground lg:mx-0" data-testid="text-hero-subtitle">
            {ar
              ? "منذ عام 1989 نطوّر ونصنع في الأردن قطرات العيون وبخاخات الأنف ومنتجات العناية بالأذن والجلد، لتصل إلى المرضى في أكثر من 30 سوقاً."
              : "Since 1989 we have developed and manufactured eye drops, nasal sprays, ear and skin care in Jordan — reaching patients in more than 30 markets."}
          </motion.p>
          <motion.div {...reveal(0.22)} className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href={`${localePath("products", lang)}?category=${encodeURIComponent("Eye Care")}`}>
              <Button size="lg" className="h-12 gap-2 rounded-full px-7 text-base shadow-lg shadow-primary/20" data-testid="button-hero-products">
                {ar ? "منتجات العناية بالعيون" : "Explore eye care"}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={localePath("products", lang)}>
              <Button size="lg" variant="outline" className="h-12 rounded-full border-primary/25 bg-white/80 px-7 text-base backdrop-blur" data-testid="button-hero-about">
                {t("hero.cta")}
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* ── interactive stage ── */}
        <motion.div
          className="relative order-1 mx-auto w-full max-w-[380px] sm:max-w-[460px] lg:order-2 lg:max-w-[580px]"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <div ref={stageRef} className="relative aspect-[1/0.96] w-full">
            {PRODUCTS.map((p, i) => (
              <button
                key={p.key}
                ref={(el) => { productRefs.current[i] = el; }}
                type="button"
                onPointerEnter={(e) => e.pointerType === "mouse" && release(i, true)}
                onClick={(e) => { e.stopPropagation(); release(i, true); }}
                onFocus={() => release(i, true)}
                className="group absolute w-[19%] cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                style={p.pos}
                aria-label={ar ? `${p.ar} — أنزل قطرة` : `${p.name} — release a drop`}
                data-testid={`hero-product-${p.key}`}
              >
                <div className="animate-float" style={{ animationDelay: p.bob }}>
                  <img
                    src={`/hero/${p.key}.webp`}
                    alt={p.name}
                    width={480}
                    height={400}
                    className={`w-full drop-shadow-[0_14px_14px_hsl(343_30%_30%/0.16)] transition-transform duration-500 group-hover:-translate-y-1.5 ${active === i ? "-translate-y-1.5" : ""}`}
                  />
                  <span className="mx-auto mt-1 block h-1.5 w-2/3 rounded-full bg-[radial-gradient(closest-side,hsl(343_30%_30%/0.14),transparent)]" />
                </div>
                <span className={`glass absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium text-wine transition-opacity duration-300 ${active === i ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
                  {p.name}
                </span>
              </button>
            ))}

            <div className="absolute inset-x-[3%] bottom-0">
              <EyeIllustration ref={eyeRef} className="w-full overflow-visible" />
            </div>

            {/* falling drops */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {drops.map((d) => (
                <motion.div
                  key={d.id}
                  className="absolute left-0 top-0"
                  style={{ transformOrigin: "50% 100%" }}
                  initial={{ x: d.x0, y: d.y0, opacity: 0, scale: 0.3 }}
                  animate={{ x: [d.x0, d.x0, d.x1], y: [d.y0, d.y0 + 8, d.y1], opacity: [0, 1, 1], scale: [0.3, 1, 1], scaleY: [1, 1, 1.25] }}
                  transition={{ duration: 1.05, times: [0, 0.3, 1], ease: ["easeOut", "easeIn"] }}
                  onAnimationComplete={() => landed(d)}
                >
                  <LiquidDrop className="h-7 w-auto -translate-x-1/2 -translate-y-full sm:h-8" />
                </motion.div>
              ))}
            </div>
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            {coarse ? <Hand className="h-3.5 w-3.5" /> : <MousePointer2 className="h-3.5 w-3.5" />}
            {coarse ? (ar ? "اضغط على أي منتج لتنزل منه قطرة" : "Tap a product to release a drop") : ar ? "مرّر على أي منتج لتنزل منه قطرة" : "Hover a product to release a drop"}
          </p>
        </motion.div>
      </div>

      {/* thread where the liquid scroll path (and its drop) begins */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-12 w-px -translate-x-1/2 bg-gradient-to-b from-transparent to-primary/45" aria-hidden="true" />

      {/* scroll hint */}
      <div ref={hintRef} className="pointer-events-none absolute bottom-14 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium text-muted-foreground">
        <span>{ar ? "مرّر للأسفل" : "Scroll"}</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </div>

    </section>
  );
}
