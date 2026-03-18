import { useRoute, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, ArrowLeft, ArrowRight, Newspaper } from "lucide-react";
import type { NewsArticle } from "@shared/schema";

function formatMarkdown(text: string): string {
  return text
    .replace(/^#{1,3}\s+(.+)$/gm, "<strong>$1</strong>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\\_/g, "_")
    .replace(/\\#/g, "#")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br/>");
}

export default function NewsDetail() {
  const { t, lang } = useI18n();
  const [, params] = useRoute("/news/:id");
  const BackIcon = lang === "ar" ? ArrowRight : ArrowLeft;

  const { data: article, isLoading, error } = useQuery<NewsArticle>({
    queryKey: ["/api/news", params?.id],
    enabled: !!params?.id,
  });

  const { data: allNews = [] } = useQuery<NewsArticle[]>({
    queryKey: ["/api/news"],
  });

  const related = allNews.filter((a) => a.id !== params?.id).slice(0, 3);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="aspect-video w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <Newspaper className="h-16 w-16 text-muted-foreground/20 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-2">
          {lang === "en" ? "Article not found" : "المقال غير موجود"}
        </h2>
        <Link href="/news">
          <Button variant="outline" className="mt-4 gap-2">
            <BackIcon className="h-4 w-4" />
            {lang === "en" ? "Back to News" : "العودة إلى الأخبار"}
          </Button>
        </Link>
      </div>
    );
  }

  const title = lang === "ar" && article.titleAr ? article.titleAr : article.titleEn;
  const content = lang === "ar" && article.contentAr ? article.contentAr : article.contentEn;
  const summary = lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn;

  return (
    <div>
      <SEOHead
        title={`${title} | API News`}
        description={summary || ""}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <Link href="/news">
          <Button variant="ghost" className="gap-2 mb-8 -ml-2 text-muted-foreground hover:text-foreground" data-testid="button-back-news">
            <BackIcon className="h-4 w-4" />
            {lang === "en" ? "All News" : "جميع الأخبار"}
          </Button>
        </Link>

        <article>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
            <Calendar className="h-4 w-4" />
            {article.publishedAt
              ? new Date(article.publishedAt).toLocaleDateString(
                  lang === "ar" ? "ar-JO" : "en-US",
                  { year: "numeric", month: "long", day: "numeric" }
                )
              : ""}
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold leading-tight mb-6" data-testid="text-article-title">
            {title}
          </h1>

          {article.image && (
            <div className="aspect-video w-full overflow-hidden rounded-xl mb-8 bg-muted">
              <img
                src={article.image}
                alt={title}
                className="w-full h-full object-cover"
                data-testid="img-article-hero"
              />
            </div>
          )}

          {content ? (
            <div
              className="prose prose-lg max-w-none text-foreground leading-relaxed space-y-4"
              data-testid="text-article-content"
              dangerouslySetInnerHTML={{
                __html: `<p>${formatMarkdown(content)}</p>`,
              }}
            />
          ) : summary ? (
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="text-article-summary">
              {summary}
            </p>
          ) : null}
        </article>

        {related.length > 0 && (
          <section className="mt-16 pt-10 border-t">
            <h2 className="text-xl font-bold mb-6">
              {lang === "en" ? "More News" : "أخبار أخرى"}
            </h2>
            <div className="grid sm:grid-cols-3 gap-5">
              {related.map((a) => (
                <Link key={a.id} href={`/news/${a.id}`}>
                  <div className="group cursor-pointer rounded-xl overflow-hidden border bg-card hover:shadow-md transition-shadow" data-testid={`card-related-news-${a.id}`}>
                    <div className="aspect-video bg-muted overflow-hidden">
                      {a.image ? (
                        <img
                          src={a.image}
                          alt={lang === "ar" && a.titleAr ? a.titleAr : a.titleEn}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                          <Newspaper className="h-8 w-8 text-primary/20" />
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-muted-foreground mb-2">
                        {a.publishedAt
                          ? new Date(a.publishedAt).toLocaleDateString(
                              lang === "ar" ? "ar-JO" : "en-US",
                              { month: "short", day: "numeric", year: "numeric" }
                            )
                          : ""}
                      </p>
                      <h3 className="text-sm font-semibold line-clamp-2 group-hover:text-primary transition-colors">
                        {lang === "ar" && a.titleAr ? a.titleAr : a.titleEn}
                      </h3>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
