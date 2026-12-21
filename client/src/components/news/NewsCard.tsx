import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Calendar, Clock, Newspaper } from "lucide-react";
import { localePath } from "@/lib/routes";
import type { NewsArticle } from "@shared/schema";

export function readTime(text: string): number {
  const words = (text || "").split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export function formatDate(dateStr: string | null | undefined, lang: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(lang === "ar" ? "ar-JO" : "en-US", { year: "numeric", month: "long", day: "numeric" });
}

export function articleHref(article: NewsArticle, lang: string) {
  if (lang === "ar") return localePath("news", "ar", article.slugAr || String(article.id));
  return localePath("news", "en", article.slugEn || String(article.id));
}

function fields(article: NewsArticle, lang: string) {
  const ar = lang === "ar";
  return {
    title: ar && article.titleAr ? article.titleAr : article.titleEn,
    summary: ar && article.summaryAr ? article.summaryAr : article.summaryEn,
    content: ar && article.contentAr ? article.contentAr : article.contentEn,
    date: formatDate(article.publishedAt?.toString(), lang),
  };
}

function Thumb({ article, title, className = "" }: { article: NewsArticle; title: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-blush ${className}`}>
      {article.image ? (
        <img src={article.image} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]" data-testid={`img-news-${article.id}`} />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Newspaper className="h-12 w-12 text-primary/25" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-wine/45 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    </div>
  );
}

/** Large featured story. */
export function NewsCardFeatured({ article, lang }: { article: NewsArticle; lang: string }) {
  const { title, summary, content, date } = fields(article, lang);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <Link href={articleHref(article, lang)}>
      <article className="group grid h-full cursor-pointer overflow-hidden rounded-[2rem] border border-card-border bg-card shadow-md transition-shadow duration-500 hover:shadow-xl lg:grid-cols-[1.25fr_1fr]" data-testid={`card-news-featured-${article.id}`}>
        <Thumb article={article} title={title} className="min-h-[240px] lg:min-h-[420px]" />
        <div className="flex flex-col justify-center p-7 lg:p-10">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground">{lang === "ar" ? "أحدث خبر" : "Latest"}</span>
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{date}</span>
            {content && <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{readTime(content)} {lang === "ar" ? "د. قراءة" : "min read"}</span>}
          </div>
          <h2 className="text-2xl font-semibold leading-snug text-wine transition-colors group-hover:text-primary lg:text-3xl" data-testid={`text-featured-title-${article.id}`}>{title}</h2>
          {summary && <p className="mt-4 line-clamp-3 leading-relaxed text-muted-foreground">{summary}</p>}
          <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-all group-hover:gap-3">
            {lang === "ar" ? "اقرأ الخبر" : "Read the story"}
            <Arrow className="h-4 w-4" />
          </span>
        </div>
      </article>
    </Link>
  );
}

/** Standard card for grids. */
export function NewsCard({ article, lang }: { article: NewsArticle; lang: string }) {
  const { title, summary, content, date } = fields(article, lang);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <Link href={articleHref(article, lang)}>
      <article className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[1.75rem] border border-card-border bg-card shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-xl" data-testid={`card-news-${article.id}`}>
        <div className="relative">
          <Thumb article={article} title={title} className="aspect-[16/10]" />
          <span className="glass absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-wine">
            <Calendar className="h-3 w-3" />
            {date}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-6">
          <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-wine transition-colors group-hover:text-primary" data-testid={`text-news-title-${article.id}`}>{title}</h3>
          {summary && <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">{summary}</p>}
          <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
            {content ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{readTime(content)} {lang === "ar" ? "د" : "min"}</span> : <span />}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-primary transition-all duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
              <Arrow className="h-4 w-4" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
