import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { companyMilestones } from "@shared/company-history";

export default function Journey() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead
        title={lang === "ar" ? "مسيرتنا" : "Our Journey"}
        description={lang === "ar"
          ? "مسيرة شركة عمّان للصناعات الدوائية من 1989 إلى 2026: الإنتاج والتصدير والابتكار والاعتمادات والتوسع الإقليمي."
          : "Explore API's journey from 1989 to 2026: production and exports, product innovation, accreditations, and regional manufacturing expansion."}
      />
      <PageHero
        title={t("journey.title")}
        subtitle={
          lang === "en"
            ? "Our Path to Success — Amman Pharma's Journey, 1989–2026"
            : "طريقنا إلى النجاح — مسيرة عمّان فارما من 1989 إلى 2026"
        } pageKey="journey"
      />

      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="relative">
            <div className="absolute top-0 bottom-0 start-[23px] w-0.5 bg-border" />
            <div className="space-y-12">
              {companyMilestones.map((item, i) => (
                <div key={i} className="relative flex gap-6" data-testid={`timeline-item-${i}`}>
                  <div className="relative z-10 shrink-0">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-xs font-bold text-primary-foreground">
                        {item.year.slice(0, 4)}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 pb-8">
                     <p className="text-sm font-semibold text-primary mb-1" data-testid={`text-timeline-period-${i}`}>
                       <bdi dir="ltr">{item.year}</bdi>
                     </p>
                    <h3 className="text-lg font-bold mb-2" data-testid={`text-timeline-title-${i}`}>
                       {item.title[lang]}
                    </h3>
                     <ul className="list-disc ps-5 space-y-2 text-muted-foreground leading-relaxed" data-testid={`text-timeline-desc-${i}`}>
                       {item.points.map((point, index) => <li key={index}>{point[lang]}</li>)}
                     </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
