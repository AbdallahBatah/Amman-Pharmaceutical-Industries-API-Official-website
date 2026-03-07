import { useI18n } from "@/lib/i18n";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Users, Heart, GraduationCap, Shield, Globe, ArrowRight, ArrowLeft, Mail } from "lucide-react";

export default function Careers() {
  const { t, lang } = useI18n();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;

  const benefits = [
    {
      icon: GraduationCap,
      en: "Training & Development",
      enDesc: "Investing in education, training and development to constantly develop skills and experience.",
      ar: "التدريب والتطوير",
      arDesc: "الاستثمار في التعليم والتدريب والتطوير لتطوير المهارات والخبرات باستمرار.",
    },
    {
      icon: Shield,
      en: "Health & Safety",
      enDesc: "Ensuring the health and safety of all employees with benefits that exceed labor law requirements.",
      ar: "الصحة والسلامة",
      arDesc: "ضمان صحة وسلامة جميع الموظفين مع مزايا تتجاوز متطلبات قانون العمل.",
    },
    {
      icon: Users,
      en: "Equality & Inclusion",
      enDesc: "More than 60% of our workforce is made up of hard working women. We are advocates for equality.",
      ar: "المساواة والشمول",
      arDesc: "أكثر من 60% من القوى العاملة لدينا من النساء المجتهدات. نحن مناصرون للمساواة.",
    },
    {
      icon: Heart,
      en: "Community Impact",
      enDesc: "Active contributor to economic, environmental, and humanitarian initiatives that improve quality of life.",
      ar: "التأثير المجتمعي",
      arDesc: "مساهم نشط في المبادرات الاقتصادية والبيئية والإنسانية التي تحسن جودة الحياة.",
    },
  ];

  return (
    <div>
      <PageHero
        title={t("careers.title")}
        subtitle={
          lang === "en"
            ? "Join a team pioneering pharmaceutical excellence"
            : "انضم إلى فريق رائد في التميز الدوائي"
        }
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mb-14">
            <p className="text-lg text-muted-foreground leading-relaxed mb-6" data-testid="text-careers-intro">
              {lang === "en"
                ? "Healthy organizational culture and internal corporate environment is essential for achieving high levels of productivity and employee engagement which are needed for strong strategic growth. Active people empowerment and engagement is considered a philosophy of ours which promotes trust, respect, and knowledge sharing within our organization."
                : "الثقافة التنظيمية الصحية والبيئة المؤسسية الداخلية ضرورية لتحقيق مستويات عالية من الإنتاجية ومشاركة الموظفين اللازمة للنمو الاستراتيجي القوي."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 mb-14">
            {benefits.map((b, i) => (
              <Card key={i} className="p-6" data-testid={`card-benefit-${i}`}>
                <b.icon className="h-8 w-8 text-primary mb-4" />
                <h3 className="font-bold text-lg mb-2">{lang === "ar" ? b.ar : b.en}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {lang === "ar" ? b.arDesc : b.enDesc}
                </p>
              </Card>
            ))}
          </div>

          <Card className="p-8 bg-gradient-to-br from-primary/5 to-transparent border-primary/10 text-center" data-testid="card-apply">
            <Mail className="h-10 w-10 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-3">
              {lang === "en" ? "Interested in Joining?" : "مهتم بالانضمام؟"}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
              {lang === "en"
                ? "Send your CV and cover letter to our Human Resources department."
                : "أرسل سيرتك الذاتية ورسالة التغطية إلى قسم الموارد البشرية."}
            </p>
            <a href="mailto:hr@ammanpharma.com">
              <Button className="gap-2" data-testid="button-apply-email">
                hr@ammanpharma.com
                <ArrowIcon className="h-4 w-4" />
              </Button>
            </a>
          </Card>
        </div>
      </section>
    </div>
  );
}
