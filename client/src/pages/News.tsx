import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Newspaper, ArrowRight, ArrowLeft } from "lucide-react";
import type { NewsArticle } from "@shared/schema";

export default function News() {
  const { t, lang } = useI18n();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;
  const { data: news, isLoading } = useQuery<NewsArticle[]>({
    queryKey: ["/api/news"],
  });

  return (
    <div>
      <SEOHead title={lang === "ar" ? "الأخبار" : "News & Updates"} description="Latest news, events, and updates from Amman Pharmaceutical Industries." />
      <PageHero
        title={t("news.title")}
        subtitle={
          lang === "en"
            ? "Stay updated with the latest from Amman Pharmaceutical Industries"
            : "ابق على اطلاع بأحدث أخبار شركة عمّان للصناعات الدوائية"
        } pageKey="news"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {isLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="aspect-video" />
                  <div className="p-5 space-y-3">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : news && news.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {news.map((article) => (
                <Link key={article.id} href={`/news/${article.id}`}>
                  <Card
                    className="overflow-hidden group cursor-pointer hover:shadow-lg transition-shadow duration-200 h-full"
                    data-testid={`card-news-${article.id}`}
                  >
                    <div className="aspect-video bg-gradient-to-br from-primary/10 to-primary/5 overflow-hidden">
                      {article.image ? (
                        <img
                          src={article.image}
                          alt={lang === "ar" && article.titleAr ? article.titleAr : article.titleEn}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          data-testid={`img-news-${article.id}`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Newspaper className="h-10 w-10 text-primary/20" />
                        </div>
                      )}
                    </div>
                    <div className="p-5 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                        <Calendar className="h-3.5 w-3.5" />
                        {article.publishedAt
                          ? new Date(article.publishedAt).toLocaleDateString(
                              lang === "ar" ? "ar-JO" : "en-US",
                              { year: "numeric", month: "long", day: "numeric" }
                            )
                          : ""}
                      </div>
                      <h3 className="font-semibold mb-3 line-clamp-2 group-hover:text-primary transition-colors" data-testid={`text-news-title-${article.id}`}>
                        {lang === "ar" && article.titleAr ? article.titleAr : article.titleEn}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3 flex-1" data-testid={`text-news-summary-${article.id}`}>
                        {lang === "ar" && article.summaryAr ? article.summaryAr : article.summaryEn}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-primary font-medium mt-4">
                        {lang === "en" ? "Read more" : "اقرأ المزيد"}
                        <ArrowIcon className="h-3.5 w-3.5" />
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <Newspaper className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">
                {lang === "en" ? "No news articles yet." : "لا توجد مقالات إخبارية حتى الآن."}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
