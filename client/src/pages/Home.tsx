import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import StatCounter from "@/components/ui/StatCounter";
import WorldMap from "@/components/WorldMap";
import { ArrowRight, ArrowLeft, Eye, Wind, Droplets, Ear, Shield, FlaskConical, Heart, Sparkles, Pill, Globe, Award } from "lucide-react";
import type { NewsArticle, Product, Market, Certification } from "@shared/schema";
import logoPath from "@assets/Website-Home-page-logo-1024x307_1772919626089.webp";

const categories = [
  { key: "Eye Care", icon: Eye, count: 52, color: "from-blue-500/10 to-blue-600/5" },
  { key: "Skin Care", icon: Sparkles, count: 14, color: "from-pink-500/10 to-pink-600/5" },
  { key: "Respiratory Care", icon: Wind, count: 5, color: "from-teal-500/10 to-teal-600/5" },
  { key: "Nasal Care", icon: Droplets, count: 9, color: "from-cyan-500/10 to-cyan-600/5" },
  { key: "Medical Device", icon: Shield, count: 16, color: "from-indigo-500/10 to-indigo-600/5" },
  { key: "Ear Care", icon: Ear, count: 4, color: "from-orange-500/10 to-orange-600/5" },
  { key: "Personal Care", icon: Heart, count: 10, color: "from-rose-500/10 to-rose-600/5" },
  { key: "BeLine", icon: FlaskConical, count: 8, color: "from-violet-500/10 to-violet-600/5" },
  { key: "Apisal Line", icon: Pill, count: 16, color: "from-emerald-500/10 to-emerald-600/5" },
];

