import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import WorldMap from "@/components/WorldMap";
import { Badge } from "@/components/ui/badge";
import { Globe, MapPin, TrendingUp, Building2 } from "lucide-react";
import type { Market } from "@shared/schema";

const REGION_ORDER = [
  "Middle East & Gulf",
  "Africa",
  "Central Asia & Caucasus",
  "Others",
];

const REGION_LABELS: Record<string, { en: string; ar: string }> = {
  "Middle East & Gulf":       { en: "Middle East & Gulf",       ar: "الشرق الأوسط والخليج" },
  "Africa":                   { en: "Africa",                   ar: "أفريقيا" },
  "Central Asia & Caucasus":  { en: "Central Asia & Caucasus",  ar: "آسيا الوسطى والقوقاز" },
  "Others":                   { en: "Others",                   ar: "أخرى" },
};

export default function Markets() {
  const { lang } = useI18n();
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [activeRegion, setActiveRegion] = useState<string | null>(null);

  const { data: markets = [], isLoading } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
  });

  const byRegion = REGION_ORDER.reduce<Record<string, Market[]>>((acc, r) => {
    acc[r] = markets.filter(m => m.region === r);
    return acc;
  }, {});

  const displayMarkets = activeRegion ? markets.filter(m => m.region === activeRegion) : markets;

  const stats = [
    { icon: Globe,     valueEn: `${markets.length}+`, valueAr: `+${markets.length}`, labelEn: "Export Markets",         labelAr: "سوق تصدير" },
    { icon: MapPin,    valueEn: "4",                  valueAr: "4",                  labelEn: "Regions Covered",        labelAr: "منطقة مغطاة" },
    { icon: TrendingUp,valueEn: "30+",                valueAr: "30+",                labelEn: "Years of Export",        labelAr: "عاماً من التصدير" },
    { icon: Building2, valueEn: "100+",               valueAr: "100+",               labelEn: "Distribution Partners", labelAr: "شريك توزيع" },
  ];

  return (
    <div>
      <SEOHead
        title={lang === "ar" ? "أسواقنا العالمية | API" : "Our Global Markets | Amman Pharmaceutical Industries"}
        description="API exports to 30+ markets across the Middle East, Africa, and Central Asia through an established network of distributors and agents."
      />
      <PageHero
        title={lang === "en" ? "Our Global Markets" : "أسواقنا العالمية"}
        subtitle={
          lang === "en"
            ? "Delivering quality pharmaceuticals to 30+ markets worldwide"
            : "نوصل منتجاتنا الدوائية عالية الجودة إلى أكثر من 30 سوقًا حول العالم"
        } pageKey="markets"
      />

      {/* Stats */}
      <section className="py-14 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={i} className="text-center" data-testid={`stat-markets-${i}`}>
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 mb-3">
                    <Icon className="w-6 h-6 text-primary" />
                  </div>
                  <p className="text-3xl font-bold text-primary mb-1">
                    {lang === "ar" ? s.valueAr : s.valueEn}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {lang === "ar" ? s.labelAr : s.labelEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Map */}
      <section className="py-16 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-foreground mb-2" data-testid="text-map-heading">
              {lang === "en" ? "Interactive Global Presence Map" : "خريطة الانتشار العالمي التفاعلية"}
            </h2>
            <p className="text-muted-foreground text-sm max-w-xl mx-auto">
              {lang === "en"
                ? "Hover over highlighted countries to view regional details. Click to select and learn more."
                : "مرر المؤشر فوق الدول المميزة لعرض التفاصيل. انقر للاختيار ومعرفة المزيد."}
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden border border-gray-200 shadow-xl bg-[#EEF2F7]">
            {isLoading ? (
              <div className="h-[420px] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <WorldMap
                markets={displayMarkets}
                lang={lang as "en" | "ar"}
                onCountryClick={setSelectedMarket}
              />
            )}

            {/* Legend */}
            <div className="absolute bottom-3 start-3 flex items-center gap-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-1.5 shadow-sm text-xs text-gray-600">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#8B1A3A] inline-block" />
                {lang === "en" ? "API Market" : "سوق API"}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#C9A84C] inline-block" />
                {lang === "en" ? "Selected" : "مختار"}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-[#E8ECF0] border border-gray-300 inline-block" />
                {lang === "en" ? "Other" : "أخرى"}
              </span>
            </div>
          </div>

          {/* Selected market detail card */}
          {selectedMarket && (
            <div
              className="mt-4 p-4 rounded-xl border border-primary/20 bg-primary/5 flex items-start gap-4"
              data-testid="selected-market-card"
            >
              <span className="text-4xl leading-none">{selectedMarket.flag}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h3 className="font-bold text-foreground text-lg leading-tight">
                    {lang === "ar" ? selectedMarket.nameAr : selectedMarket.nameEn}
                  </h3>
                  <Badge variant="outline" className="text-xs text-primary border-primary/30">
                    {selectedMarket.isoCode}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  {REGION_LABELS[selectedMarket.region]?.[lang] ?? selectedMarket.region}
                </p>
                {(lang === "ar" ? selectedMarket.officeDetailsAr : selectedMarket.officeDetailsEn) && (
                  <p className="text-sm text-foreground/80 leading-relaxed">
                    {lang === "ar" ? selectedMarket.officeDetailsAr : selectedMarket.officeDetailsEn}
                  </p>
                )}
                {selectedMarket.contactInfo && (
                  <p className="text-sm text-primary font-medium mt-1">{selectedMarket.contactInfo}</p>
                )}
                {!selectedMarket.officeDetailsEn && !selectedMarket.contactInfo && (
                  <p className="text-sm text-muted-foreground italic">
                    {lang === "en" ? "Authorised API distributor" : "موزع API المعتمد"}
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedMarket(null)}
                className="text-muted-foreground hover:text-foreground text-xl leading-none shrink-0 mt-1"
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Region filter + country grid */}
      <section className="py-16 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-bold text-foreground mb-6">
            {lang === "en" ? "Browse by Region" : "تصفح حسب المنطقة"}
          </h2>

          {/* Region tabs */}
          <div className="mb-6 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveRegion(null)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                !activeRegion
                  ? "bg-primary text-white border-primary"
                  : "bg-white text-foreground border-gray-200 hover:border-primary"
              }`}
              data-testid="filter-region-all"
            >
              {lang === "en" ? "All" : "الكل"}
              <span className="ms-1 text-xs opacity-70">({markets.length})</span>
            </button>
            {REGION_ORDER.filter(r => byRegion[r]?.length > 0).map(r => (
              <button
                key={r}
                onClick={() => setActiveRegion(activeRegion === r ? null : r)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  activeRegion === r
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-foreground border-gray-200 hover:border-primary"
                }`}
                data-testid={`filter-region-${r.toLowerCase().replace(/[\s&]+/g, "-")}`}
              >
                {REGION_LABELS[r]?.[lang] ?? r}
                <span className="ms-1 text-xs opacity-70">({byRegion[r]?.length ?? 0})</span>
              </button>
            ))}
          </div>

          {/* Country grid */}
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3"
            data-testid="markets-grid"
          >
            {displayMarkets.map((market) => (
              <button
                key={market.id}
                onClick={() => setSelectedMarket(market)}
                className={`group flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all ${
                  selectedMarket?.id === market.id
                    ? "border-primary/60 bg-primary/8 shadow"
                    : "border-transparent bg-white hover:border-primary/30 hover:shadow-sm"
                }`}
                data-testid={`market-card-${market.isoCode}`}
              >
                <span className="text-3xl">{market.flag}</span>
                <span className="text-xs font-medium text-foreground leading-tight line-clamp-2">
                  {lang === "ar" ? market.nameAr : market.nameEn}
                </span>
                <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 text-primary border-primary/30">
                  {market.isoCode}
                </Badge>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Regional breakdown cards */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-xl font-bold text-foreground mb-8">
            {lang === "en" ? "Markets by Region" : "الأسواق حسب المنطقة"}
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {REGION_ORDER.filter(r => byRegion[r]?.length > 0).map(r => {
              const regionMarkets = byRegion[r] ?? [];
              return (
                <div key={r} className="rounded-xl border overflow-hidden shadow-sm" data-testid={`region-card-${r.toLowerCase().replace(/[\s&]+/g, "-")}`}>
                  <div className="bg-primary px-4 py-3">
                    <h3 className="text-white font-semibold text-sm">
                      {REGION_LABELS[r]?.[lang] ?? r}
                    </h3>
                    <p className="text-white/70 text-xs mt-0.5">
                      {regionMarkets.length} {lang === "en" ? "markets" : "سوق"}
                    </p>
                  </div>
                  <div className="p-3 space-y-0.5 bg-muted/10">
                    {regionMarkets.map(m => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setSelectedMarket(m);
                          setActiveRegion(null);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="w-full flex items-center gap-2 text-start hover:bg-primary/5 rounded-lg px-2 py-1.5 transition-colors"
                        data-testid={`region-market-${m.isoCode}`}
                      >
                        <span className="text-lg shrink-0 leading-none">{m.flag}</span>
                        <span className="text-xs text-foreground/80 truncate">
                          {lang === "ar" ? m.nameAr : m.nameEn}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-primary text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <Globe className="w-12 h-12 mx-auto mb-4 opacity-80" />
          <h2 className="text-3xl font-bold mb-4" data-testid="text-markets-cta-heading">
            {lang === "en" ? "Interested in Distributing API Products?" : "هل تودّ توزيع منتجات API؟"}
          </h2>
          <p className="text-white/80 mb-8 text-lg leading-relaxed max-w-2xl mx-auto">
            {lang === "en"
              ? "We are always open to expanding our global network. Contact our business development team to explore partnership opportunities in your region."
              : "نحن دائماً منفتحون على توسيع شبكتنا العالمية. تواصل مع فريق تطوير الأعمال لدينا لاستكشاف فرص الشراكة في منطقتك."}
          </p>
          <a
            href={localePath("contact", lang)}
            className="inline-flex items-center gap-2 bg-white text-primary font-semibold px-8 py-3 rounded-full hover:bg-gray-100 transition-colors"
            data-testid="link-markets-contact"
          >
            {lang === "en" ? "Get in Touch" : "تواصل معنا"}
          </a>
        </div>
      </section>
    </div>
  );
}
