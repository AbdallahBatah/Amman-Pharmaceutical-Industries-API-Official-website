import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Factory, CheckCircle, Clock, Shield, Globe, Package, Beaker } from "lucide-react";

export default function CMO() {
  const { t, lang } = useI18n();

  const highlights = [
    { icon: Factory, en: "World-class Contract Manufacturing Organization", ar: "منظمة تصنيع تعاقدي عالمية المستوى" },
    { icon: Package, en: "Total production space of around 54,000 square feet", ar: "مساحة إنتاج إجمالية تبلغ حوالي 54,000 قدم مربع" },
    { icon: Shield, en: "US FDA OTC Drug & Medical Device Establishments", ar: "مؤسسات أدوية بدون وصفة وأجهزة طبية معتمدة من FDA" },
    { icon: Globe, en: "100+ products delivered globally", ar: "أكثر من 100 منتج تم تسليمه عالميًا" },
    { icon: Clock, en: "Fast turnaround (8-12 weeks)", ar: "تحول سريع (8-12 أسبوع)" },
    { icon: CheckCircle, en: "Low MOQ (10K units)", ar: "الحد الأدنى للطلب منخفض (10 آلاف وحدة)" },
  ];

  const capabilities = [
    { en: "Sterile Eye Drops", ar: "قطرات العيون المعقمة" },
    { en: "Sterile Eye Ointments", ar: "مراهم العيون المعقمة" },
    { en: "Non-Sterile (Ear, Nose)", ar: "غير معقمة (أذن، أنف)" },
    { en: "Nasal Metered Dose Sprays", ar: "بخاخات الأنف المقننة" },
    { en: "Bag-on-Valve", ar: "صمام على الكيس" },
    { en: "Single Unit Dose", ar: "جرعة وحدة واحدة" },
    { en: "Topical Dermatology", ar: "الأمراض الجلدية الموضعية" },
    { en: "Oral Preparations", ar: "المستحضرات الفموية" },
    { en: "Multidose Preservative Free Eye Drops", ar: "قطرات عيون خالية من المواد الحافظة متعددة الجرعات" },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "التصنيع التعاقدي" : "Contract Manufacturing"} description="Partner with API for contract pharmaceutical manufacturing services with GMP-certified facilities." />
      <PageHero
        title={t("cmo.title")}
        subtitle={
          lang === "en"
            ? "Full turnkey service from formulation to production to packaging"
            : "خدمة متكاملة من التركيبة إلى الإنتاج إلى التعبئة"
        } pageKey="cmo"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
            {highlights.map((h, i) => (
              <Card key={i} className="p-6" data-testid={`card-cmo-highlight-${i}`}>
                <h.icon className="h-8 w-8 text-primary mb-4" />
                <p className="font-medium text-sm">{lang === "ar" ? h.ar : h.en}</p>
              </Card>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <h2 className="text-2xl font-bold mb-6" data-testid="text-capabilities-heading">
                {lang === "en" ? "Manufacturing Capabilities" : "القدرات التصنيعية"}
              </h2>
              <div className="space-y-3">
                {capabilities.map((cap, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-md bg-card border text-sm" data-testid={`item-capability-${i}`}>
                    <Beaker className="h-4 w-4 text-primary shrink-0" />
                    {lang === "ar" ? cap.ar : cap.en}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold mb-6" data-testid="text-why-heading">
                {lang === "en" ? "Why Partner With Us?" : "لماذا تتعاون معنا؟"}
              </h2>
              <div className="space-y-4 text-muted-foreground">
                <p className="leading-relaxed">
                  {lang === "en"
                    ? "Full Turnkey service from formulation to production to packaging. Aseptic manufacturing capabilities for eye drops and ointments."
                    : "خدمة متكاملة من التركيبة إلى الإنتاج إلى التعبئة. قدرات تصنيع معقمة لقطرات ومراهم العيون."}
                </p>
                <p className="leading-relaxed">
                  {lang === "en"
                    ? "Flexible, cost-effective services and competitive pricing. High quality with fast turnaround and excellent project management skills."
                    : "خدمات مرنة وفعالة من حيث التكلفة وأسعار تنافسية. جودة عالية مع تحول سريع ومهارات إدارة مشاريع ممتازة."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