export default function Home() {
  const { t, lang } = useI18n();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;
  function p(slug: string) { return localePath(slug, lang); }
  function articleHref(article: NewsArticle) {
    if (lang === "ar") return localePath("news", "ar", encodeURIComponent(article.slugAr || String(article.id)));
    return localePath("news", "en", article.slugEn || String(article.id));
  }

  const { data: news } = useQuery<NewsArticle[]>({
    queryKey: ["/api/news"],
  });

  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
  });

  const { data: pageImages } = useQuery<Record<string, string | null>>({
    queryKey: ["/api/page-images"],
    staleTime: 5 * 60 * 1000,
  });
  const homeHeroImage = pageImages?.["home"] ?? null;

  const { data: certifications = [] } = useQuery<Certification[]>({
    queryKey: ["/api/certifications"],
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div>
      <SEOHead description="Amman Pharmaceutical Industries (API) — Leading MENA pharmaceutical manufacturer since 1989. Ophthalmic, dermatological, respiratory, and personal care products." />
      <section
        className="relative min-h-[85vh] flex items-center overflow-hidden"
        style={homeHeroImage ? { backgroundImage: `url(${homeHeroImage})`, backgroundSize: "cover", backgroundPosition: "center" } : {}}
        data-testid="hero-section-home"
      >
        <div className="absolute inset-0">
          {homeHeroImage ? (
            <div className="absolute inset-0 bg-black/60" />
          ) : (
            <>
              <div className="absolute inset-0 bg-gradient-to-br from-[hsl(348,70%,12%)] via-[hsl(348,60%,18%)] to-[hsl(348,40%,25%)]" />
              <div className="absolute top-20 left-10 w-[500px] h-[500px] bg-white/5 rounded-full blur-3xl" />
              <div className="absolute bottom-10 right-10 w-[400px] h-[400px] bg-primary/10 rounded-full blur-3xl" />
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-white/[0.02] rounded-full" />
            </>
          )}
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-20 w-full">
          <div className="max-w-3xl">
            <div className="mb-8">
              <img
                src={logoPath}
                alt="API"
                className="h-16 sm:h-20 w-auto brightness-0 invert opacity-90"
                data-testid="img-hero-logo"
              />
            </div>
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight"
              data-testid="text-hero-title"
            >
              {t("hero.title")}
            </h1>
            <p className="text-lg sm:text-xl text-white/70 mb-10 leading-relaxed max-w-xl" data-testid="text-hero-subtitle">
              {t("hero.subtitle")}
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href={p("products")}>
                <Button size="lg" className="gap-2 bg-white text-[hsl(348,70%,20%)] font-semibold" data-testid="button-hero-products">
                  {t("hero.cta")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
              <Link href={p("about")}>
                <Button size="lg" variant="outline" className="gap-2 border-white/30 text-white bg-white/10" data-testid="button-hero-about">
                  {t("hero.cta2")}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-4 bg-card border-b" data-testid="section-stats">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x rtl:divide-x-reverse">
            <StatCounter value={200} label={t("stats.products")} />
            <StatCounter value={8} label={t("stats.lines")} />
            <StatCounter value={300} label={t("stats.employees")} />
            <StatCounter value={30} label={t("stats.markets")} />
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-28" data-testid="section-about-preview">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">
                {lang === "en" ? "Since 1989" : "منذ 1989"}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold mb-6" data-testid="text-about-heading">
                {t("about.title")}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                {t("about.desc")}
              </p>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {t("about.desc2")}
              </p>
              <Link href={p("about")}>
                <Button variant="outline" className="gap-2" data-testid="button-about-more">
                  {t("readMore")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="relative">
              {pageImages?.["home-about"] ? (
                <div className="aspect-[4/3] rounded-2xl overflow-hidden shadow-xl">
                  <img
                    src={pageImages["home-about"]}
                    alt={lang === "en" ? "Amman Pharmaceutical Industries" : "شركة عمان للصناعات الدوائية"}
                    className="w-full h-full object-cover"
                    data-testid="img-about-section"
                  />
                </div>
              ) : (
                <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center border border-primary/10">
                  <div className="text-center p-8">
                    <img src={logoPath} alt="API" className="h-20 mx-auto opacity-30 mb-6" />
                    <p className="text-sm text-muted-foreground italic">
                      {lang === "en"
                        ? "Over 35 years of pharmaceutical excellence in the MENA region"
                        : "أكثر من 35 عامًا من التميز الدوائي في منطقة الشرق الأوسط وشمال أفريقيا"}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-28 bg-card" data-testid="section-categories">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">
              {lang === "en" ? "Therapeutic Areas" : "المجالات العلاجية"}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              {t("products.title")}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t("products.subtitle")}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <Link key={cat.key} href={`${p("products")}?category=${encodeURIComponent(cat.key)}`}>
                <Card
                  className={`p-6 cursor-pointer bg-gradient-to-br ${cat.color} border-0 group transition-all duration-200`}
                  data-testid={`card-category-${cat.key.toLowerCase().replace(/\s/g, "-")}`}
                >
                  <cat.icon className="h-8 w-8 text-primary mb-4 transition-transform duration-200 group-hover:scale-110" />
                  <h3 className="font-semibold mb-1">{cat.key}</h3>
                  <p className="text-sm text-muted-foreground">{cat.count} {lang === "en" ? "products" : "منتج"}</p>
                </Card>
              </Link>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link href={p("products")}>
              <Button className="gap-2" data-testid="button-view-all-products">
                {t("viewAll")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-28" data-testid="section-quality">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <div className="grid grid-cols-3 gap-4">
                {certifications.map((cert) => (
                  <div
                    key={cert.id}
                    className="aspect-square rounded-md bg-card border flex items-center justify-center p-3 overflow-hidden"
                    data-testid={`badge-cert-${cert.id}`}
                  >
                    {cert.logoPath ? (
                      <img
                        src={cert.logoPath}
                        alt={cert.name}
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <span className="text-xs font-bold text-center text-muted-foreground">{cert.name}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="order-1 md:order-2">
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">
                {lang === "en" ? "Excellence in Manufacturing" : "التميز في التصنيع"}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold mb-6">
                {t("quality.title")}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {t("about.quality")}
              </p>
              <Link href={p("quality")}>
                <Button variant="outline" className="gap-2" data-testid="button-quality-more">
                  {t("learnMore")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Global Presence Map */}
      <section className="py-20 sm:py-28 bg-card" data-testid="section-global-map">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col lg:flex-row items-start gap-12">
            {/* Left: text */}
            <div className="lg:w-80 shrink-0">
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">
                {lang === "en" ? "Global Presence" : "الحضور العالمي"}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold mb-5">
                {lang === "en" ? "Trusted in 30+ Markets" : "موثوق في أكثر من 30 سوقاً"}
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                {lang === "en"
                  ? "Our pharmaceutical products reach patients across the Middle East, Africa, and Central Asia through a trusted network of distributors and regional partners."
                  : "تصل منتجاتنا الدوائية إلى المرضى في الشرق الأوسط وأفريقيا وآسيا الوسطى من خلال شبكة موثوقة من الموزعين والشركاء الإقليميين."}
              </p>

              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { n: markets.length > 0 ? `${markets.length}+` : "29+", labelEn: "Export Markets", labelAr: "سوق تصدير" },
                  { n: "4",    labelEn: "Regions",          labelAr: "مناطق" },
                  { n: "30+",  labelEn: "Years of Export",  labelAr: "عاماً من التصدير" },
                  { n: "100+", labelEn: "Partners",         labelAr: "شريك" },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl bg-primary/5 border border-primary/10 p-4">
                    <p className="text-2xl font-bold text-primary">{s.n}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {lang === "ar" ? s.labelAr : s.labelEn}
                    </p>
                  </div>
                ))}
              </div>

              <Link href={p("markets")}>
                <Button className="gap-2 w-full sm:w-auto" data-testid="button-view-markets">
                  <Globe className="w-4 h-4" />
                  {lang === "en" ? "Explore Our Markets" : "استكشف أسواقنا"}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Right: map */}
            <div className="flex-1 w-full min-w-0">
              <div className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-lg bg-[#EEF2F7]">
                {markets.length > 0 ? (
                  <WorldMap markets={markets} lang={lang as "en" | "ar"} />
                ) : (
                  <div className="h-64 flex items-center justify-center">
                    <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}

                {/* Floating legend */}
                <div className="absolute bottom-3 start-3 flex items-center gap-3 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-sm text-xs text-gray-600">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#8B1A3A] inline-block" />
                    {lang === "en" ? "API Market" : "سوق API"}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#E8ECF0] border border-gray-300 inline-block" />
                    {lang === "en" ? "Other" : "أخرى"}
                  </span>
                </div>
              </div>

              {/* Country flags strip */}
              {markets.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 justify-center">
                  {markets.slice(0, 20).map(m => (
                    <span
                      key={m.id}
                      className="text-xl"
                      title={lang === "ar" ? m.nameAr : m.nameEn}
                      data-testid={`home-flag-${m.isoCode}`}
                    >
                      {m.flag}
                    </span>
                  ))}
                  {markets.length > 20 && (
                    <span className="text-xs text-muted-foreground self-center">
                      +{markets.length - 20} {lang === "en" ? "more" : "أخرى"}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {news && news.length > 0 && (
        <section className="py-20 sm:py-28 bg-white" data-testid="section-news-preview">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex items-center justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3">
                  {lang === "en" ? "Stay Updated" : "ابق على اطلاع"}
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold">{t("news.title")}</h2>
              </div>
              <Link href={p("news")}>
                <Button variant="outline" className="gap-2 hidden sm:inline-flex" data-testid="button-news-all">
                  {t("viewAll")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {news.slice(0, 3).map((article) => (
                <Link key={article.id} href={articleHref(article)}>
                  <Card className="overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow duration-200 h-full" data-testid={`card-news-${article.id}`}>
                    <div className="aspect-video bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden">
                      {article.image ? (
                        <img
                          src={article.image}
                          alt={lang === "ar" && article.titleAr ? article.titleAr : article.titleEn}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FlaskConical className="h-10 w-10 text-primary/30" />
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-muted-foreground mb-2">
                        {article.publishedAt
                          ? new Date(article.publishedAt).toLocaleDateString(lang === "ar" ? "ar-JO" : "en-US", {
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })
                          : ""}
                      </p>
                      <h3 className="font-semibold mb-2 line-clamp-2 group-hover:text-primary transition-colors">
                        {lang === "ar" && article.titleAr ? article.titleAr : article.titleEn}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
            <div className="text-center mt-8 sm:hidden">
              <Link href={p("news")}>
                <Button variant="outline" className="gap-2" data-testid="button-news-all-mobile">
                  {t("viewAll")}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="py-20 sm:py-28 bg-gradient-to-br from-[hsl(348,70%,12%)] to-[hsl(348,60%,20%)]" data-testid="section-cta">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">
            {lang === "en" ? "Partner With Us" : "تعاون معنا"}
          </h2>
          <p className="text-white/70 text-lg mb-10 max-w-2xl mx-auto">
            {lang === "en"
              ? "We are determined to expand our presence worldwide by exploring new business opportunities and forming strategic partnerships."
              : "نحن مصممون على توسيع حضورنا في جميع أنحاء العالم من خلال استكشاف فرص أعمال جديدة وتكوين شراكات استراتيجية."}
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href={p("contact")}>
              <Button size="lg" className="bg-white text-[hsl(348,70%,20%)] font-semibold gap-2" data-testid="button-cta-contact">
                {t("contact.title")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
            <Link href={p("business-development")}>
              <Button size="lg" variant="outline" className="border-white/30 text-white bg-white/10 gap-2" data-testid="button-cta-bd">
                {t("bd.title")}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
