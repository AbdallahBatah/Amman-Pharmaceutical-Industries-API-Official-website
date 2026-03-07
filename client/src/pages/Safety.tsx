import { useI18n } from "@/lib/i18n";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Shield, AlertTriangle, ClipboardCheck, Heart, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Safety() {
  const { t, lang } = useI18n();

  return (
    <div>
      <PageHero
        title={t("safety.title")}
        subtitle={
          lang === "en"
            ? "Patient safety and product quality are our top priorities"
            : "سلامة المريض وجودة المنتج هي أولوياتنا القصوى"
        }
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
            <Card className="p-6" data-testid="card-safety-pharma">
              <Shield className="h-8 w-8 text-primary mb-4" />
              <h3 className="font-bold text-lg mb-2">
                {lang === "en" ? "Pharmacovigilance" : "اليقظة الدوائية"}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "en"
                  ? "We continuously monitor the safety profile of our products through a comprehensive pharmacovigilance system in compliance with international regulations."
                  : "نراقب باستمرار ملف سلامة منتجاتنا من خلال نظام شامل لليقظة الدوائية وفقًا للأنظمة الدولية."}
              </p>
            </Card>

            <Card className="p-6" data-testid="card-safety-report">
              <AlertTriangle className="h-8 w-8 text-primary mb-4" />
              <h3 className="font-bold text-lg mb-2">
                {lang === "en" ? "Adverse Event Reporting" : "الإبلاغ عن الأحداث الضائرة"}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "en"
                  ? "Healthcare professionals and patients can report any adverse events or product quality concerns directly to our safety team."
                  : "يمكن لمتخصصي الرعاية الصحية والمرضى الإبلاغ عن أي أحداث ضائرة أو مخاوف تتعلق بجودة المنتج مباشرة لفريق السلامة لدينا."}
              </p>
            </Card>

            <Card className="p-6" data-testid="card-safety-quality">
              <ClipboardCheck className="h-8 w-8 text-primary mb-4" />
              <h3 className="font-bold text-lg mb-2">
                {lang === "en" ? "Quality Assurance" : "ضمان الجودة"}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {lang === "en"
                  ? "Our quality assurance processes meet or exceed international standards including cGMP, ISO, and WHO guidelines."
                  : "عمليات ضمان الجودة لدينا تلبي أو تتجاوز المعايير الدولية بما في ذلك cGMP وISO وإرشادات منظمة الصحة العالمية."}
              </p>
            </Card>
          </div>

          <Card className="p-8 text-center bg-gradient-to-br from-primary/5 to-transparent border-primary/10" data-testid="card-safety-contact">
            <Heart className="h-10 w-10 text-primary mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-3">
              {lang === "en" ? "Report a Safety Concern" : "الإبلاغ عن مخاوف تتعلق بالسلامة"}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
              {lang === "en"
                ? "If you have experienced an adverse reaction or have a product quality concern, please contact our safety team."
                : "إذا واجهت رد فعل سلبي أو لديك مخاوف تتعلق بجودة المنتج، يرجى الاتصال بفريق السلامة لدينا."}
            </p>
            <a href="mailto:BD@ammanpharma.com">
              <Button className="gap-2" data-testid="button-safety-contact">
                <Mail className="h-4 w-4" />
                BD@ammanpharma.com
              </Button>
            </a>
          </Card>
        </div>
      </section>
    </div>
  );
}
