import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, ArrowLeft, ArrowRight, Newspaper, Clock, Share2, ExternalLink } from "lucide-react";
import type { NewsArticle } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

function readTime(text: string): number {
  const words = (text || "").split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

function formatDate(dateStr: string | null | undefined, locale: string): string {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}

function renderContent(text: string): string {
  return text
    .replace(/^#{1,3}\s+(.+)$/gm, "<strong class='block text-lg font-bold mt-6 mb-2'>$1</strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\\_/g, "_")
    .replace(/\\#/g, "#")
    .replace(/\n\n+/g, "</p><p class='mb-4'>")
    .replace(/\n/g, "<br/>");
}

export default function NewsDetail() {
  const { lang } = useI18n();
  const { toast } = useToast();

  const [, paramsEn] = useRoute("/en/news/:id");
  const [, paramsAr] = useRoute("/ar/الأخبار/:id");
  const params = paramsEn || paramsAr;

  const BackIcon = lang === "ar" ? ArrowRight : ArrowLeft;
  const newsHref = localePath("news", lang);

  const { data: article, isLoading, error } = useQuery<NewsArticle>({
    queryKey: ["/api/news", params?.id],
    enabled: !!params?.id,
  });

  const { data: allNews = [] } = useQuery<NewsArticle[]>({ queryKey: ["/api/news"] });

  const related = allNews
    .filter((a) => a.id !== article?.id)
    .slice(0, 3);

  function handleShare() {
    if (navigator.share) {
      navigator.share({ title: title || "", url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href).then(() => {
        toast({ title: lang === "ar" ? "تم نسخ الرابط" : "Link copied!" });
      });
    }
  }

  const title = lang === "ar" && article?.titleAr ? article.titleAr : article?.titleEn ?? "";
  const content = lang === "ar" && article?.contentAr ? article.contentAr : article?.contentEn ?? "";
  const summary = lang === "ar" && article?.summaryAr ? article.summaryAr : article?.summaryEn ?? "";
  const slugEn = article?.slugEn || String(article?.id) || "";
  const slugAr = article?.slugAr || String(article?.id) || "";
  const canonical = lang === "ar"
    ? `/ar/الأخبار/${encodeURIComponent(slugAr)}`
    : `/en/news/${slugEn}`;
  const altLang = lang === "ar"
    ? `/en/news/${slugEn}`
    : `/ar/الأخبار/${encodeURIComponent(slugAr)}`;

  function articleHref(a: NewsArticle) {
    if (lang === "ar") {
      return localePath("news", "ar", encodeURIComponent(a.slugAr || String(a.id)));
    }
    return localePath("news", "en", a.slugEn || String(a.id));
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="aspect-video w-full rounded-2xl" />
        <div className="space-y-3 mt-8">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-4 w-full" />)}
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-24 text-center">
        <Newspaper className="h-16 w-16 text-muted-foreground/20 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">{lang === "en" ? "Article not found" : "المقال غير موجود"}</h2>
        <Link href={newsHref}>
          <Button variant="outline" className="mt-4 gap-2">
            <BackIcon className="h-4 w-4" />
            {lang === "en" ? "Back to News" : "العودة إلى الأخبار"}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div>
      <SEOHead
        title={`${title} | API News`}
        description={summary || ""}
        canonical={canonical}
        alternates={[{ hreflang: lang === "ar" ? "en" : "ar", href: altLang }]}
      />

      {article.image && (
        <div className="relative w-full h-64 sm:h-80 lg:h-[440px] overflow-hidden bg-muted">
          <img
            src={article.image}
            alt={title}
            className="w-full h-full object-cover"
            data-testid="img-article-hero"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className={`${article.image ? "-mt-20 relative z-10" : "pt-12"}`}>
          <Link href={newsHref}>
            <Button
              variant="ghost"
              size="sm"
              className="gap-2 mb-6 text-muted-foreground hover:text-foreground bg-background/80 backdrop-blur-sm border border-border/50 rounded-full px-4"
              data-testid="button-back-news"
            >
              <BackIcon className="h-3.5 w-3.5" />
              {lang === "en" ? "All News" : "جميع الأخبار"}
            </Button>
          </Link>

          <article className="bg-background rounded-2xl p-6 sm:p-10 shadow-sm border border-border/50">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground mb-5">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                {formatDate(article.publishedAt?.toString(), lang === "ar" ? "ar-JO" : "en-US")}
              </span>
              {content && (
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {readTime(content)} {lang === "ar" ? "دقائق قراءة" : "min read"}
                </span>
              )}
              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 ms-auto text-muted-foreground hover:text-primary transition-colors"
                data-testid="button-share"
              >
                <Share2 className="h-4 w-4" />
                {lang === "ar" ? "مشاركة" : "Share"}
              </button>
            </div>

            <h1
              className="text-3xl sm:text-4xl font-bold leading-tight mb-6"
              data-testid="text-article-title"
            >
              {title}
            </h1>

            {summary && !content && (
              <p className="text-lg text-muted-foreground leading-relaxed mb-6 pb-6 border-b border-border/50" data-testid="text-article-summary">
                {summary}
              </p>
            )}

            {content && (
              <div
                className="prose prose-lg max-w-none leading-relaxed text-foreground/90"
                data-testid="text-article-content"
                dir={lang === "ar" ? "rtl" : "ltr"}
                dangerouslySetInnerHTML={{
                  __html: `<p class='mb-4'>${renderContent(content)}</p>`,
                }}
              />
            )}

            <div className="mt-8 pt-6 border-t border-border/50 flex items-center justify-between flex-wrap gap-4">
              <Link href={newsHref}>
                <Button variant="outline" className="gap-2 rounded-full" data-testid="button-back-bottom">
                  <BackIcon className="h-4 w-4" />
                  {lang === "en" ? "All News" : "جميع الأخبار"}
                </Button>
              </Link>
              <a
                href={canonical}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-canonical"
              >
                <ExternalLink className="h-3 w-3" />
                {lang === "ar" ? "رابط المقال" : "Article link"}
              </a>
            </div>
          </article>
        </div>

        {related.length > 0 && (
          <section className="mt-12 pb-16">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
              <span className="h-5 w-1 bg-primary rounded-full inline-block" />
              {lang === "en" ? "More News" : "أخبار أخرى"}
            </h2>
            <div className="grid sm:grid-cols-3 gap-5">
              {related.map((a) => {
                const aTitle = lang === "ar" && a.titleAr ? a.titleAr : a.titleEn;
                return (
                  <Link key={a.id} href={articleHref(a)}>
                    <div className="group cursor-pointer rounded-xl overflow-hidden border border-border/50 bg-card hover:shadow-md transition-all duration-200" data-testid={`card-related-${a.id}`}>
                      <div className="aspect-video bg-muted overflow-hidden">
                        {a.image ? (
                          <img src={a.image} alt={aTitle} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                            <Newspaper className="h-8 w-8 text-primary/20" />
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <p className="text-xs text-muted-foreground mb-2">
                          {formatDate(a.publishedAt?.toString(), lang === "ar" ? "ar-JO" : "en-US")}
                        </p>
                        <h3 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">{aTitle}</h3>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
