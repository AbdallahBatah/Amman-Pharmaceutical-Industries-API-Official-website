import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import WorldMap from "@/components/WorldMap";
import HomeHero from "@/components/home/HomeHero";
import ScrollLogoIntro from "@/components/home/ScrollLogoIntro";
import LiquidStat from "@/components/liquid/LiquidStat";
import LiquidDrop from "@/components/liquid/LiquidDrop";
import DropReveal from "@/components/liquid/DropReveal";
import BrandLogo from "@/components/brand/BrandLogo";
import { NewsCard } from "@/components/news/NewsCard";
import { ArrowRight, ArrowLeft, Eye, Wind, Droplets, Ear, Shield, FlaskConical, Heart, Sparkles, Pill, Globe, Award } from "lucide-react";
import type { NewsArticle, Market, Certification } from "@shared/schema";

const categories = [
  { key: "Eye Care", ar: "العناية بالعيون", icon: Eye, count: 52 },
  { key: "Nasal Care", ar: "العناية بالأنف", icon: Droplets, count: 9 },
  { key: "Ear Care", ar: "العناية بالأذن", icon: Ear, count: 4 },
  { key: "Skin Care", ar: "العناية بالبشرة", icon: Sparkles, count: 14 },
  { key: "Respiratory Care", ar: "الجهاز التنفسي", icon: Wind, count: 5 },
  { key: "Medical Device", ar: "الأجهزة الطبية", icon: Shield, count: 16 },
  { key: "Personal Care", ar: "العناية الشخصية", icon: Heart, count: 10 },
  { key: "BeLine", ar: "منتجات BeLine", icon: FlaskConical, count: 8 },
  { key: "Apisal Line", ar: "منتجات Apisal", icon: Pill, count: 16 },
];

const ease = [0.2, 0.7, 0.2, 1] as const;

function useRise() {
  const reduce = useReducedMotion();
  return (delay = 0) =>
    reduce
      ? {}
      : { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.3 }, transition: { duration: 0.8, delay, ease } };
}

