import { useI18n } from "@/lib/i18n";
import { localePath } from "@/lib/routes";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Star, ArrowRight, ArrowLeft } from "lucide-react";

const advantages = {
  en: [
    { title: "Pioneer in the Regional Pharmaceutical Industry", desc: "API is the leading pharmaceutical manufacturer specializing in sterile ophthalmic drops and ointments. First company in the Middle East to introduce metered dose nasal sprays." },
    { title: "High Quality Products", desc: "Our products conform to all regional and international regulations, standards, and guidelines. Our Nasal Sprays line has been classified as class I medical device by MHRA." },
    { title: "Affordability", desc: "Our products are high in quality and more affordable and attainable for patients worldwide." },
    { title: "Well Established Distribution Network", desc: "Strong distribution network locally and regionally through offices/branches, agents and distributors in all export markets." },
    { title: "Longer Term Thinking", desc: "We are committed to conduct our business with a long term approach which suits the expansion and profitability ambitions of our partners." },
    { title: "Entrepreneurial Mind-set", desc: "API ensures continuous, successive revival of entrepreneurial initiative and continuity and growth of this philosophy throughout the organization." },
  ],
  ar: [
    { title: "رائدة في صناعة الأدوية الإقليمية", desc: "الشركة الرائدة في تصنيع قطرات ومراهم العيون المعقمة. أول شركة في الشرق الأوسط تقدم بخاخات الأنف المقننة." },
    { title: "منتجات عالية الجودة", desc: "منتجاتنا تتوافق مع جميع اللوائح والمعايير الإقليمية والدولية. خط بخاخات الأنف لدينا تم تصنيفه كجهاز طبي من الدرجة الأولى." },
    { title: "أسعار معقولة", desc: "منتجاتنا عالية الجودة وبأسعار أكثر معقولة ومتاحة للمرضى في جميع أنحاء العالم." },
    { title: "شبكة توزيع راسخة", desc: "شبكة توزيع قوية محليًا وإقليميًا من خلال المكاتب والوكلاء والموزعين." },
    { title: "تفكير طويل الأمد", desc: "نلتزم بإدارة أعمالنا بنهج طويل الأمد يناسب طموحات التوسع والربحية لشركائنا." },
    { title: "عقلية ريادية", desc: "تضمن الشركة الإحياء المستمر للمبادرة الريادية واستمرارية ونمو هذه الفلسفة في جميع أنحاء المنظمة." },
  ],
};

export default function Partnerships() {
  const { t, lang } = useI18n();
  const ArrowIcon = lang === "ar" ? ArrowLeft : ArrowRight;

  return (
    <div>
      <SEOHead title={lang === "ar" ? "الشراكات" : "Partnerships"} description="Learn about API's strategic partnerships with global pharmaceutical companies." />
      <PageHero
        title={t("partnerships.title")}
        subtitle={
          lang === "en"
            ? "Discover what makes Amman Pharmaceutical Industries a valuable partner"
            : "اكتشف ما يجعل شركة عمّان للصناعات الدوائية شريكًا قيمًا"
        } pageKey="partnerships"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p className="text-lg text-muted-foreground leading-relaxed max-w-4xl mb-14" data-testid="text-partnerships-intro">
            {lang === "en"
              ? "We are determined to expand our presence and introduce our unique product portfolio worldwide by exploring new business opportunities, penetrating new regional and international markets, and forming new strategic partnerships and alliances."
              : "نحن مصممون على توسيع حضورنا وتقديم محفظة منتجاتنا الفريدة في جميع أنحاء العالم من خلال استكشاف فرص أعمال جديدة واختراق أسواق إقليمية ودولية جديدة وتكوين شراكات وتحالفات استراتيجية جديدة."}
          </p>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
            {advantages[lang].map((adv, i) => (
              <Card key={i} className="p-6" data-testid={`card-advantage-${i}`}>
                <div className="flex items-center gap-2 mb-3">
                  <Star className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="font-bold">{adv.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{adv.desc}</p>
              </Card>
            ))}
          </div>

          <div className="text-center">
            <Link href={localePath("contact", lang)}>
              <Button size="lg" className="gap-2" data-testid="button-partnership-contact">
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
