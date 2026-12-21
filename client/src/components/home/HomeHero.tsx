import { useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, MoveHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import { DROP_RIPPLE } from "@/components/liquid/BackgroundIcons";
import ProductStudio from "@/components/studio/ProductStudio";

/**
 * Home hero, classic corporate: a left-aligned editorial column (eyebrow, strong headline, lead, two
 * buttons, a line of credentials) beside the interactive ProductStudio, which sits on a quiet mist
 * panel. Applying a product sends a soft splash to the background icons.
 */
export default function HomeHero({ backgroundImage }: { backgroundImage?: string | null }) {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const reduce = useReducedMotion();
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;
  const [coarse, setCoarse] = useState(false);
  useEffect(() => { setCoarse(window.matchMedia("(pointer: coarse)").matches); }, []);

  const ripple = (x: number, y: number, s = 1) => window.dispatchEvent(new CustomEvent(DROP_RIPPLE, { detail: { x, y, s } }));
  const reveal = (delay: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay, ease: [0.2, 0.7, 0.2, 1] } };

  const creds = ar
    ? [["+35", "عاماً منذ 1989"], ["GMP", "خطوط معتمدة"], ["+30", "سوقاً حول العالم"]]
    : [["35+", "years since 1989"], ["GMP", "certified lines"], ["30+", "markets worldwide"]];

  return (
    <section className="relative overflow-hidden border-b border-border" data-testid="hero-section-home">
      {backgroundImage && (
        <div className="pointer-events-none absolute inset-0 opacity-[0.04] grayscale" style={{ backgroundImage: `url(${backgroundImage})`, backgroundSize: "cover", backgroundPosition: "center" }} />
      )}

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:min-h-[calc(100svh-5rem)] lg:grid-cols-[1.02fr_1fr] lg:gap-14 lg:py-16">
        {/* ── editorial column ── */}
        <div className="relative z-10">
          <motion.p {...reveal(0)} className="eyebrow mb-6">
            {ar ? "شركة عمّان للصناعات الدوائية" : "Amman Pharmaceutical Industries"}
          </motion.p>
          <h1 data-testid="text-hero-title">
            <span className="sr-only">{t("hero.title")} — </span>
            <motion.span {...reveal(0.06)} className="block text-balance text-[2.6rem] font-extrabold leading-[1.06] text-ink sm:text-6xl lg:text-[4.2rem]">
              {ar ? <>رعاية دوائية<br /><span className="text-primary">تُصنع بدقّة.</span></> : <>Pharmaceutical care,<br /><span className="text-primary">made with precision.</span></>}
            </motion.span>
          </h1>
          <motion.p {...reveal(0.14)} className="mt-6 max-w-xl text-lg leading-relaxed text-slate sm:text-xl" data-testid="text-hero-subtitle">
            {ar
              ? "منذ عام 1989 نطوّر ونصنع في الأردن قطرات العيون وبخاخات الأنف ومنتجات العناية بالأذن والجلد، لتصل إلى المرضى في أكثر من 30 سوقاً."
              : "Since 1989 we have developed and manufactured eye drops, nasal sprays, ear and skin care in Jordan, reaching patients in more than 30 markets."}
          </motion.p>
          <motion.div {...reveal(0.22)} className="mt-9 flex flex-wrap gap-3">
            <Link href={localePath("products", lang)}>
              <Button size="lg" className="group h-12 gap-2 rounded-md px-6 font-display text-base font-bold hover:bg-ink" data-testid="button-hero-products">
                {ar ? "استكشف منتجاتنا" : "Explore our products"}
                <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
              </Button>
            </Link>
            <Link href={localePath("about", lang)}>
              <Button size="lg" variant="outline" className="h-12 rounded-md border-2 border-ink bg-transparent px-6 font-display text-base font-bold text-ink hover:bg-ink hover:text-white" data-testid="button-hero-about">
                {ar ? "تعرّف على الشركة" : "About API"}
              </Button>
            </Link>
          </motion.div>

          {/* credentials line */}
          <motion.dl {...reveal(0.3)} className="mt-12 grid max-w-lg grid-cols-3 border-t border-border pt-6">
            {creds.map(([n, l], i) => (
              <div key={l} className={`px-4 first:ps-0 ${i > 0 ? "border-s border-border" : ""}`}>
                <dt className="font-display text-2xl font-extrabold text-ink sm:text-3xl">{n}</dt>
                <dd className="mt-1 text-sm leading-snug text-slate">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* ── product studio on a quiet panel ── */}
        <motion.div
          className="relative mx-auto w-full max-w-[460px] sm:max-w-[540px] lg:max-w-[580px]"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <div className="pointer-events-none absolute -inset-x-3 -bottom-4 top-14 rounded-md bg-mist sm:-inset-x-6" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-4 end-[-0.75rem] h-24 w-1 bg-primary sm:end-[-1.5rem]" aria-hidden="true" />
          <div className="relative">
            <ProductStudio variant="hero" onSplash={(x, y) => ripple(x, y, 1)} />
            <p className="mt-1 flex items-center justify-center gap-1.5 pb-3 text-xs text-slate">
              <MoveHorizontal className="h-3.5 w-3.5" />
              {coarse ? (ar ? "اسحب لتلفّ المنتجات، واضغط على أي منتج لتشوف تأثيره" : "Swipe to turn the products, tap one to see what it does") : ar ? "اسحب أو استخدم الأسهم، واختر أي منتج لتشوف تأثيره" : "Drag or use the arrows, pick a product to see what it does"}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