export default function Home() {
  const { t, lang } = useI18n();
  const rise = useRise();
  const ar = lang === "ar";
  const ArrowIcon = ar ? ArrowLeft : ArrowRight;
  const p = (slug: string) => localePath(slug, lang);

  const { data: news } = useQuery<NewsArticle[]>({ queryKey: ["/api/news"] });
  const { data: markets = [] } = useQuery<Market[]>({ queryKey: ["/api/markets"] });
  const { data: pageImages } = useQuery<Record<string, string | null>>({ queryKey: ["/api/page-images"], staleTime: 5 * 60 * 1000 });
  const { data: certifications = [] } = useQuery<Certification[]>({ queryKey: ["/api/certifications"], staleTime: 5 * 60 * 1000 });

  return (
    <div>
      <SEOHead description="Amman Pharmaceutical Industries (API) — Leading MENA pharmaceutical manufacturer since 1989. Ophthalmic, dermatological, respiratory, and personal care products." />

      <ScrollLogoIntro />
      <HomeHero backgroundImage={pageImages?.["home"] ?? null} />

      {/* ── Liquid stats ── */}
      <section className="relative py-14 sm:py-20" data-testid="section-stats">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-1 rounded-[2rem] border border-card-border bg-card/80 p-2 shadow-md backdrop-blur lg:grid-cols-4">
            <LiquidStat value={200} label={t("stats.products")} level={0.85} note={ar ? "منتج مسجّل في العناية بالعيون والأنف والأذن والجلد والعناية الشخصية." : "Registered products across eye, ENT, skin and personal care."} />
            <LiquidStat value={8} label={t("stats.lines")} level={0.55} delay={0.15} note={ar ? "خطوط إنتاج في مصنعنا في الأردن." : "Production lines at our factory in Jordan."} />
            <LiquidStat value={300} label={t("stats.employees")} level={0.92} delay={0.3} note={ar ? "موظف في الأردن والمنطقة." : "Employees in Jordan and the region."} />
            <LiquidStat value={30} label={t("stats.markets")} level={0.7} delay={0.45} note={ar ? "سوقاً حول العالم تصل إليها منتجاتنا." : "Markets around the world that our products reach."} />
          </div>
        </div>
      </section>

      {/* ── About ── */}
      <section className="relative py-20 sm:py-28" data-testid="section-about-preview">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2">
          <motion.div {...rise()}>
            <p className="eyebrow mb-4">{ar ? "منذ 1989" : "Since 1989"}</p>
            <h2 className="text-balance text-3xl font-semibold leading-tight text-wine sm:text-5xl" data-testid="text-about-heading">{t("about.title")}</h2>
            <p className="mt-6 leading-relaxed text-muted-foreground">{t("about.desc")}</p>
            <p className="mt-4 leading-relaxed text-muted-foreground">{t("about.desc2")}</p>
            <Link href={p("about")}>
              <Button variant="outline" className="mt-9 h-11 gap-2 rounded-full border-primary/25 px-6" data-testid="button-about-more">
                {t("readMore")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          <motion.div {...rise(0.15)} className="relative mx-auto w-full max-w-lg">
            <div className="drop-corner relative aspect-[4/3] overflow-hidden bg-blush shadow-2xl shadow-primary/15">
              {pageImages?.["home-about"] ? (
                <img src={pageImages["home-about"]} alt={ar ? "شركة عمان للصناعات الدوائية" : "Amman Pharmaceutical Industries"} className="h-full w-full object-cover" data-testid="img-about-section" />
              ) : (
                <div className="flex h-full items-center justify-center p-10">
                  <BrandLogo markOnly className="h-32 w-auto opacity-25" />
                </div>
              )}
            </div>
            {/* floating years badge */}
            <div className="animate-float absolute -bottom-8 start-6 flex items-center gap-3 rounded-full border border-card-border bg-card px-5 py-3 shadow-lg sm:-start-8">
              <LiquidDrop className="h-10 w-auto" />
              <div>
                <p className="font-display text-2xl font-bold leading-none text-wine">35+</p>
                <p className="mt-1 text-xs text-muted-foreground">{ar ? "عاماً من التميّز الدوائي" : "years of pharmaceutical excellence"}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Therapeutic areas ── */}
      <section className="relative bg-blush/60 py-20 sm:py-28" data-testid="section-categories">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <motion.div {...rise()} className="mx-auto mb-14 max-w-2xl text-center">
            <p className="eyebrow mb-4">{ar ? "المجالات العلاجية" : "Therapeutic areas"}</p>
            <h2 className="text-3xl font-semibold text-wine sm:text-5xl">{t("products.title")}</h2>
            <p className="mt-4 text-muted-foreground">{t("products.subtitle")}</p>
          </motion.div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {categories.map((cat, i) => (
              <motion.div key={cat.key} {...rise((i % 3) * 0.08)}>
                <Link href={`${p("products")}?category=${encodeURIComponent(cat.key)}`}>
                  <div
                    className={`liquid-hover group flex h-full cursor-pointer flex-col justify-between gap-6 rounded-[1.75rem] border border-card-border bg-card p-5 shadow-sm transition-shadow duration-500 hover:shadow-xl sm:p-7`}
                    data-testid={`card-category-${cat.key.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="flex h-12 w-12 items-center justify-center bg-accent text-primary transition-colors duration-500 group-hover:bg-white/15 group-hover:text-white sm:h-14 sm:w-14 [border-radius:50%_50%_50%_50%/60%_60%_40%_40%]">
                        <cat.icon className="h-6 w-6" />
                      </span>
                      <ArrowIcon className="h-5 w-5 text-primary/40 transition-all duration-500 group-hover:text-white ltr:group-hover:translate-x-1 rtl:group-hover:-translate-x-1" />
                    </div>
                    <div>
                      <h3 className={`font-semibold text-wine transition-colors duration-500 group-hover:text-white text-base sm:text-xl`}>{ar ? cat.ar : cat.key}</h3>
                      <p className="mt-1 text-sm text-muted-foreground transition-colors duration-500 group-hover:text-white/75">
                        {cat.count} {ar ? "منتج" : "products"}
                      </p>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
          <div className="mt-12 text-center">
            <Link href={p("products")}>
              <Button className="h-12 gap-2 rounded-full px-7" data-testid="button-view-all-products">
                {t("viewAll")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Quality ── */}
      <section className="relative py-20 sm:py-28" data-testid="section-quality">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
            <motion.div {...rise()}>
              <p className="eyebrow mb-4">{ar ? "التميّز في التصنيع" : "Excellence in manufacturing"}</p>
              <h2 className="text-3xl font-semibold text-wine sm:text-5xl">{t("quality.title")}</h2>
              <p className="mt-6 leading-relaxed text-muted-foreground">{t("about.quality")}</p>
              <Link href={p("quality")}>
                <Button variant="outline" className="mt-9 h-11 gap-2 rounded-full border-primary/25 px-6" data-testid="button-quality-more">
                  <Award className="h-4 w-4" />
                  {t("learnMore")}
                </Button>
              </Link>
            </motion.div>
            <motion.div {...rise(0.1)} className="grid grid-cols-3 gap-3 sm:gap-4">
              {certifications.map((cert, i) => (
                <div
                  key={cert.id}
                  className={`flex aspect-square items-center justify-center overflow-hidden rounded-[1.5rem] border border-card-border bg-card p-4 shadow-sm transition-transform duration-500 hover:-translate-y-1 hover:shadow-lg ${i % 2 ? "translate-y-6" : ""}`}
                  data-testid={`badge-cert-${cert.id}`}
                >
                  {cert.logoPath ? (
                    <img src={cert.logoPath} alt={cert.name} className="max-h-full max-w-full object-contain" loading="lazy" />
                  ) : (
                    <span className="text-center text-xs font-bold text-muted-foreground">{cert.name}</span>
                  )}
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Global presence ── */}
      <section className="relative py-20 sm:py-28" data-testid="section-global-map">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="overflow-hidden rounded-[2.5rem] bg-blush/70 p-6 sm:p-10 lg:p-12">
            <div className="flex flex-col items-start gap-10 lg:flex-row">
              <motion.div {...rise()} className="shrink-0 lg:w-80">
                <p className="eyebrow mb-4">{ar ? "الحضور العالمي" : "Global presence"}</p>
                <h2 className="text-3xl font-semibold text-wine sm:text-4xl">{ar ? "موثوقون في أكثر من 30 سوقاً" : "Trusted in 30+ markets"}</h2>
                <p className="mb-8 mt-5 leading-relaxed text-muted-foreground">
                  {ar
                    ? "تصل منتجاتنا الدوائية إلى المرضى في الشرق الأوسط وأفريقيا وآسيا الوسطى من خلال شبكة موثوقة من الموزعين والشركاء الإقليميين."
                    : "Our pharmaceutical products reach patients across the Middle East, Africa, and Central Asia through a trusted network of distributors and regional partners."}
                </p>
                <div className="mb-8 grid grid-cols-2 gap-3">
                  {[
                    { n: markets.length > 0 ? `${markets.length}+` : "29+", en: "Export markets", arL: "سوق تصدير" },
                    { n: "4", en: "Regions", arL: "مناطق" },
                    { n: "30+", en: "Years of export", arL: "عاماً من التصدير" },
                    { n: "100+", en: "Partners", arL: "شريك" },
                  ].map((s, i) => (
                    <div key={i} className="rounded-2xl bg-card p-4 shadow-sm">
                      <p className="font-display text-2xl font-bold text-primary">{s.n}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{ar ? s.arL : s.en}</p>
                    </div>
                  ))}
                </div>
                <Link href={p("markets")}>
                  <Button className="h-11 w-full gap-2 rounded-full px-6 sm:w-auto" data-testid="button-view-markets">
                    <Globe className="h-4 w-4" />
                    {ar ? "استكشف أسواقنا" : "Explore our markets"}
                    <ArrowIcon className="h-4 w-4" />
                  </Button>
                </Link>
              </motion.div>
              <motion.div {...rise(0.1)} className="w-full min-w-0 flex-1">
                <div className="relative overflow-hidden rounded-[1.75rem] border border-card-border bg-[#FBF6F7] shadow-lg">
                  {markets.length > 0 ? (
                    <WorldMap markets={markets} lang={lang as "en" | "ar"} />
                  ) : (
                    <div className="flex h-64 items-center justify-center">
                      <LiquidDrop className="h-10 w-auto animate-drip" />
                    </div>
                  )}
                  <div className="glass absolute bottom-3 start-3 flex items-center gap-3 rounded-full px-3 py-1.5 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full bg-[#C21F45]" />{ar ? "سوق API" : "API market"}</span>
                    <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full border border-gray-300 bg-[#EDE7E8]" />{ar ? "أخرى" : "Other"}</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* ── News preview ── */}
      {news && news.length > 0 && (
        <section className="relative py-20 sm:py-28" data-testid="section-news-preview">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <motion.div {...rise()} className="mb-14 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-4">{ar ? "ابقَ على اطّلاع" : "Stay updated"}</p>
                <h2 className="text-3xl font-semibold text-wine sm:text-5xl">{t("news.title")}</h2>
              </div>
              <Link href={p("news")}>
                <Button variant="outline" className="h-11 gap-2 rounded-full border-primary/25 px-6" data-testid="button-news-all">
                  {t("viewAll")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </motion.div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {news.slice(0, 3).map((article, i) => (
                <DropReveal key={article.id} index={i} className="h-full">
                  <NewsCard article={article} lang={lang} />
                </DropReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ── */}
      <section className="relative px-4 pb-24 pt-6 sm:px-6 sm:pb-32" data-testid="section-cta">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-primary px-4 py-20 sm:rounded-[3rem] sm:py-28">
        <div className="pointer-events-none absolute inset-0" style={{ filter: "url(#goo)" }} aria-hidden="true">
          <span className="animate-float absolute start-[8%] top-[35%] h-40 w-40 rounded-full bg-white/[0.06]" />
          <span className="animate-float absolute end-[6%] bottom-[10%] h-56 w-56 rounded-full bg-black/[0.08] [animation-delay:-3s]" />
        </div>
        <motion.div {...rise()} className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
          <LiquidDrop variant="light" className="mx-auto mb-8 h-14 w-auto animate-drip" />
          <h2 className="text-3xl font-semibold text-white sm:text-5xl">{ar ? "تعاون معنا" : "Partner with us"}</h2>
          <p className="mx-auto mb-10 mt-5 max-w-2xl text-lg text-white/75">
            {ar
              ? "نحن مصممون على توسيع حضورنا في جميع أنحاء العالم من خلال استكشاف فرص أعمال جديدة وتكوين شراكات استراتيجية."
              : "We are determined to expand our presence worldwide by exploring new business opportunities and forming strategic partnerships."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={p("contact")}>
              <Button size="lg" className="h-12 gap-2 rounded-full bg-white px-7 font-semibold text-primary hover:bg-white/90" data-testid="button-cta-contact">
                {t("contact.title")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={p("business-development")}>
              <Button size="lg" variant="outline" className="h-12 rounded-full border-white/30 bg-white/10 px-7 text-white hover:bg-white/20" data-testid="button-cta-bd">
                {t("bd.title")}
              </Button>
            </Link>
          </div>
        </motion.div>
        </div>
      </section>
    </div>
  );
}
