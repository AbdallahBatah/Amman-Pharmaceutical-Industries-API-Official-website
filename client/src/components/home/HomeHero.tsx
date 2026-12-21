import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ChevronDown, MoveHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import DotField, { type DotFieldHandle } from "@/components/liquid/DotField";
import ProductStudio from "@/components/studio/ProductStudio";
import LogoIntro, { shouldPlayIntro } from "./LogoIntro";

/**
 * Home hero (eye-care theme, flat drawn style).
 * - On the first visit of a session, LogoIntro assembles the API logo full-screen, then flies it
 *   into the header and drops the logo drop to the bottom of the hero (start of the liquid path).
 *   No logo stays on the page: the header logo is the only one.
 * - ProductStudio: a turntable of real products per category (eye, nose, hair, lashes). The front
 *   product is applied to a drawn illustration that shows the problem and then the result; each
 *   application ripples the dot field behind, like a tear film.
 */
export default function HomeHero({ backgroundImage }: { backgroundImage?: string | null }) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const reduce = useReducedMotion();
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;
  const [intro, setIntro] = useState<"pending" | "playing" | "done">("pending");
  const phase = intro === "done" ? 3 : 0;
  const [coarse, setCoarse] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const dotsRef = useRef<DotFieldHandle>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCoarse(window.matchMedia("(pointer: coarse)").matches);
    setIntro(shouldPlayIntro(reduce) ? "playing" : "done");
  }, [reduce]);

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
            {(ar ? ["قطرات العيون", "بخاخات الأنف", "العناية بالشعر والرموش"] : ["Eye drops", "Nasal sprays", "Hair & lash care"]).map((x, i) => (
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

        {/* ── product studio ── */}
        <motion.div
          className="relative order-1 mx-auto w-full max-w-[440px] sm:max-w-[520px] lg:order-2 lg:max-w-[580px]"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          {phase >= 3 || reduce ? (
            <ProductStudio variant="hero" onSplash={(x, y) => dotsRef.current?.ripple(x, y, 1)} />
          ) : (
            <div className="aspect-[1/1.15] w-full" />
          )}
          <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <MoveHorizontal className="h-3.5 w-3.5" />
            {coarse ? (ar ? "اسحب لتلفّ المنتجات، واضغط على أي منتج لتشوف تأثيره" : "Swipe to turn the products, tap one to see what it does") : ar ? "اسحب أو استخدم الأسهم لتلفّ المنتجات، واختر أي منتج لتشوف تأثيره" : "Drag or use the arrows to turn the products, pick one to see what it does"}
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
