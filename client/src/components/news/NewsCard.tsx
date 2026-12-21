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
    <div className={`photo-bw relative overflow-hidden bg-mist ${className}`}>
      {article.image ? (
        <img src={article.image} alt={title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-[transform,filter] duration-700 group-hover:scale-[1.05] group-hover:!grayscale-0 group-hover:![filter:none]" data-testid={`img-news-${article.id}`} />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Newspaper className="h-12 w-12 text-ink/20" />
        </div>
      )}
    </div>
  );
}

/** Large featured story. */
export function NewsCardFeatured({ article, lang }: { article: NewsArticle; lang: string }) {
  const { title, summary, content, date } = fields(article, lang);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  return (
    <Link href={articleHref(article, lang)}>
      <article className="card-rise group grid h-full cursor-pointer overflow-hidden rounded-md border border-border bg-white lg:grid-cols-[1.25fr_1fr]" data-testid={`card-news-featured-${article.id}`}>
        <Thumb article={article} title={title} className="min-h-[240px] lg:min-h-[420px]" />
        <div className="flex flex-col justify-center p-7 lg:p-10">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-sm bg-primary px-2.5 py-1 font-display font-bold uppercase tracking-wider text-primary-foreground rtl:tracking-normal">{lang === "ar" ? "أحدث خبر" : "Latest"}</span>
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{date}</span>
            {content && <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{readTime(content)} {lang === "ar" ? "د. قراءة" : "min read"}</span>}
          </div>
          <h2 className="font-display text-2xl font-extrabold leading-snug text-ink transition-colors group-hover:text-primary lg:text-[2rem]" data-testid={`text-featured-title-${article.id}`}>{title}</h2>
          {summary && <p className="mt-4 line-clamp-3 leading-relaxed text-slate">{summary}</p>}
          <span className="mt-7 flex items-center justify-between">
            <span className="link-grow text-ink">{lang === "ar" ? "اقرأ الخبر" : "Read the story"}</span>
            <span className="card-go"><Arrow className="h-4 w-4" /></span>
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
      <article className="card-rise group flex h-full cursor-pointer flex-col overflow-hidden rounded-md border border-border bg-white" data-testid={`card-news-${article.id}`}>
        <div className="relative">
          <Thumb article={article} title={title} className="aspect-[16/10]" />
        </div>
        <div className="flex flex-1 flex-col p-6">
          <p className="mb-3 inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-primary rtl:tracking-normal"><Calendar className="h-3.5 w-3.5" />{date}</p>
          <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug text-ink transition-colors group-hover:text-primary" data-testid={`text-news-title-${article.id}`}>{title}</h3>
          {summary && <p className="mt-2.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate">{summary}</p>}
          <div className="mt-5 flex items-center justify-between text-xs text-muted-foreground">
            {content ? <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{readTime(content)} {lang === "ar" ? "د" : "min"}</span> : <span />}
            <span className="card-go"><Arrow className="h-4 w-4" /></span>
          </div>
        </div>
      </article>
    </Link>
  );
}
