import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Globe, MapPin, TrendingUp } from "lucide-react";

const regions = [
  {
    nameEn: "Middle East",
    nameAr: "الشرق الأوسط",
    countries: ["Jordan", "Saudi Arabia", "UAE", "Kuwait", "Bahrain", "Qatar", "Oman", "Iraq", "Yemen", "Palestine", "Lebanon"],
  },
  {
    nameEn: "North Africa",
    nameAr: "شمال أفريقيا",
    countries: ["Libya", "Sudan", "Egypt", "Algeria"],
  },
  {
    nameEn: "Sub-Saharan Africa",
    nameAr: "أفريقيا جنوب الصحراء",
    countries: ["Ethiopia", "Kenya", "Uganda", "Tanzania", "Nigeria"],
  },
  {
    nameEn: "CIS & Central Asia",
    nameAr: "رابطة الدول المستقلة وآسيا الوسطى",
    countries: ["Uzbekistan", "Tajikistan", "Kyrgyzstan", "Turkmenistan"],
  },
  {
    nameEn: "Americas",
    nameAr: "الأمريكتان",
    countries: ["United States of America"],
  },
  {
    nameEn: "International Organizations",
    nameAr: "المنظمات الدولية",
    countries: ["ICRC (Geneva)", "UNICEF", "NGOs"],
  },
];

export default function Markets() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead title={lang === "ar" ? "أسواقنا" : "Our Markets"} description="Explore the markets served by Amman Pharmaceutical Industries across the MENA region and beyond." />
      <PageHero
        title={t("markets.title")}
        subtitle={
          lang === "en"
            ? "Our products reach more than 30 markets globally"
            : "تصل منتجاتنا إلى أكثر من 30 سوقًا عالميًا"
        }
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center mb-14">
            <p className="text-lg text-muted-foreground leading-relaxed" data-testid="text-markets-intro">
              {lang === "en"
                ? "Our products are provided in more than 30 markets globally through an established network of distributors, agents, and regional offices. Our global partners share many synergies with us; most importantly are passion, motivation, and ambition for growth and bringing our products to patients across the world."
                : "توفّر منتجاتنا في أكثر من 30 سوق على مستوى العالم من خلال شبكة راسخة من الموزعين والوكلاء والمكاتب الإقليمية. يتشاطر شركاؤنا العالميون العديد من أوجه التآزر معنا؛ أهمها الشغف والدافعية والطموح للنمو."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {regions.map((region, i) => (
              <Card key={i} className="p-6" data-testid={`card-region-${i}`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-10 w-10 rounded-md bg-primary/10 flex items-center justify-center">
                    <Globe className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-bold">{lang === "ar" ? region.nameAr : region.nameEn}</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {region.countries.map((country) => (
                    <span
                      key={country}
                      className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md bg-muted text-muted-foreground"
                    >
                      <MapPin className="h-3 w-3" />
                      {country}
                    </span>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-card">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <TrendingUp className="h-12 w-12 text-primary mx-auto mb-6" />
          <h2 className="text-2xl sm:text-3xl font-bold mb-6">
            {lang === "en" ? "Expanding Global Reach" : "توسيع الانتشار العالمي"}
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            {lang === "en"
              ? "Our products have reached patients across the world, including the United States of America through our strategic partnership with Aytu BioPharma. We continue to explore new markets and partnerships to bring our high-quality pharmaceutical products to patients globally."
              : "وصلت منتجاتنا إلى المرضى في جميع أنحاء العالم، بما في ذلك الولايات المتحدة الأمريكية من خلال شراكتنا الاستراتيجية مع Aytu BioPharma. نواصل استكشاف أسواق وشراكات جديدة لتقديم منتجاتنا الدوائية عالية الجودة للمرضى عالميًا."}
          </p>
        </div>
      </section>
    </div>
  );
}
