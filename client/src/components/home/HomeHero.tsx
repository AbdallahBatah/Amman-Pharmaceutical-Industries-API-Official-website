import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { LOGO_VIEWBOX, PATH_A, PATH_P, PATH_I, PATH_IPLAIN, PATH_DROP, PATH_WORD_EN, PATH_WORD_AR } from "@/components/brand/logoPaths";
import LiquidDrop from "@/components/liquid/LiquidDrop";
import HeroLiquid3D from "@/components/liquid/HeroLiquid3D";

const spring = { type: "spring", stiffness: 110, damping: 14, mass: 0.9 } as const;

/**
 * Home hero.
 * 1) A, P and the i fly in and assemble   2) a drop falls into the i and becomes the logo drop
 * 3) the company name and headline appear  4) on scroll, the drop detaches and falls to the
 *    bottom of the hero, where the page's liquid path takes over (data-liquid-start).
 */
export default function HomeHero({ backgroundImage }: { backgroundImage?: string | null }) {
  const { t, lang } = useI18n();
  const reduce = useReducedMotion();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;
  const [phase, setPhase] = useState(reduce ? 3 : 0);

  const sectionRef = useRef<HTMLElement>(null);
  const dropAnchorRef = useRef<SVGRectElement>(null);
  const fallRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  // intro timeline
  useEffect(() => {
    if (reduce) { setPhase(3); return; }
    const timers = [setTimeout(() => setPhase(1), 900), setTimeout(() => setPhase(2), 1450), setTimeout(() => setPhase(3), 1750)];
    return () => timers.forEach(clearTimeout);
  }, [reduce]);

  // scroll-driven fall of the detached drop
  useEffect(() => {
    if (reduce || phase < 3) return;
    const section = sectionRef.current, anchor = dropAnchorRef.current, el = fallRef.current;
    if (!section || !anchor || !el) return;
    let geo = { sx: 0, sy: 0, h: 40, ex: 0, ey: 0, range: 1 };
    const measure = () => {
      const s = section.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const top = s.top + window.scrollY;
      const target = window.innerWidth < 768 ? 28 : 36;
      geo = {
        sx: a.left + a.width / 2 - s.left,
        sy: a.bottom - s.top,
        h: a.height,
        ex: s.width / 2,
        ey: s.height,
        range: Math.max(200, top + s.height - window.innerHeight * 0.44),
      };
      el.style.height = `${geo.h}px`;
      el.dataset.target = String(target / geo.h);
      update();
    };
    const update = () => {
      const p = Math.min(1, Math.max(0, window.scrollY / geo.range));
      const ex = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      const x = geo.sx + (geo.ex - geo.sx) * ex(p);
      const y = geo.sy + (geo.ey - geo.sy) * Math.pow(p, 1.35);
      const k = 1 + (Number(el.dataset.target || 1) - 1) * p;
      const stretch = p > 0.03 && p < 0.97 ? 1.12 : 1;
      el.style.opacity = p < 0.015 || p > 0.995 ? "0" : String(Math.min(1, (p - 0.015) / 0.05));
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${k / Math.sqrt(stretch)}, ${k * stretch})`;
      if (hintRef.current) hintRef.current.style.opacity = String(Math.max(0, 1 - p * 6));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(section);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("scroll", update); window.removeEventListener("resize", measure); };
  }, [phase, reduce]);

  const enter = (x: number, y: number, r: number, delay: number) =>
    reduce
      ? {}
      : {
          initial: { x, y, rotate: r, opacity: 0, filter: "blur(6px)" },
          animate: { x: 0, y: 0, rotate: 0, opacity: 1, filter: "blur(0px)" },
          transition: { ...spring, delay, opacity: { duration: 0.4, delay }, filter: { duration: 0.6, delay } },
        };

  const reveal = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: phase >= 3 ? { opacity: 1, y: 0 } : {}, transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] } };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden liquid-bg"
      data-testid="hero-section-home"
      data-liquid-start
      data-liquid-handoff
    >
      {/* soft liquid light */}
      <div className="pointer-events-none absolute -top-40 end-[-10%] h-[38rem] w-[38rem] rounded-full bg-[radial-gradient(circle,hsl(345_70%_92%),transparent_65%)]" />
      {backgroundImage && (
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }} />
      )}

      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl items-center gap-6 px-4 pb-24 pt-10 sm:px-6 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28">
        {/* text column */}
        <div className="relative z-10 order-2 text-center lg:order-1 lg:text-start">
          {/* assembling logo lockup */}
          <div className="mx-auto mb-8 w-full max-w-[520px] lg:mx-0">
            <svg viewBox={LOGO_VIEWBOX} className="w-full overflow-visible" role="img" aria-label={t("hero.title")} data-testid="img-hero-logo">
              <g fill="hsl(var(--brand))" fillRule="evenodd">
                <motion.path d={PATH_A} {...enter(-120, 50, -16, 0)} />
                <motion.path d={PATH_P} {...enter(10, -150, 12, 0.12)} />
                <motion.path d={phase >= 2 ? PATH_I : PATH_IPLAIN} {...enter(140, 40, 18, 0.24)} />
                {/* the drop that falls into the i */}
                {!reduce && phase >= 1 && (
                  <motion.path
                    d={PATH_DROP}
                    style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
                    initial={{ y: -190, scaleY: 1.25, scaleX: 0.9, opacity: 1 }}
                    animate={
                      phase === 1
                        ? { y: [-190, 0, 0], scaleY: [1.25, 0.82, 1], scaleX: [0.9, 1.15, 1] }
                        : { opacity: 0 }
                    }
                    transition={phase === 1 ? { duration: 0.55, times: [0, 0.75, 1], ease: "easeIn" } : { duration: 0.45 }}
                  />
                )}
                {/* invisible anchor for where the logo drop sits */}
                <rect ref={dropAnchorRef} x="250.5" y="1" width="44" height="71" fill="transparent" />
                <motion.g
                  initial={reduce ? false : { opacity: 0, x: -20 }}
                  animate={phase >= 3 ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
                >
                  <path d={PATH_WORD_EN} />
                  <path d={PATH_WORD_AR} />
                </motion.g>
              </g>
              {/* splash on landing */}
              {!reduce && phase >= 2 && (
                <motion.ellipse
                  cx="272" cy="8" rx="34" ry="8" fill="none" stroke="hsl(var(--brand))" strokeWidth="2"
                  initial={{ scale: 0.3, opacity: 0.7 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.8 }}
                  style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
                />
              )}
            </svg>
          </div>

          <h1 className="font-display" data-testid="text-hero-title">
            <span className="sr-only">{t("hero.title")} — </span>
            <motion.span {...reveal(0)} className="block text-balance text-[2.1rem] font-semibold leading-[1.12] text-wine sm:text-5xl lg:text-[3.35rem]">
              {lang === "ar" ? (
                <>رائدون في <span className="text-primary">التميّز الدوائي</span> منذ 1989</>
              ) : (
                <>Pioneering <span className="text-primary">pharmaceutical excellence</span> since 1989</>
              )}
            </motion.span>
          </h1>
          <motion.p {...reveal(0.12)} className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground lg:mx-0" data-testid="text-hero-subtitle">
            {lang === "ar"
              ? "نصنع أدوية العيون والأنف والأذن والجلد والعناية الشخصية في عمّان، ونوصلها إلى أكثر من 30 سوقاً حول العالم."
              : "We develop and manufacture ophthalmic, ENT, dermatological and personal-care medicines in Amman — trusted in more than 30 markets."}
          </motion.p>
          <motion.div {...reveal(0.24)} className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href={localePath("products", lang)}>
              <Button size="lg" className="h-12 gap-2 rounded-full px-7 text-base shadow-lg shadow-primary/25" data-testid="button-hero-products">
                {t("hero.cta")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={localePath("about", lang)}>
              <Button size="lg" variant="outline" className="h-12 rounded-full border-primary/25 bg-white/70 px-7 text-base backdrop-blur" data-testid="button-hero-about">
                {t("hero.cta2")}
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* liquid visual */}
        <div className="relative order-1 mx-auto aspect-square w-[62vw] max-w-[260px] sm:max-w-[320px] lg:order-2 lg:w-full lg:max-w-[600px]">
          <div className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,hsl(345_60%_93%),transparent_70%)]" />
          <motion.div
            className="absolute inset-0"
            initial={reduce ? false : { opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.4, delay: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <HeroLiquid3D className="h-full w-full" />
          </motion.div>
        </div>
      </div>

      {/* scroll hint */}
      <div ref={hintRef} className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium text-muted-foreground">
        <span>{lang === "ar" ? "مرّر للأسفل" : "Scroll"}</span>
        <ChevronDown className="h-4 w-4 animate-bounce" />
      </div>

      {/* the detached drop that falls with scroll */}
      {!reduce && (
        <div ref={fallRef} className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform" style={{ opacity: 0, transformOrigin: "50% 100%" }} aria-hidden="true">
          <LiquidDrop className="h-full w-auto drop-shadow-[0_8px_14px_hsl(343_69%_25%/0.35)]" />
        </div>
      )}
    </section>
  );
}
