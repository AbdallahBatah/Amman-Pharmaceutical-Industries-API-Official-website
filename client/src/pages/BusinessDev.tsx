import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Truck, FileText, Handshake, ArrowRight, ArrowLeft, Package, Globe } from "lucide-react";

export default function BusinessDev() {
  const { t, lang } = useI18n();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;

  const models = [
    {
      icon: Truck,
      titleEn: "Distribution",
      titleAr: "التوزيع",
      descEn: "We are looking for distribution partners in countries where we don't have presence in. Please explore our global map and contact us if interested to collaborate.",
      descAr: "نحن نبحث عن شركاء توزيع في البلدان التي ليس لدينا تواجد فيها. يرجى استكشاف خريطتنا العالمية والاتصال بنا إذا كنت مهتمًا بالتعاون.",
    },
    {
      icon: FileText,
      titleEn: "Licensing",
      titleAr: "الترخيص",
      descEn: "In-Licensing: We are looking for licensing partners who can complement our product offerings. Out-Licensing: We provide a highly differentiated portfolio including Metered Dose Nasal Sprays and Ophthalmic products.",
      descAr: "الترخيص الداخلي: نبحث عن شركاء ترخيص يمكنهم استكمال عروض منتجاتنا. الترخيص الخارجي: نقدم محفظة متميزة تشمل بخاخات الأنف والمنتجات العينية.",
    },
    {
      icon: Handshake,
      titleEn: "Contract Manufacturing",
      titleAr: "التصنيع التعاقدي",
      descEn: "Full turnkey CMO service from formulation to production to packaging with world-class quality and competitive pricing.",
      descAr: "خدمة تصنيع تعاقدي متكاملة من التركيبة إلى الإنتاج إلى التعبئة بجودة عالمية وأسعار تنافسية.",
    },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "تطوير الأعمال" : "Business Development"} description="Explore business development and partnership opportunities with Amman Pharmaceutical Industries." />
      <PageHero
        title={t("bd.title")}
        subtitle={
          lang === "en"
            ? "Exploring new business opportunities and forming strategic partnerships"
            : "استكشاف فرص أعمال جديدة وتكوين شراكات استراتيجية"
        } pageKey="business-dev"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-muted-foreground leading-relaxed max-w-4xl mb-14" data-testid="text-bd-intro">
            {lang === "en"
              ? "Our Business Development function is always willing to explore new business development opportunities and collaborations through forming strategic partnerships and alliances in various business models. We are certain of achieving mutual success with progressive partners who share our eagerness for growth through our niche and differentiated line of products."
              : "وظيفة تطوير الأعمال لدينا مستعدة دائمًا لاستكشاف فرص تطوير أعمال جديدة وتعاون من خلال تكوين شراكات وتحالفات استراتيجية في نماذج أعمال مختلفة."}
          </p>

          <div className="grid md:grid-cols-3 gap-6 mb-14">
            {models.map((model, i) => (
              <Card key={i} className="p-8" data-testid={`card-bd-model-${i}`}>
                <model.icon className="h-10 w-10 text-primary mb-6" />
                <h3 className="text-xl font-bold mb-4">{lang === "ar" ? model.titleAr : model.titleEn}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar" ? model.descAr : model.descEn}
                </p>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <Link href={localePath("contact", lang)}>
              <Button size="lg" className="gap-2" data-testid="button-bd-contact">
                {t("contact.title")}
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
