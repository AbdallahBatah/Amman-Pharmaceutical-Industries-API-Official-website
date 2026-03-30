import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Shield, CheckCircle } from "lucide-react";

const certifications = [
  {
    name: "EUMDR 2017/745",
    fullEn: "EU Medical Device Regulation — European regulatory framework for medical devices ensuring safety, performance, and quality standards.",
    fullAr: "اللائحة الأوروبية للأجهزة الطبية — الإطار التنظيمي الأوروبي للأجهزة الطبية الذي يضمن معايير السلامة والأداء والجودة.",
  },
  {
    name: "ISO 13485",
    fullEn: "Medical Devices Quality Management Systems — International standard specifying requirements for a quality management system for medical devices.",
    fullAr: "أنظمة إدارة جودة الأجهزة الطبية — المعيار الدولي الذي يحدد متطلبات نظام إدارة الجودة للأجهزة الطبية.",
  },
  {
    name: "UNICEF / MSF / ICRC — WHO GMP",
    fullEn: "WHO Good Manufacturing Practice compliance — Qualified and accredited supplier for UNICEF, Médecins Sans Frontières (MSF), and the International Committee of the Red Cross (ICRC).",
    fullAr: "الامتثال لممارسات التصنيع الجيد وفق منظمة الصحة العالمية — مورد مؤهل ومعتمد لليونيسف وأطباء بلا حدود واللجنة الدولية للصليب الأحمر.",
  },
];

export default function Quality() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead title={lang === "ar" ? "ضمان الجودة" : "Quality Assurance"} description="Learn about API's commitment to pharmaceutical quality, GMP compliance, and international certifications." />
      <PageHero
        title={t("quality.title")}
        subtitle={
          lang === "en"
            ? "Exceptional compliance history with national, regional, and international regulatory authorities"
            : "سجل امتثال استثنائي مع السلطات التنظيمية الوطنية والإقليمية والدولية"
        } pageKey="quality"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-muted-foreground leading-relaxed max-w-4xl mx-auto text-center mb-16" data-testid="text-quality-intro">
            {lang === "en"
              ? "Manufacturing high quality products under superior production conditions is of the utmost importance to Amman Pharma. Our manufacturing facilities have an exceptional compliance history with national, regional, and international regulatory authorities and agencies."
              : "إن تصنيع منتجات عالية الجودة في ظل ظروف إنتاج متفوقة هو أمر بالغ الأهمية لشركة عمّان فارما. مرافقنا التصنيعية لديها سجل امتثال استثنائي مع السلطات والوكالات التنظيمية."}
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {certifications.map((cert) => (
              <Card key={cert.name} className="p-6 group" data-testid={`card-cert-${cert.name.toLowerCase().replace(/[\s:]/g, "-")}`}>
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                    <Shield className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-1">{cert.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {lang === "ar" ? cert.fullAr : cert.fullEn}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <CheckCircle className="h-12 w-12 text-primary mx-auto mb-6" />
          <h2 className="text-2xl sm:text-3xl font-bold mb-6">
            {lang === "en" ? "Commitment to Quality" : "الالتزام بالجودة"}
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            {lang === "en"
              ? "Our products are manufactured in compliance with the highest international standards and current Good Manufacturing Practices (cGMP). We continuously invest in our quality systems, equipment, and personnel to ensure the safety and efficacy of every product we deliver to patients worldwide."
              : "يتم تصنيع منتجاتنا وفقًا لأعلى المعايير الدولية وممارسات التصنيع الجيدة الحالية (cGMP). نحن نستثمر باستمرار في أنظمة الجودة والمعدات والموظفين لضمان سلامة وفعالية كل منتج نقدمه للمرضى في جميع أنحاء العالم."}
          </p>
        </div>
      </section>
    </div>
  );
}
