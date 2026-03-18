import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";

const timeline = [
  {
    year: "1989",
    titleEn: "API Founding",
    titleAr: "تأسيس الشركة",
    descEn: "API was founded by Dr. Mohammad Al-Atrash as one of the first pharmaceutical companies in the MENA region to pioneer the production of niche branded generics in Ophthalmology, ENT, Respiratory, & Dermatology.",
    descAr: "تأسست شركة عمّان للصناعات الدوائية على يد الدكتور محمد الأطرش كواحدة من أولى الشركات الدوائية في منطقة الشرق الأوسط وشمال أفريقيا.",
  },
  {
    year: "1992",
    titleEn: "Started Production",
    titleAr: "بداية الإنتاج",
    descEn: "Started production of sterile eye drops and expanded operations into Saudi Arabia, the biggest market in the Middle East.",
    descAr: "بدأت إنتاج قطرات العيون المعقمة ووسعت العمليات إلى المملكة العربية السعودية.",
  },
  {
    year: "1999",
    titleEn: "Second Expansion",
    titleAr: "التوسع الثاني",
    descEn: "Completed the 2nd expansion resulting in the launch of 3 new production lines including the highly innovative eye ointment line, oral preparations, and dermatology lines.",
    descAr: "اكتملت عملية التوسع الثاني مما أدى إلى إطلاق 3 خطوط إنتاج جديدة بما في ذلك خط مراهم العيون المبتكر.",
  },
  {
    year: "2005",
    titleEn: "New Era Begins",
    titleAr: "بداية حقبة جديدة",
    descEn: "Beginning of a new era in management. Launch of the Nasal Spray production line. Total revenue doubled in the course of 3 years. Company converted from LLC to PSC.",
    descAr: "بداية حقبة جديدة في الإدارة. إطلاق خط إنتاج بخاخ الأنف. تضاعف إجمالي الإيرادات خلال 3 سنوات.",
  },
  {
    year: "2012",
    titleEn: "CE Mark & Recognition",
    titleAr: "علامة CE والتقدير",
    descEn: "CE mark registration for Nasal Spray line. E&Y Jordan Nomination. Production capacity tripled. Warehouses expanded.",
    descAr: "تسجيل علامة CE لخط بخاخ الأنف. ترشيح إرنست ويونغ الأردن. تضاعفت الطاقة الإنتاجية ثلاث مرات.",
  },
  {
    year: "2016",
    titleEn: "7th Production Line",
    titleAr: "خط الإنتاج السابع",
    descEn: "Introducing the 7th production line (BOV). Completion of the 3rd expansion with 3 new lines. Establishing Photo Voltaic green alternative energy. International Red Cross accreditation.",
    descAr: "تقديم خط الإنتاج السابع. إكمال التوسع الثالث مع 3 خطوط جديدة. اعتماد الصليب الأحمر الدولي.",
  },
  {
    year: "2020",
    titleEn: "Resilience Through COVID-19",
    titleAr: "الصمود خلال كوفيد-19",
    descEn: "Stayed resilient through the pandemic and achieved double-digit growth. Completed production area renovation. Purchased new 6,000m² land for future expansion.",
    descAr: "صمدت خلال الجائحة وحققت نموًا بأرقام مزدوجة. اكتملت تجديدات منطقة الإنتاج. شراء أرض جديدة بمساحة 6,000 متر مربع.",
  },
  {
    year: "2021+",
    titleEn: "Global Growth",
    titleAr: "النمو العالمي",
    descEn: "New strategic agreements, expansion into US market through Aytu BioPharma partnership, and continued growth across global markets.",
    descAr: "اتفاقيات استراتيجية جديدة، التوسع في السوق الأمريكي من خلال شراكة Aytu BioPharma، واستمرار النمو عبر الأسواق العالمية.",
  },
];

export default function Journey() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead title={lang === "ar" ? "مسيرتنا" : "Our Journey"} description="Explore the milestones and growth story of Amman Pharmaceutical Industries since 1989." />
      <PageHero
        title={t("journey.title")}
        subtitle={
          lang === "en"
            ? "Over three decades of pharmaceutical excellence and innovation"
            : "أكثر من ثلاثة عقود من التميز والابتكار الدوائي"
        } pageKey="journey"
      />

      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="relative">
            <div className="absolute top-0 bottom-0 start-[23px] w-0.5 bg-border" />
            <div className="space-y-12">
              {timeline.map((item, i) => (
                <div key={i} className="relative flex gap-6" data-testid={`timeline-item-${i}`}>
                  <div className="relative z-10 shrink-0">
                    <div className="h-12 w-12 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-xs font-bold text-primary-foreground">
                        {item.year.slice(0, 4)}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1 pb-8">
                    <h3 className="text-lg font-bold mb-2" data-testid={`text-timeline-title-${i}`}>
                      {lang === "ar" ? item.titleAr : item.titleEn}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed" data-testid={`text-timeline-desc-${i}`}>
                      {lang === "ar" ? item.descAr : item.descEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
