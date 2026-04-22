import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import { useQuery } from "@tanstack/react-query";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { GraduationCap } from "lucide-react";
import type { Leader } from "@shared/schema";

const UNIVERSITY_LOGOS: Record<string, string> = {
  "university of gloucestershire": "/uni-gloucestershire-logo.png",
};

export default function Leadership() {
  const { t, lang } = useI18n();
  const { data: leaders, isLoading } = useQuery<Leader[]>({
    queryKey: ["/api/leaders"],
  });

  return (
    <div>
      <SEOHead title={lang === "ar" ? "القيادة" : "Leadership"} description="Meet the experienced leadership team driving Amman Pharmaceutical Industries' growth and innovation." />
      <PageHero
        title={t("leadership.title")}
        subtitle={
          lang === "en"
            ? "Meet the team driving pharmaceutical innovation across the MENA region"
            : "تعرف على الفريق الذي يقود الابتكار الدوائي في منطقة الشرق الأوسط وشمال أفريقيا"
        } pageKey="leadership"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {isLoading ? (
            <div className="grid sm:grid-cols-2 gap-8">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="p-8">
                  <div className="flex items-start gap-6">
                    <Skeleton className="h-20 w-20 rounded-full shrink-0" />
                    <div className="space-y-3 flex-1">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-8">
              {leaders?.map((leader) => (
                <Card key={leader.id} className="p-8" data-testid={`card-leader-${leader.id}`}>
                  <div className="flex flex-col sm:flex-row items-start gap-6">
                    <Avatar className="h-20 w-20 shrink-0 text-xl">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold">
                        {(lang === "ar" ? leader.nameAr : leader.nameEn)
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="text-lg font-bold mb-1" data-testid={`text-leader-name-${leader.id}`}>
                        {lang === "ar" ? leader.nameAr : leader.nameEn}
                      </h3>
                      <p className="text-sm text-primary font-medium mb-3" data-testid={`text-leader-title-${leader.id}`}>
                        {lang === "ar" ? leader.titleAr : leader.titleEn}
                      </p>
                      <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`text-leader-bio-${leader.id}`}>
                        {lang === "ar" ? leader.bioAr : leader.bioEn}
                      </p>
                      {leader.qualificationsEn && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                            {lang === "en" ? "Qualifications" : "المؤهلات"}
                          </p>
                          <ul className="space-y-2">
                            {(lang === "ar" ? leader.qualificationsAr : leader.qualificationsEn)
                              ?.split("|")
                              .map((q, i) => {
                                const text = q.trim();
                                const lowerText = text.toLowerCase();
                                const uniKey = Object.keys(UNIVERSITY_LOGOS).find(k => lowerText.includes(k));
                                const logoSrc = uniKey ? UNIVERSITY_LOGOS[uniKey] : null;
                                return (
                                  <li key={i} className={uniKey ? "flex items-start gap-2 bg-muted/40 rounded-md p-2" : "flex items-start gap-2"}>
                                    {uniKey ? (
                                      logoSrc ? (
                                        <img src={logoSrc} alt="University logo" className="h-5 w-auto mt-0.5 shrink-0" />
                                      ) : (
                                        <GraduationCap className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                                      )
                                    ) : (
                                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary/50 shrink-0" />
                                    )}
                                    <span className={`text-xs leading-relaxed ${uniKey ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                                      {text}
                                    </span>
                                  </li>
                                );
                              })}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
