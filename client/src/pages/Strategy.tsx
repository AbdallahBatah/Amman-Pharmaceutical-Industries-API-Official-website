import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Eye, Target, Lightbulb, TrendingUp, Users, Handshake, Settings, Globe } from "lucide-react";

const strategicObjectives = {
  en: [
    "Improving people's well-being through our current product portfolio and by launching new innovative products.",
    "Strengthening our global presence while sustaining high growth rates across our current markets.",
    "Ensuring value is created, maintained, and improved for the company's stakeholders.",
    "Managing our operations in an effective and efficient manner through applying the highest quality standards.",
    "Implementing continuous improvement techniques to solidify our quality, speed, flexibility, dependability, and cost-efficiency.",
    "Building and maintaining a healthy work environment that attracts, develops, motivates and retains high quality caliber.",
    "Developing strong customer relations and long term strategic partnerships.",
  ],
  ar: [
    "تحسين رفاهية الناس من خلال محفظة منتجاتنا الحالية وإطلاق منتجات مبتكرة جديدة.",
    "تعزيز حضورنا العالمي مع الحفاظ على معدلات نمو عالية في أسواقنا الحالية.",
    "ضمان خلق القيمة والحفاظ عليها وتحسينها لأصحاب المصلحة في الشركة.",
    "إدارة عملياتنا بطريقة فعالة وكفؤة من خلال تطبيق أعلى معايير الجودة.",
    "تنفيذ تقنيات التحسين المستمر لتعزيز الجودة والسرعة والمرونة والاعتمادية والكفاءة.",
    "بناء والحفاظ على بيئة عمل صحية تجذب وتطور وتحفز وتحتفظ بالكفاءات العالية.",
    "تطوير علاقات قوية مع العملاء وشراكات استراتيجية طويلة الأمد.",
  ],
};

const valueProposition = {
  en: [
    "Over 40 years of regional and international experience in the pharmaceutical industry.",
    "Niche, Diversified, & Differentiated Product Portfolio.",
    "Proven Pharmaceutical Methodologies & Processes for Sterile & Non-Sterile Manufacturing.",
    "Production Excellence & High Quality.",
    "Progressive New Product Pipeline.",
    "Intellectual Property & Valuable Know-How.",
    "Proactive local and regional sales & marketing operations.",
    "Focused Customer Satisfaction.",
  ],
  ar: [
    "أكثر من 40 عامًا من الخبرة الإقليمية والدولية في صناعة الأدوية.",
    "محفظة منتجات متخصصة ومتنوعة ومتميزة.",
    "منهجيات وعمليات دوائية مثبتة للتصنيع المعقم وغير المعقم.",
    "التميز في الإنتاج والجودة العالية.",
    "خط أنابيب منتجات جديدة تقدمي.",
    "الملكية الفكرية والمعرفة القيمة.",
    "عمليات مبيعات وتسويق محلية وإقليمية استباقية.",
    "التركيز على رضا العملاء.",
  ],
};

const icons = [Target, Globe, TrendingUp, Settings, Lightbulb, Users, Handshake];

export default function Strategy() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead title={lang === "ar" ? "استراتيجيتنا" : "Our Strategy"} description="Discover API's strategic vision for pharmaceutical excellence, innovation, and expanding healthcare access across the MENA region." />
      <PageHero title={t("strategy.title")} pageKey="strategy" />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="p-8 bg-gradient-to-br from-primary/5 to-transparent border-primary/10" data-testid="card-vision">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                  <Eye className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">{t("strategy.vision.title")}</h2>
              </div>
              <p className="text-muted-foreground leading-relaxed">{t("strategy.vision.desc")}</p>
            </Card>

            <Card className="p-8 bg-gradient-to-br from-primary/5 to-transparent border-primary/10" data-testid="card-mission">
              <div className="flex items-center gap-3 mb-6">
                <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                  <Target className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-2xl font-bold">{t("strategy.mission.title")}</h2>
              </div>
              <p className="text-muted-foreground leading-relaxed">{t("strategy.mission.desc")}</p>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold mb-10" data-testid="text-objectives-heading">
            {lang === "en" ? "Strategic Objectives" : "الأهداف الاستراتيجية"}
          </h2>
          <div className="space-y-4">
            {strategicObjectives[lang].map((obj, i) => {
              const Icon = icons[i];
              return (
                <div key={i} className="flex items-start gap-4 p-4 rounded-md bg-background" data-testid={`item-objective-${i}`}>
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <p className="text-muted-foreground leading-relaxed pt-2">{obj}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold mb-10" data-testid="text-value-prop-heading">
            {lang === "en" ? "Value Proposition" : "عرض القيمة"}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {valueProposition[lang].map((item, i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-4 rounded-md bg-card border"
                data-testid={`item-value-prop-${i}`}
              >
                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-primary">{i + 1}</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
