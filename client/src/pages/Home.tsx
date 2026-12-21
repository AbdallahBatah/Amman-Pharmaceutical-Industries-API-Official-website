import { Link } from "wouter";
import { motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import WorldMap from "@/components/WorldMap";
import HomeHero from "@/components/home/HomeHero";
import StatTile from "@/components/home/StatTile";
import BrandLogo from "@/components/brand/BrandLogo";
import { NewsCard } from "@/components/news/NewsCard";
import { ArrowRight, ArrowLeft, Eye, Wind, Droplets, Ear, Shield, FlaskConical, Heart, Sparkles, Pill, Award } from "lucide-react";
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
      : { initial: { opacity: 0, y: 22 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.25 }, transition: { duration: 0.6, delay, ease } };
}

/** section heading: eyebrow, strong title, optional lead — left aligned */
function SecHead({ eyebrow, title, lead, light = false, className = "" }: { eyebrow: string; title: string; lead?: string; light?: boolean; className?: string }) {
  const rise = useRise();
  return (
    <motion.div {...rise()} className={`max-w-2xl ${className}`}>
      <p className="eyebrow mb-4">{eyebrow}</p>
      <h2 className={`text-balance text-3xl leading-[1.12] sm:text-[2.6rem] ${light ? "text-white" : "text-ink"}`}>{title}</h2>
      {lead && <p className={`mt-5 text-lg leading-relaxed ${light ? "text-white/70" : "text-slate"}`}>{lead}</p>}
    </motion.div>
  );
}

