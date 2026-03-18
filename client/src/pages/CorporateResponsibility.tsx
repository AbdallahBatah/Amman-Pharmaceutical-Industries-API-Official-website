import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Leaf, Shield, Users, Heart, Sun, Recycle, ArrowRight } from "lucide-react";

export default function CorporateResponsibility() {
  const { lang } = useI18n();

  const pillars = [
    {
      icon: <Sun className="h-7 w-7" />,
      accentClass: "text-teal-600 bg-teal-50 dark:bg-teal-950 border-teal-200 dark:border-teal-800",
      iconBg: "bg-teal-100 dark:bg-teal-900 text-teal-600",
      titleEn: "Energy",
      titleAr: "الطاقة",
      descEn: "API has conducted a comprehensive Energy Audit across all manufacturing facilities to identify areas for efficiency improvement. We are proud to have launched our Solar Photovoltaic Project, a major investment in renewable energy designed to fulfill a significant portion of our manufacturing energy needs. This project represents our commitment to reducing our carbon footprint and transitioning toward sustainable energy solutions.",
      descAr: "أجرت شركة عمّان للصناعات الدوائية تدقيقاً شاملاً للطاقة عبر جميع مرافق التصنيع لتحديد مجالات تحسين الكفاءة. نفخر بإطلاق مشروع الطاقة الشمسية الكهروضوئية، وهو استثمار كبير في الطاقة المتجددة مصمم لتلبية جزء كبير من احتياجات الطاقة التصنيعية لدينا. يمثل هذا المشروع التزامنا بتقليل بصمتنا الكربونية والتحول نحو حلول الطاقة المستدامة.",
      highlightEn: "Solar Photovoltaic Project",
      highlightAr: "مشروع الطاقة الشمسية الكهروضوئية",
      testId: "card-csr-energy",
    },
    {
      icon: <Leaf className="h-7 w-7" />,
      accentClass: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800",
      iconBg: "bg-emerald-100 dark:bg-emerald-900 text-emerald-600",
      titleEn: "Environment",
      titleAr: "البيئة",
      descEn: "Environmental stewardship is integral to our operations. API implements comprehensive waste management practices across all facilities, ensuring proper handling, recycling, and disposal of pharmaceutical waste in compliance with international environmental standards. Our construction and expansion projects follow environmentally responsible practices, minimizing ecological impact while maintaining the highest quality standards.",
      descAr: "تعد الإدارة البيئية جزءاً لا يتجزأ من عملياتنا. تطبق الشركة ممارسات شاملة لإدارة النفايات عبر جميع المرافق، مما يضمن التعامل السليم وإعادة التدوير والتخلص من النفايات الدوائية وفقاً للمعايير البيئية الدولية. تتبع مشاريع البناء والتوسع لدينا ممارسات مسؤولة بيئياً، مما يقلل من الأثر البيئي مع الحفاظ على أعلى معايير الجودة.",
      highlightEn: "Comprehensive Waste Management",
      highlightAr: "إدارة شاملة للنفايات",
      testId: "card-csr-environment",
    },
    {
      icon: <Shield className="h-7 w-7" />,
      accentClass: "text-primary bg-primary/5 border-primary/20",
      iconBg: "bg-primary/10 text-primary",
      titleEn: "Patient Safety",
      titleAr: "سلامة المرضى",
      descEn: "Patient safety is at the core of everything we do. API maintains a robust Quality Management System and a comprehensive Pharmacovigilance (PV) system to monitor the safety profile of all our products. Our dedicated safety team ensures continuous compliance with national and international regulatory requirements, safeguarding patients across all our markets.",
      descAr: "سلامة المرضى هي جوهر كل ما نقوم به. تحتفظ الشركة بنظام إدارة جودة متين ونظام شامل لليقظة الدوائية لمراقبة ملف سلامة جميع منتجاتنا. يضمن فريق السلامة المتخصص لدينا الامتثال المستمر للمتطلبات التنظيمية الوطنية والدولية، مما يحمي المرضى في جميع أسواقنا.",
      highlightEn: "Pharmacovigilance System",
      highlightAr: "نظام اليقظة الدوائية",
      cta: true,
      testId: "card-csr-safety",
    },
    {
      icon: <Users className="h-7 w-7" />,
      accentClass: "text-primary bg-primary/5 border-primary/20",
      iconBg: "bg-primary/10 text-primary",
      titleEn: "Employees",
      titleAr: "الموظفون",
      descEn: "Our people are our greatest asset. API is committed to employee empowerment through continuous training and professional development programs. We exceed local labor law requirements in employee benefits and workplace safety. We foster an inclusive workplace culture that values diversity and equal opportunity.",
      descAr: "موظفونا هم أعظم أصولنا. تلتزم الشركة بتمكين الموظفين من خلال برامج التدريب المستمر والتطوير المهني. نتجاوز متطلبات قانون العمل المحلي في مزايا الموظفين وسلامة بيئة العمل. نعزز ثقافة عمل شاملة تقدر التنوع وتكافؤ الفرص.",
      highlightEn: "60%+ Female Workforce",
      highlightAr: "أكثر من 60% من القوى العاملة نساء",
      stat: { value: "60%+", labelEn: "of our workforce are women", labelAr: "من قوتنا العاملة من النساء" },
      testId: "card-csr-employees",
    },
    {
      icon: <Heart className="h-7 w-7" />,
      accentClass: "text-primary bg-primary/5 border-primary/20",
      iconBg: "bg-primary/10 text-primary",
      titleEn: "Community",
      titleAr: "المجتمع",
      descEn: "API actively contributes to the well-being of the communities we serve. We organize free medical events and health awareness campaigns, deploy our mobile medical vehicle to underserved areas, and provide medical supplies and donations to Syrian and Palestinian refugee camps. Our community engagement reflects our belief that corporate success should translate into social impact.",
      descAr: "تساهم الشركة بفعالية في رفاهية المجتمعات التي نخدمها. ننظم فعاليات طبية مجانية وحملات توعية صحية، وننشر مركبتنا الطبية المتنقلة إلى المناطق المحرومة، ونقدم الإمدادات الطبية والتبرعات لمخيمات اللاجئين السوريين والفلسطينيين. يعكس انخراطنا المجتمعي إيماننا بأن نجاح الشركات يجب أن يترجم إلى أثر اجتماعي.",
      highlightEn: "Community Health Outreach",
      highlightAr: "التواصل الصحي المجتمعي",
      testId: "card-csr-community",
    },
  ];

  return (
    <div>
      <SEOHead title={lang === "ar" ? "المسؤولية المؤسسية" : "Corporate Responsibility"} description="Discover API's commitment to corporate social responsibility, sustainability, and community impact." />
      <PageHero
        title={lang === "en" ? "Corporate Responsibility" : "المسؤولية المجتمعية"}
        subtitle={
          lang === "en"
            ? "As global corporate citizens, we are committed to sustainable practices that benefit our communities, environment, and stakeholders"
            : "بصفتنا مواطنين مؤسسيين عالميين، نحن ملتزمون بممارسات مستدامة تفيد مجتمعاتنا وبيئتنا وأصحاب المصلحة"
        } pageKey="responsibility"
      />

      <section className="py-16 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Recycle className="h-4 w-4" />
              {lang === "en" ? "Global Corporate Citizens" : "مواطنون مؤسسيون عالميون"}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold mb-4" data-testid="text-csr-heading">
              {lang === "en" ? "Our Five Pillars of Responsibility" : "ركائزنا الخمس للمسؤولية"}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed" data-testid="text-csr-intro">
              {lang === "en"
                ? "At Amman Pharmaceutical Industries, we believe that being a global corporate citizen means going beyond business success. Our Corporate Responsibility strategy is built on five fundamental pillars that guide our commitment to society, the environment, and the well-being of all stakeholders."
                : "في شركة عمّان للصناعات الدوائية، نؤمن بأن كوننا مواطنين مؤسسيين عالميين يعني تجاوز النجاح التجاري. تُبنى استراتيجيتنا للمسؤولية المؤسسية على خمس ركائز أساسية توجه التزامنا تجاه المجتمع والبيئة ورفاهية جميع أصحاب المصلحة."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pillars.map((pillar, i) => (
              <Card
                key={i}
                className={`p-6 border transition-shadow hover:shadow-lg ${i >= 3 ? "sm:col-span-1" : ""} ${pillar.accentClass}`}
                data-testid={pillar.testId}
              >
                <div className={`h-12 w-12 rounded-xl ${pillar.iconBg} flex items-center justify-center mb-4`}>
                  {pillar.icon}
                </div>

                <h3 className="text-lg font-bold mb-1">
                  {lang === "en" ? pillar.titleEn : pillar.titleAr}
                </h3>

                <div className="inline-block px-2.5 py-0.5 rounded-full bg-background/80 text-xs font-semibold mb-3">
                  {lang === "en" ? pillar.highlightEn : pillar.highlightAr}
                </div>

                {pillar.stat && (
                  <div className="flex items-baseline gap-2 mb-3 p-3 rounded-lg bg-primary/10" data-testid="stat-women-workforce">
                    <span className="text-3xl font-extrabold text-primary">{pillar.stat.value}</span>
                    <span className="text-sm font-medium text-primary/80">
                      {lang === "en" ? pillar.stat.labelEn : pillar.stat.labelAr}
                    </span>
                  </div>
                )}

                <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                  {lang === "en" ? pillar.descEn : pillar.descAr}
                </p>

                {pillar.cta && (
                  <Link href={localePath("safety", lang)}>
                    <Button variant="outline" size="sm" className="gap-1.5" data-testid="button-csr-pv-link">
                      {lang === "en" ? "Learn more about our Pharmacovigilance system" : "تعرف على نظام اليقظة الدوائية لدينا"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                )}
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
