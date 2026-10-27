import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { FlaskConical, Building2, Microscope, Package, Beaker, Settings } from "lucide-react";

export default function Facilities() {
  const { t, lang } = useI18n();

  const facilityStats = [
    { labelEn: "Total Factory Space", labelAr: "المساحة الكلية للمصنع", value: "57,000 sq ft" },
    { labelEn: "Total Warehouse Space", labelAr: "مساحة المستودعات", value: "100,000 sq ft" },
    { labelEn: "Total Laboratory Space", labelAr: "مساحة المختبرات", value: "5,000 sq ft" },
    { labelEn: "Space for Expansion", labelAr: "مساحة للتوسع", value: "60,000 sq ft" },
  ];

  const productionSections = [
    { en: "Sterile Eye Drops Section", ar: "قسم قطرات العيون المعقمة", icon: FlaskConical },
    { en: "Sterile Eye Ointments Section", ar: "قسم مراهم العيون المعقمة", icon: Beaker },
    { en: "Non Sterile Drops Section (Ear, Nose)", ar: "قسم القطرات غير المعقمة (أذن، أنف)", icon: FlaskConical },
    { en: "Topical Dermatology Section", ar: "قسم الأمراض الجلدية الموضعية", icon: Package },
    { en: "Oral Preparations Section", ar: "قسم المستحضرات الفموية", icon: Settings },
    { en: "Metered Dose Nasal Sprays", ar: "بخاخات الأنف المقننة", icon: FlaskConical },
    { en: "BOV Sprays and Aerosols", ar: "بخاخات BOV والهباء الجوي", icon: Building2 },
    { en: "Oral Gel Sachets", ar: "أكياس الجل الفموي", icon: Package },
    { en: "Packaging Section", ar: "قسم التعبئة والتغليف", icon: Package },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "المرافق" : "Manufacturing Facilities"} description="Tour API's state-of-the-art GMP-certified pharmaceutical manufacturing facilities in Amman, Jordan." />
      <PageHero
        title={t("facilities.title")}
        subtitle={
          lang === "en"
            ? "State of the art manufacturing plant located in Amman, Jordan"
            : "مصنع حديث يقع في عمّان، الأردن"
        } pageKey="facilities"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-muted-foreground leading-relaxed max-w-4xl mb-14" data-testid="text-facilities-intro">
            {lang === "en"
              ? "Amman Pharmaceutical Industries has a state of the art manufacturing plant located in Amman, Jordan with a total production space of around 5,000 m², and total laboratory space of around 500 m². These facilities are dedicated to the development and production of both the company's own products and others' on a contract manufacturing or out-licensing basis."
              : "تمتلك شركة عمّان للصناعات الدوائية مصنعًا حديثًا يقع في عمّان، الأردن بمساحة إنتاج إجمالية تبلغ حوالي 5,000 متر مربع، ومساحة مختبرات إجمالية تبلغ حوالي 500 متر مربع."}
          </p>

          <p className="text-muted-foreground leading-relaxed max-w-4xl mb-10" data-testid="text-facilities-expansion">
            {lang === "en"
              ? "During 2018–2021, API acquired new land for future expansion and established new state-of-the-art warehouses. During 2022–2026, the company's growth included regional manufacturing expansion in Saudi Arabia and Algeria."
              : "خلال الفترة من 2018 إلى 2021، اقتنت الشركة أرضاً جديدة للتوسع المستقبلي وأنشأت مستودعات جديدة متطورة. وخلال الفترة من 2022 إلى 2026، شمل نمو الشركة التوسع في التصنيع الإقليمي في المملكة العربية السعودية والجزائر."}
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-20">
            {facilityStats.map((stat, i) => (
              <Card key={i} className="p-6 text-center" data-testid={`card-stat-${i}`}>
                <p className="text-2xl font-bold text-primary mb-2">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{lang === "ar" ? stat.labelAr : stat.labelEn}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-12">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <Microscope className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold" data-testid="text-rd-heading">
                  {lang === "en" ? "Research & Development" : "البحث والتطوير"}
                </h2>
              </div>
              <p className="text-muted-foreground leading-relaxed mb-4">
                {lang === "en"
                  ? "With an annual budget ranging 5% to 8% of our company's revenues dedicated to research and development activities, Amman Pharmaceutical Industries has been able to fortify this vital division with the latest equipment, advanced tools, and brightest staff."
                  : "بميزانية سنوية تتراوح بين 5% إلى 8% من إيرادات الشركة مخصصة لأنشطة البحث والتطوير، تمكنت شركة عمّان للصناعات الدوائية من تعزيز هذا القسم الحيوي بأحدث المعدات والأدوات المتقدمة."}
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />{lang === "en" ? "Formulation" : "التركيبات"}</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />{lang === "en" ? "Stability" : "الاستقرار"}</li>
                <li className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />{lang === "en" ? "Method of analysis validation" : "التحقق من طريقة التحليل"}</li>
              </ul>
            </div>

            <div>
              <div className="flex items-center gap-3 mb-6">
                <Building2 className="h-6 w-6 text-primary" />
                <h2 className="text-2xl font-bold" data-testid="text-production-heading">
                  {lang === "en" ? "Production Division" : "قسم الإنتاج"}
                </h2>
              </div>
              <p className="text-muted-foreground leading-relaxed mb-4">
                {lang === "en"
                  ? "Our facilities are capable of producing more than 100 million units per year in various forms and doses."
                  : "مرافقنا قادرة على إنتاج أكثر من 100 مليون وحدة سنويًا بأشكال وجرعات مختلفة."}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {productionSections.map((section, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground" data-testid={`item-section-${i}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    {lang === "ar" ? section.ar : section.en}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center gap-3 mb-6">
            <FlaskConical className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold" data-testid="text-qc-heading">
              {lang === "en" ? "Quality Control Laboratories" : "مختبرات مراقبة الجودة"}
            </h2>
          </div>
          <p className="text-muted-foreground leading-relaxed max-w-3xl mb-6">
            {lang === "en"
              ? "State of the art labs dedicated to performing activities and tests of both Physical-chemical and Microbiological nature."
              : "مختبرات حديثة مخصصة لإجراء الأنشطة والاختبارات ذات الطبيعة الفيزيائية الكيميائية والميكروبيولوجية."}
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { en: "Starting material testing", ar: "اختبار المواد الخام" },
              { en: "In-process control testing", ar: "اختبار التحكم أثناء العملية" },
              { en: "Bulk product testing", ar: "اختبار المنتج السائب" },
              { en: "Finished product testing", ar: "اختبار المنتج النهائي" },
              { en: "Validation and on-going stability", ar: "التحقق والاستقرار المستمر" },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 p-3 rounded-md bg-card border text-sm text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                {lang === "ar" ? item.ar : item.en}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
