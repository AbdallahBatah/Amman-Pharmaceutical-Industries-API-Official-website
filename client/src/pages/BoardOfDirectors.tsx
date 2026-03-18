import { useI18n } from "@/lib/i18n";
import SEOHead from "@/components/SEOHead";
import PageHero from "@/components/ui/PageHero";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Award } from "lucide-react";

const boardMembers = [
  {
    nameEn: "Dr. Mohammad Al-Atrash",
    nameAr: "د. محمد الأطرش",
    titleEn: "Chairman / Non Executive Director",
    titleAr: "رئيس مجلس الإدارة / عضو غير تنفيذي",
    bioEn: "+40 years of experience in the pharmaceutical industry. Former Area Manager, BMS. Board/Founding Member in JPM. Board Member AUPAM.",
    bioAr: "أكثر من 40 عامًا من الخبرة في صناعة الأدوية. مدير منطقة سابق في BMS. عضو مؤسس في JPM. عضو مجلس إدارة AUPAM.",
    qualificationsEn: "BSc Pharmacy, PhD in Pharmacology",
    qualificationsAr: "بكالوريوس صيدلة، دكتوراه في علم الأدوية",
  },
  {
    nameEn: "Dr. Fadi Al-Atrash",
    nameAr: "د. فادي الأطرش",
    titleEn: "GM & Director",
    titleAr: "المدير العام وعضو مجلس الإدارة",
    bioEn: "+20 years of experience in the local & international pharma industry. Former Levant Area Manager, Les Laboratoires SERVIER. Former Product Manager, NOVARTIS. Board Member, JAPM.",
    bioAr: "أكثر من 20 عامًا من الخبرة في صناعة الأدوية المحلية والدولية. مدير منطقة بلاد الشام السابق في مختبرات سيرفييه. مدير منتج سابق في نوفارتس. عضو مجلس إدارة JAPM.",
    qualificationsEn: "BSc Pharmacy, MBA",
    qualificationsAr: "بكالوريوس صيدلة، ماجستير إدارة أعمال",
  },
  {
    nameEn: "Eng. Samir Khoury",
    nameAr: "م. سمير خوري",
    titleEn: "Director",
    titleAr: "عضو مجلس الإدارة",
    bioEn: "CEO & Chairman, UPB. Honorary Consul, Guyana Republic. Chairman, Jordan Solar Energy. Board Member, INJAZ. President, Jordan Italian Business Council.",
    bioAr: "الرئيس التنفيذي ورئيس مجلس إدارة UPB. القنصل الفخري لجمهورية غيانا. رئيس الطاقة الشمسية الأردنية. عضو مجلس إدارة إنجاز. رئيس مجلس الأعمال الأردني الإيطالي.",
    qualificationsEn: "BSc Mechanical Engineering, MBA",
    qualificationsAr: "بكالوريوس هندسة ميكانيكية، ماجستير إدارة أعمال",
  },
  {
    nameEn: "Dr. Rima Farah",
    nameAr: "د. ريما فرح",
    titleEn: "Director",
    titleAr: "عضو مجلس الإدارة",
    bioEn: "Gynecologist and Obstetrician and Infertility expert. Vast experience with NHS in the UK, Jordanian Ministry of Health, and Farah Hospital & IVF Centre in Jordan, Farah Clinic (Private Practice).",
    bioAr: "أخصائية أمراض النساء والتوليد وخبيرة العقم. خبرة واسعة مع NHS في المملكة المتحدة، ووزارة الصحة الأردنية، ومستشفى فرح ومركز أطفال الأنابيب في الأردن.",
    qualificationsEn: "MD, MBBS, Lady Hardinge Medical College",
    qualificationsAr: "دكتوراه في الطب، بكالوريوس الطب والجراحة، كلية ليدي هاردينج الطبية",
  },
  {
    nameEn: "Eng. Jawdat Al Halabi",
    nameAr: "م. جودت الحلبي",
    titleEn: "Director",
    titleAr: "عضو مجلس الإدارة",
    bioEn: "Advisor, Hadan Investments (KSA). Former CEO, NCB Capital (KSA). Former CEO, Al Arabi Investment Group (Jordan). Board Member – WIVA (JO), GGI (KSA), Rolaco (KSA).",
    bioAr: "مستشار، هدان للاستثمارات (السعودية). الرئيس التنفيذي السابق، NCB كابيتال (السعودية). الرئيس التنفيذي السابق، مجموعة العربي للاستثمار (الأردن). عضو مجلس إدارة في WIVA وGGI وRolaco.",
    qualificationsEn: "BSc Industrial Engineering, Texas",
    qualificationsAr: "بكالوريوس هندسة صناعية، تكساس",
  },
];

export default function BoardOfDirectors() {
  const { t, lang } = useI18n();

  return (
    <div>
      <SEOHead title={lang === "ar" ? "مجلس الإدارة" : "Board of Directors"} description="Meet the distinguished Board of Directors guiding Amman Pharmaceutical Industries' strategic direction." />
      <PageHero
        title={t("board.title")}
        subtitle={
          lang === "en"
            ? "The Board of Directors provides strategic direction and governance oversight for Amman Pharmaceutical Industries"
            : "يوفر مجلس الإدارة التوجيه الاستراتيجي والرقابة على الحوكمة لشركة عمّان للصناعات الدوائية"
        } pageKey="board"
      />

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 bg-primary/5 rounded-full px-4 py-2 mb-4">
              <Award className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                {lang === "en" ? "Governance & Oversight" : "الحوكمة والرقابة"}
              </span>
            </div>
            <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              {lang === "en"
                ? "Amman Pharmaceutical Industries (API) was established in 1989 as one of the first pharmaceutical companies in the MENA region to pioneer the production of niche branded generics in the therapeutic areas of Ophthalmology, ENT, Respiratory, and Dermatology."
                : "تأسست شركة عمّان للصناعات الدوائية عام 1989 كواحدة من أوائل شركات الأدوية في منطقة الشرق الأوسط وشمال أفريقيا الرائدة في إنتاج الأدوية الجنيسة ذات العلامات التجارية المتخصصة في مجالات طب العيون والأنف والأذن والحنجرة والجهاز التنفسي والأمراض الجلدية."}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {boardMembers.map((member, index) => (
              <Card
                key={index}
                className={`p-8 ${index === 0 ? "sm:col-span-2 lg:col-span-1" : ""}`}
                data-testid={`card-board-member-${index}`}
              >
                <div className="flex flex-col items-center text-center">
                  <Avatar className="h-24 w-24 mb-5 text-2xl">
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {(lang === "ar" ? member.nameAr : member.nameEn)
                        .split(" ")
                        .filter((n) => !["Dr.", "Dr", "Eng."].includes(n))
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="text-lg font-bold mb-1" data-testid={`text-board-name-${index}`}>
                    {lang === "ar" ? member.nameAr : member.nameEn}
                  </h3>
                  <p className="text-sm text-primary font-medium mb-4" data-testid={`text-board-title-${index}`}>
                    {lang === "ar" ? member.titleAr : member.titleEn}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4" data-testid={`text-board-bio-${index}`}>
                    {lang === "ar" ? member.bioAr : member.bioEn}
                  </p>
                  <div className="pt-4 border-t w-full">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                      {lang === "en" ? "Qualifications" : "المؤهلات"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {lang === "ar" ? member.qualificationsAr : member.qualificationsEn}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
