import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Newspaper, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import GatheringDrops from "@/components/liquid/GatheringDrops";
import DropReveal from "@/components/liquid/DropReveal";
import { NewsCard, NewsCardFeatured } from "@/components/news/NewsCard";
import type { NewsArticle } from "@shared/schema";

const PAGE = 9;

export default function News() {
  const { t, lang } = useI18n();
  const ar = lang === "ar";
  const [search, setSearch] = useState("");
  const [year, setYear] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);
  const { data: news = [], isLoading } = useQuery<NewsArticle[]>({ queryKey: ["/api/news"] });

  const years = useMemo(() => {
    const set = new Set<string>();
    news.forEach((a) => a.publishedAt && set.add(String(new Date(a.publishedAt).getFullYear())));
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [news]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return news.filter((a) => {
      if (year && (!a.publishedAt || String(new Date(a.publishedAt).getFullYear()) !== year)) return false;
      if (!q) return true;
      return [a.titleEn, a.titleAr, a.summaryEn, a.summaryAr].some((f) => (f || "").toLowerCase().includes(q));
    });
  }, [news, search, year]);

  const [featured, ...rest] = filtered;
  const shown = rest.slice(0, visible);
  const filtersKey = `${search}|${year}`;

  return (
    <div>
      <SEOHead
        title={ar ? "الأخبار والفعاليات | شركة عمان للصناعات الدوائية" : "News & Events | Amman Pharmaceutical Industries"}
        description={ar ? "آخر أخبار وفعاليات شركة عمان للصناعات الدوائية" : "Latest news, events, and updates from Amman Pharmaceutical Industries."}
      />
      <PageHero
        eyebrow={ar ? "الأخبار والفعاليات" : "News & events"}
        title={t("news.title")}
        subtitle={ar ? "ابقَ على اطّلاع بأحدث أخبار شركة عمّان للصناعات الدوائية وفعالياتها ومشاركاتها." : "Stay updated with the latest from Amman Pharmaceutical Industries — events, launches and milestones."}
        pageKey="news"
        aside={
          <GatheringDrops
            count={news.length || 10}
            label={isLoading ? "…" : String(news.length)}
            sublabel={ar ? "خبر وفعالية" : "stories"}
            className="mx-auto w-[70vw] max-w-[320px]"
          />
        }
      />

      <section className="relative py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* search + year filter */}
          <div className="mb-14 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="glass relative w-full max-w-md rounded-full shadow-sm">
              <Search className="pointer-events-none absolute start-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setVisible(PAGE); }}
                placeholder={ar ? "ابحث في الأخبار…" : "Search news…"}
                className="h-12 w-full rounded-full bg-transparent pe-11 ps-12 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/30"
                data-testid="input-news-search"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute end-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground" aria-label={ar ? "مسح البحث" : "Clear search"}>
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {years.length > 1 && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={ar ? "تصفية حسب السنة" : "Filter by year"}>
                {[null, ...years].map((y) => {
                  const active = year === y;
                  return (
                    <button
                      key={y ?? "all"}
                      role="tab"
                      aria-selected={active}
                      onClick={() => { setYear(y); setVisible(PAGE); }}
                      className={`relative h-10 shrink-0 rounded-full px-5 text-sm font-medium transition-colors ${active ? "text-primary-foreground" : "bg-card text-foreground/70 ring-1 ring-card-border hover:text-primary"}`}
                      data-testid={`filter-year-${y ?? "all"}`}
                    >
                      {active && <motion.span layoutId="year-pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
                      <span className="relative">{y ?? (ar ? "الكل" : "All")}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-10">
              <Skeleton className="h-[420px] w-full rounded-[2rem]" />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 rounded-[1.75rem]" />)}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-24 text-center">
              <Newspaper className="mx-auto mb-4 h-14 w-14 text-primary/20" />
              <h3 className="mb-2 text-lg font-semibold">
                {search || year ? (ar ? "لا توجد نتائج" : "No results found") : ar ? "لا توجد مقالات" : "No articles yet"}
              </h3>
              {(search || year) && (
                <button onClick={() => { setSearch(""); setYear(null); }} className="mt-2 text-sm text-primary hover:underline">
                  {ar ? "مسح التصفية" : "Clear filters"}
                </button>
              )}
            </div>
          ) : (
            <div key={filtersKey} className="space-y-14">
              {featured && (
                <DropReveal index={0}>
                  <NewsCardFeatured article={featured} lang={lang} />
                </DropReveal>
              )}
              {shown.length > 0 && (
                <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((article, i) => (
                    <DropReveal key={article.id} index={i} className="h-full">
                      <NewsCard article={article} lang={lang} />
                    </DropReveal>
                  ))}
                </div>
              )}
              {rest.length > visible && (
                <div className="text-center">
                  <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)} className="h-12 rounded-full border-primary/25 px-8" data-testid="button-news-more">
                    {ar ? `عرض المزيد (${rest.length - visible})` : `Show more (${rest.length - visible})`}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
