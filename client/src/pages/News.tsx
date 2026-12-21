import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Newspaper, Search, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import Reveal from "@/components/ui/Reveal";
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
          <div className="w-full max-w-sm rounded-md border border-border border-t-4 !border-t-primary bg-white p-8 shadow-[0_28px_54px_-30px_hsl(330_12%_12%/0.55)]" data-testid="news-count">
            <p className="font-display text-6xl font-extrabold leading-none text-ink tabular-nums">{isLoading ? "…" : news.length}</p>
            <p className="mt-3 font-display text-sm font-bold uppercase tracking-[0.12em] text-slate rtl:tracking-normal rtl:text-base">{ar ? "خبر وفعالية" : "stories and events"}</p>
            {years.length > 1 && (
              <p className="mt-6 border-t border-border pt-4 text-sm text-slate">{ar ? `من ${years[years.length - 1]} إلى ${years[0]}` : `From ${years[years.length - 1]} to ${years[0]}`}</p>
            )}
          </div>
        }
      />

      <section className="relative py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* search + year filter */}
          <div className="mb-14 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-md rounded-md border-2 border-border bg-white transition-colors focus-within:border-ink">
              <Search className="pointer-events-none absolute start-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setVisible(PAGE); }}
                placeholder={ar ? "ابحث في الأخبار…" : "Search news…"}
                className="h-12 w-full rounded-md bg-transparent pe-11 ps-12 text-base outline-none placeholder:text-slate"
                data-testid="input-news-search"
              />
              {search && (
                <button onClick={() => setSearch("")} className="absolute end-4 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground" aria-label={ar ? "مسح البحث" : "Clear search"}>
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {years.length > 1 && (
              <div className="-mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={ar ? "تصفية حسب السنة" : "Filter by year"}>
                {[null, ...years].map((y) => {
                  const active = year === y;
                  return (
                    <button
                      key={y ?? "all"}
                      role="tab"
                      aria-selected={active}
                      onClick={() => { setYear(y); setVisible(PAGE); }}
                      className={`relative h-11 shrink-0 px-4 font-display text-sm font-bold transition-colors ${active ? "text-ink" : "text-ink/55 hover:text-ink"}`}
                      data-testid={`filter-year-${y ?? "all"}`}
                    >
                      {active && <motion.span layoutId="year-pill" className="absolute inset-x-2 -bottom-px h-[3px] bg-primary" transition={{ type: "spring", stiffness: 380, damping: 34 }} />}
                      <span className="relative">{y ?? (ar ? "الكل" : "All")}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="space-y-10">
              <Skeleton className="h-[420px] w-full rounded-md" />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 rounded-md" />)}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-24 text-center">
              <Newspaper className="mx-auto mb-4 h-14 w-14 text-ink/20" />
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
                <Reveal index={0}>
                  <NewsCardFeatured article={featured} lang={lang} />
                </Reveal>
              )}
              {shown.length > 0 && (
                <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((article, i) => (
                    <Reveal key={article.id} index={i} className="h-full">
                      <NewsCard article={article} lang={lang} />
                    </Reveal>
                  ))}
                </div>
              )}
              {rest.length > visible && (
                <div className="text-center">
                  <Button variant="outline" onClick={() => setVisible((v) => v + PAGE)} className="h-12 rounded-md border-2 border-ink bg-transparent px-8 font-display font-bold text-ink hover:bg-ink hover:text-white" data-testid="button-news-more">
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
