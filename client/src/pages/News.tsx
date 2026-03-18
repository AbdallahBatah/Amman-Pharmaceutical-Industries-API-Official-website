import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import PageHero from "@/components/ui/PageHero";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Search, Newspaper, ArrowRight, ArrowLeft, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import type { NewsArticle } from "@shared/schema";

function readTime(text: string): number {
  const words = (text || "").split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

function formatDate(dateStr: string | null | undefined, locale: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}

function articleHref(article: NewsArticle, lang: string) {
  if (lang === "ar") return localePath("news", "ar", article.slugAr || String(article.id));
  return localePath("news", "en", article.slugEn || String(article.id));
}

function NewsCardFeatured({ article, lang }: { article: NewsArticle; lang: string }) {
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;
  const title = lang === "ar" && article.titleAr ? article.titleAr : article.titleEn;
  const summary = lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn;
  const content = lang === "ar" && article.contentAr ? article.contentAr : article.contentEn;

  return (
    <Link href={articleHref(article, lang)}>
      <article
        className="group relative overflow-hidden rounded-2xl bg-card border border-border/50 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer lg:grid lg:grid-cols-2 min-h-[400px]"
        data-testid={`card-news-featured-${article.id}`}
      >
        <div className="relative overflow-hidden bg-gradient-to-br from-primary/20 to-primary/5 lg:min-h-[400px] min-h-[240px]">
          {article.image ? (
            <img
              src={article.image}
              alt={title}
              className="w-full h-full object-cover absolute inset-0 group-hover:scale-105 transition-transform duration-500"
              data-testid={`img-news-featured-${article.id}`}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5">
              <Newspaper className="h-16 w-16 text-primary/20" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent lg:hidden" />
          <div className="absolute top-4 start-4">
            <span className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1.5 rounded-full uppercase tracking-wide shadow">
              {lang === "ar" ? "مميز" : "Featured"}
            </span>
          </div>
        </div>
        <div className="flex flex-col justify-center p-7 lg:p-10">
          <div className="flex items-center gap-3 text-xs text-muted-foreground mb-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(article.publishedAt?.toString(), lang === "ar" ? "ar-JO" : "en-US")}
            </span>
            {content && (
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {readTime(content)} {lang === "ar" ? "د. قراءة" : "min read"}
              </span>
            )}
          </div>
          <h2 className="text-2xl lg:text-3xl font-bold leading-tight mb-4 group-hover:text-primary transition-colors" data-testid={`text-featured-title-${article.id}`}>
            {title}
          </h2>
          {summary && (
            <p className="text-muted-foreground leading-relaxed line-clamp-3 mb-6" data-testid={`text-featured-summary-${article.id}`}>
              {summary}
            </p>
          )}
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary group-hover:gap-3 transition-all">
            {lang === "ar" ? "اقرأ المقال" : "Read Article"}
            <ArrowIcon className="h-4 w-4" />
          </span>
        </div>
      </article>
    </Link>
  );
}

function NewsCardLarge({ article, lang }: { article: NewsArticle; lang: string }) {
  const title = lang === "ar" && article.titleAr ? article.titleAr : article.titleEn;
  const summary = lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn;
  const content = lang === "ar" && article.contentAr ? article.contentAr : article.contentEn;

  return (
    <Link href={articleHref(article, lang)}>
      <article
        className="group overflow-hidden rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col h-full"
        data-testid={`card-news-${article.id}`}
      >
        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5">
          {article.image ? (
            <img
              src={article.image}
              alt={title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              data-testid={`img-news-${article.id}`}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Newspaper className="h-10 w-10 text-primary/20" />
            </div>
          )}
        </div>
        <div className="flex flex-col flex-1 p-5">
          <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatDate(article.publishedAt?.toString(), lang === "ar" ? "ar-JO" : "en-US")}
            </span>
            {content && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {readTime(content)} {lang === "ar" ? "د" : "min"}
              </span>
            )}
          </div>
          <h3 className="font-bold text-lg leading-snug mb-2 line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-news-title-${article.id}`}>
            {title}
          </h3>
          {summary && (
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 flex-1" data-testid={`text-news-summary-${article.id}`}>
              {summary}
            </p>
          )}
        </div>
      </article>
    </Link>
  );
}

function NewsCardCompact({ article, lang }: { article: NewsArticle; lang: string }) {
  const title = lang === "ar" && article.titleAr ? article.titleAr : article.titleEn;
  const summary = lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn;

  return (
    <Link href={articleHref(article, lang)}>
      <article
        className="group flex gap-4 p-4 rounded-xl bg-card border border-border/50 hover:shadow-md hover:border-primary/20 transition-all duration-200 cursor-pointer"
        data-testid={`card-news-compact-${article.id}`}
      >
        <div className="flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden bg-gradient-to-br from-primary/10 to-primary/5">
          {article.image ? (
            <img src={article.image} alt={title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Newspaper className="h-6 w-6 text-primary/20" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground mb-1.5">
            {formatDate(article.publishedAt?.toString(), lang === "ar" ? "ar-JO" : "en-US")}
          </p>
          <h3 className="font-semibold text-sm leading-snug line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-news-compact-title-${article.id}`}>
            {title}
          </h3>
          {summary && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{summary}</p>
          )}
        </div>
      </article>
    </Link>
  );
}

export default function News() {
  const { t, lang } = useI18n();
  const [search, setSearch] = useState("");
  const { data: news = [], isLoading } = useQuery<NewsArticle[]>({ queryKey: ["/api/news"] });

  const filtered = useMemo(() => {
    if (!search.trim()) return news;
    const q = search.toLowerCase();
    return news.filter((a) => {
      const titleEn = (a.titleEn || "").toLowerCase();
      const titleAr = (a.titleAr || "").toLowerCase();
      const sumEn = (a.summaryEn || "").toLowerCase();
      const sumAr = (a.summaryAr || "").toLowerCase();
      return titleEn.includes(q) || titleAr.includes(q) || sumEn.includes(q) || sumAr.includes(q);
    });
  }, [news, search]);

  const [featured, article2, article3, ...rest] = filtered;

  return (
    <div>
      <SEOHead
        title={lang === "ar" ? "الأخبار والفعاليات | شركة عمان للصناعات الدوائية" : "News & Events | Amman Pharmaceutical Industries"}
        description={lang === "ar" ? "آخر أخبار وفعاليات شركة عمان للصناعات الدوائية" : "Latest news, events, and updates from Amman Pharmaceutical Industries."}
      />
      <PageHero
        title={t("news.title")}
        subtitle={lang === "en" ? "Stay updated with the latest from Amman Pharmaceutical Industries" : "ابق على اطلاع بأحدث أخبار شركة عمّان للصناعات الدوائية"}
        pageKey="news"
      />

      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">

          <div className="mb-10 max-w-md">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === "ar" ? "ابحث في الأخبار..." : "Search news..."}
                className="ps-10"
                data-testid="input-news-search"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-8">
              <Skeleton className="w-full h-[400px] rounded-2xl" />
              <div className="grid sm:grid-cols-2 gap-6">
                <Skeleton className="h-64 rounded-xl" />
                <Skeleton className="h-64 rounded-xl" />
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24">
              <Newspaper className="h-14 w-14 text-muted-foreground/20 mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {search ? (lang === "ar" ? "لا توجد نتائج" : "No results found") : (lang === "ar" ? "لا توجد مقالات" : "No articles yet")}
              </h3>
              {search && (
                <button onClick={() => setSearch("")} className="text-sm text-primary hover:underline mt-2">
                  {lang === "ar" ? "مسح البحث" : "Clear search"}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-8">
              {featured && <NewsCardFeatured article={featured} lang={lang} />}

              {(article2 || article3) && (
                <div className="grid sm:grid-cols-2 gap-6">
                  {article2 && <NewsCardLarge article={article2} lang={lang} />}
                  {article3 && <NewsCardLarge article={article3} lang={lang} />}
                </div>
              )}

              {rest.length > 0 && (
                <>
                  <div className="flex items-center gap-4 pt-2">
                    <div className="h-px flex-1 bg-border" />
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider px-2">
                      {lang === "ar" ? "المزيد من الأخبار" : "More News"}
                    </h2>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {rest.map((article) => (
                      <NewsCardCompact key={article.id} article={article} lang={lang} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
