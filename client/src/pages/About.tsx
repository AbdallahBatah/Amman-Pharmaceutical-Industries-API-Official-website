import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import StatCounter from "@/components/ui/StatCounter";
import { Card } from "@/components/ui/card";
import { Shield, Award, Globe, FlaskConical, Users, Target } from "lucide-react";

export default function About() {
  const { t, lang } = useI18n();

  const values = [
    {
      icon: Shield,
      titleEn: "Quality & Innovation",
      titleAr: "الجودة والابتكار",
      descEn: "Quality is our main focus. We set high-quality standards that are implemented through highly rigorous quality control procedures.",
      descAr: "الجودة هي محور تركيزنا الرئيسي. نضع معايير جودة عالية يتم تنفيذها من خلال إجراءات رقابة صارمة.",
    },
    {
      icon: Users,
      titleEn: "People & Culture",
      titleAr: "الأفراد والثقافة",
      descEn: "We provide our people with all the means necessary for their career advancement, investing in education, training, and development.",
      descAr: "نوفر لموظفينا جميع الوسائل اللازمة لتطورهم المهني، ونستثمر في التعليم والتدريب والتطوير.",
    },
    {
      icon: Globe,
      titleEn: "Global Reach",
      titleAr: "الانتشار العالمي",
      descEn: "Our products reach more than 30 markets globally through an established network of distributors, agents, and regional offices.",
      descAr: "تصل منتجاتنا إلى أكثر من 30 سوقًا عالميًا من خلال شبكة راسخة من الموزعين والوكلاء والمكاتب الإقليمية.",
    },
    {
      icon: FlaskConical,
      titleEn: "R&D Excellence",
      titleAr: "التميز في البحث والتطوير",
      descEn: "Annual budget ranging 5% to 8% of revenues dedicated to research and development with the latest equipment and advanced tools.",
      descAr: "ميزانية سنوية تتراوح بين 5% إلى 8% من الإيرادات مخصصة للبحث والتطوير مع أحدث المعدات والأدوات المتقدمة.",
    },
    {
      icon: Award,
      titleEn: "Certifications",
      titleAr: "الشهادات",
      descEn: "Our quality milestones include local and regional GMP certification, CE Mark certification, EU MDR 2017/745 certification, accreditation from a PIC/S member country, and ICRC approved-supplier status.",
      descAr: "تشمل محطات الجودة لدينا شهادات ممارسات التصنيع الجيد (GMP) المحلية والإقليمية، وشهادة علامة CE، وشهادة وفق EU MDR 2017/745، واعتماداً من دولة عضو في PIC/S، والاعتماد كمورّد لدى اللجنة الدولية للصليب الأحمر.",
    },
    {
      icon: Target,
      titleEn: "Patient Focus",
      titleAr: "التركيز على المريض",
      descEn: "Providing patients worldwide with quality products that are affordable and most effective.",
      descAr: "تزويد المرضى في جميع أنحاء العالم بمنتجات عالية الجودة وبأسعار معقولة وأكثر فعالية.",
    },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "من نحن" : "About Us"} description="Learn about Amman Pharmaceutical Industries, a leading Jordanian pharmaceutical company established in 1989, serving the MENA region." />
      <PageHero
        title={t("about.title")}
        subtitle={
          lang === "en"
            ? "Pioneering pharmaceutical excellence in the MENA region since 1989"
            : "رائدة التميز الدوائي في منطقة الشرق الأوسط وشمال أفريقيا منذ 1989"
        } pageKey="about"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mx-auto space-y-6">
            <p className="text-lg leading-relaxed text-muted-foreground" data-testid="text-about-paragraph-1">
              {t("about.desc")}
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground" data-testid="text-about-paragraph-2">
              {t("about.desc2")}
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground" data-testid="text-about-paragraph-3">
              {t("about.quality")}
            </p>
          </div>
        </div>
      </section>

      <section className="py-4 bg-card border-y">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x rtl:divide-x-reverse">
            <StatCounter value={200} label={t("stats.products")} />
            <StatCounter value={8} label={t("stats.lines")} />
            <StatCounter value={300} label={t("stats.employees")} />
            <StatCounter value={30} label={t("stats.markets")} />
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-14" data-testid="text-values-heading">
            {lang === "en" ? "Our Core Values" : "قيمنا الأساسية"}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {values.map((v, i) => (
              <Card key={i} className="p-6" data-testid={`card-value-${i}`}>
                <v.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="text-lg font-semibold mb-2">
                  {lang === "ar" ? v.titleAr : v.titleEn}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar" ? v.descAr : v.descEn}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