const btnSolid = "group h-12 gap-2 rounded-md px-6 font-display text-base font-bold hover:bg-ink";
const btnGhost = "group h-12 gap-2 rounded-md border-2 border-ink bg-transparent px-6 font-display text-base font-bold text-ink hover:bg-ink hover:text-white";
const arrowMove = "h-4 w-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1";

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

      <HomeHero backgroundImage={pageImages?.["home"] ?? null} />

      {/* ── Key figures ── */}
      <section className="relative py-16 sm:py-20" data-testid="section-stats">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 sm:px-6 lg:grid-cols-4 lg:gap-6">
          <StatTile index={0} value={200} label={t("stats.products")} note={ar ? "منتج مسجّل في العناية بالعيون والأنف والأذن والجلد والعناية الشخصية." : "Registered products across eye, ENT, skin and personal care."} />
          <StatTile index={1} value={8} label={t("stats.lines")} note={ar ? "خطوط إنتاج في مصنعنا في الأردن." : "Production lines at our factory in Jordan."} />
          <StatTile index={2} value={300} label={t("stats.employees")} note={ar ? "موظف في الأردن والمنطقة." : "Employees in Jordan and the region."} />
          <StatTile index={3} value={30} label={t("stats.markets")} note={ar ? "سوقاً حول العالم تصل إليها منتجاتنا." : "Markets around the world that our products reach."} />
        </div>
      </section>

      {/* ── About ── */}
      <section className="relative pb-20 pt-4 sm:pb-28" data-testid="section-about-preview">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:gap-20">
          <motion.div {...rise(0.1)} className="relative order-2 lg:order-1">
            <div className="photo-bw relative aspect-[4/3] overflow-hidden rounded-md bg-mist shadow-[0_34px_60px_-34px_hsl(330_12%_12%/0.6)]">
              {pageImages?.["home-about"] ? (
                <img src={pageImages["home-about"]} alt={ar ? "شركة عمان للصناعات الدوائية" : "Amman Pharmaceutical Industries"} className="h-full w-full object-cover" data-testid="img-about-section" />
              ) : (
                <div className="flex h-full items-center justify-center p-10">
                  <BrandLogo markOnly className="h-32 w-auto opacity-20" />
                </div>
              )}
            </div>
            <div className="absolute -bottom-8 end-6 flex items-center gap-4 rounded-md bg-ink px-6 py-5 text-white shadow-xl sm:-end-6">
              <p className="font-display text-4xl font-extrabold leading-none">35<span className="text-white/60">+</span></p>
              <p className="max-w-[9rem] text-sm leading-snug text-white/75">{ar ? "عاماً من التميّز الدوائي" : "years of pharmaceutical excellence"}</p>
            </div>
          </motion.div>

          <div className="order-1 lg:order-2">
            <SecHead eyebrow={ar ? "منذ 1989" : "Since 1989"} title={t("about.title")} />
            <motion.div {...rise(0.1)}>
              <p className="mt-6 text-lg leading-relaxed text-slate" data-testid="text-about-heading">{t("about.desc")}</p>
              <p className="mt-4 leading-relaxed text-slate">{t("about.desc2")}</p>
              <Link href={p("about")}>
                <Button className={`${btnGhost} mt-9`} data-testid="button-about-more">
                  {t("readMore")}
                  <ArrowIcon className={arrowMove} />
                </Button>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Therapeutic areas ── */}
      <section className="relative border-y border-border bg-mist py-20 sm:py-28" data-testid="section-categories">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <SecHead eyebrow={ar ? "المجالات العلاجية" : "Therapeutic areas"} title={t("products.title")} lead={t("products.subtitle")} />
            <Link href={p("products")}>
              <Button className={btnSolid} data-testid="button-view-all-products">
                {t("viewAll")}
                <ArrowIcon className={arrowMove} />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {categories.map((cat, i) => (
              <motion.div key={cat.key} {...rise((i % 3) * 0.08)}>
                <Link href={`${p("products")}?category=${encodeURIComponent(cat.key)}`}>
                  <div
                    tabIndex={-1}
                    className="card-rise group flex h-full cursor-pointer items-center gap-5 rounded-md border border-border bg-white p-5 sm:p-6"
                    data-testid={`card-category-${cat.key.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <span className="card-ico shrink-0"><cat.icon className="h-6 w-6" /></span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-lg font-bold text-ink">{ar ? cat.ar : cat.key}</h3>
                      <p className="mt-0.5 text-sm text-slate">{cat.count} {ar ? "منتج" : "products"}</p>
                    </div>
                    <span className="card-go shrink-0"><ArrowIcon className="h-4 w-4" /></span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Quality (ink section) ── */}
      <section className="on-ink relative overflow-hidden bg-ink py-20 text-white sm:py-28" data-testid="section-quality">
        <BrandLogo markOnly tone="light" className="pointer-events-none absolute -bottom-20 end-[-6rem] h-96 w-auto opacity-[0.04]" title="" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <SecHead light eyebrow={ar ? "التميّز في التصنيع" : "Excellence in manufacturing"} title={t("quality.title")} lead={t("about.quality")} />
            <motion.div {...rise(0.1)}>
              <Link href={p("quality")}>
                <Button className="group mt-9 h-12 gap-2 rounded-md border-2 border-white bg-transparent px-6 font-display text-base font-bold text-white hover:bg-white hover:text-ink" data-testid="button-quality-more">
                  <Award className="h-4 w-4" />
                  {t("learnMore")}
                </Button>
              </Link>
            </motion.div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {certifications.map((cert, i) => (
              <motion.div
                key={cert.id}
                {...rise(i * 0.06)}
                className="group flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md border-t-[3px] border-primary bg-white p-5 transition-transform duration-300 hover:-translate-y-1.5"
                data-testid={`badge-cert-${cert.id}`}
              >
                {cert.logoPath ? (
                  <img src={cert.logoPath} alt={cert.name} className="max-h-full max-w-full object-contain grayscale transition duration-300 group-hover:grayscale-0" loading="lazy" />
                ) : (
                  <span className="text-center font-display text-sm font-bold text-ink">{cert.name}</span>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Global presence ── */}
      <section className="relative py-20 sm:py-28" data-testid="section-global-map">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-start gap-12 lg:grid-cols-[0.8fr_1.6fr]">
            <div>
              <SecHead
                eyebrow={ar ? "الحضور العالمي" : "Global presence"}
                title={ar ? "موثوقون في أكثر من 30 سوقاً" : "Trusted in 30+ markets"}
                lead={ar ? "تصل منتجاتنا إلى المرضى في الشرق الأوسط وأفريقيا وآسيا الوسطى عبر شبكة موثوقة من الموزعين والشركاء." : "Our products reach patients across the Middle East, Africa and Central Asia through a trusted network of distributors and partners."}
              />
              <motion.dl {...rise(0.1)} className="mt-8 divide-y divide-border border-y border-border">
                {[
                  { n: markets.length > 0 ? `${markets.length}+` : "29+", en: "Export markets", arL: "سوق تصدير" },
                  { n: "4", en: "Regions", arL: "مناطق" },
                  { n: "100+", en: "Partners", arL: "شريك" },
                ].map((s) => (
                  <div key={s.en} className="flex items-baseline justify-between py-4">
                    <dt className="text-slate">{ar ? s.arL : s.en}</dt>
                    <dd className="font-display text-2xl font-extrabold text-ink">{s.n}</dd>
                  </div>
                ))}
              </motion.dl>
              <motion.div {...rise(0.15)}>
                <Link href={p("markets")}>
                  <Button className={`${btnSolid} mt-8`} data-testid="button-view-markets">
                    {ar ? "استكشف أسواقنا" : "Explore our markets"}
                    <ArrowIcon className={arrowMove} />
                  </Button>
                </Link>
              </motion.div>
            </div>
            <motion.div {...rise(0.1)} className="min-w-0">
              <div className="relative overflow-hidden rounded-md border border-border bg-mist">
                {markets.length > 0 ? <WorldMap markets={markets} lang={lang as "en" | "ar"} /> : <div className="h-64" />}
                <div className="absolute bottom-3 start-3 flex items-center gap-4 rounded-sm border border-border bg-white px-3 py-1.5 text-xs text-slate">
                  <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-[#6B1430]" />{ar ? "سوق API" : "API market"}</span>
                  <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-sm bg-[#E8E4E2] ring-1 ring-border" />{ar ? "أخرى" : "Other"}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── News preview ── */}
      {news && news.length > 0 && (
        <section className="relative border-t border-border bg-mist py-20 sm:py-28" data-testid="section-news-preview">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
              <SecHead eyebrow={ar ? "ابقَ على اطّلاع" : "Stay updated"} title={t("news.title")} />
              <Link href={p("news")}>
                <Button className={btnGhost} data-testid="button-news-all">
                  {t("viewAll")}
                  <ArrowIcon className={arrowMove} />
                </Button>
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {news.slice(0, 3).map((article, i) => (
                <motion.div key={article.id} {...rise(i * 0.08)} className="h-full">
                  <NewsCard article={article} lang={lang} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── CTA ── */}
      <section className="relative overflow-hidden bg-primary py-20 text-white sm:py-24" data-testid="section-cta">
        <div className="pointer-events-none absolute inset-y-0 end-0 w-1/3 bg-[linear-gradient(90deg,transparent,hsl(343_60%_16%/0.55))] rtl:bg-[linear-gradient(270deg,transparent,hsl(343_60%_16%/0.55))]" />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-10 px-4 sm:px-6">
          <motion.div {...rise()} className="max-w-2xl">
            <p className="eyebrow mb-4 !text-white/80">{ar ? "الشراكات" : "Partnerships"}</p>
            <h2 className="text-balance text-3xl leading-[1.12] text-white sm:text-[2.6rem]">{ar ? "لنصنع الأثر معاً" : "Let's build impact together"}</h2>
            <p className="mt-5 text-lg text-white/75">
              {ar
                ? "نوسّع حضورنا حول العالم عبر فرص أعمال جديدة وشراكات استراتيجية مع موزعين ومصنّعين موثوقين."
                : "We are expanding our presence worldwide through new business opportunities and strategic partnerships with trusted distributors and manufacturers."}
            </p>
          </motion.div>
          <motion.div {...rise(0.1)} className="flex flex-wrap gap-3">
            <Link href={p("contact")}>
              <Button className="group h-12 gap-2 rounded-md bg-white px-6 font-display text-base font-bold text-primary hover:bg-ink hover:text-white" data-testid="button-cta-contact">
                {t("contact.title")}
                <ArrowIcon className={arrowMove} />
              </Button>
            </Link>
            <Link href={p("business-development")}>
              <Button className="h-12 rounded-md border-2 border-white bg-transparent px-6 font-display text-base font-bold text-white hover:bg-white hover:text-primary" data-testid="button-cta-bd">
                {t("bd.title")}
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
