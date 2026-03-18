import { db } from "../server/db";
import { newsArticles } from "../shared/schema";
import { GoogleGenAI } from "@google/genai";

const aiClient = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: { apiVersion: "", baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL },
});

const SYSTEM_INSTRUCTION = `You are a professional pharmaceutical translator for Amman Pharmaceutical Industries.
GLOSSARY: "Amman Pharma"→"عمان فارما", "API" (company)→"عمان فارما". Return ONLY translated text.`;

async function tr(text: string, dir: "en-to-ar" | "ar-to-en"): Promise<string> {
  if (!text || text.trim().length < 3) return text;
  const r = await aiClient.models.generateContent({
    model: "gemini-2.5-flash",
    config: { systemInstruction: SYSTEM_INSTRUCTION },
    contents: `Translate ${dir === "en-to-ar" ? "to Arabic" : "to English"}. Return ONLY translation:\n\n${text.slice(0, 1500)}`,
  });
  return r.text?.trim() || text;
}

function slugEn(t: string) { return t.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").slice(0, 80); }
function slugAr(t: string) { return t.replace(/[^\u0600-\u06FF\s\d-]/g, "").trim().replace(/\s+/g, "-").slice(0, 100); }

const remaining = [
  {
    date: "2022-02-02",
    titleEn: "Be Long Hair Tonic Spray for Men",
    summaryEn: "Be Long hair tonic spray (Dexpanthenol) safety and efficacy in men. The American Academy of Dermatology states that the average person can expect to lose between 50 and 100 hairs per day. Be Long helps combat hair loss with its proven Dexpanthenol (Vitamin B5) formula.",
    contentEn: "Be Long Hair Tonic Spray for Men – Dexpanthenol Safety and Efficacy\n\nThe American Academy of Dermatology (AAD) states that the average person can expect to lose between 50 and 100 hairs per day on average.\n\nBe Long for Men contains Dexpanthenol (Vitamin B5) which:\n- Strengthens hair follicles\n- Increases hair density and thickness\n- Reduces hair breakage\n- Promotes new hair growth\n\nApply Be Long Hair Tonic Spray directly to the scalp daily for best results.\n\n#BeLong #Dexpanthenol #HairCare #AmmanPharma",
    lang: "en" as const, image: null,
  },
  {
    date: "2022-01-30",
    titleEn: "Happy 60th Birthday to His Majesty King Abdullah II",
    lang: "ar" as const,
    titleAr: "عيد ميلاد جلالة الملك الستين",
    summaryAr: "في عيد ميلاد جلالة الملك الستين، تهنئ شركة عمان للصناعات الدوائية جلالته وتتمنى له موفور الصحة والعافية.",
    contentAr: "في عيد ميلاد جلالة الملك الستين، تهنئ شركة عمان للصناعات الدوائية جلالته وتتمنى له موفور الصحة والعافية وأن يحفظه الله للأردنيين قائداً وسنداً.\n\nمهنئين الأردن وشعبه الأبي بهذه المناسبة الوطنية السعيدة.\n\n#عيد_ميلاد_جلالة_الملك #الأردن #عمان_فارما",
    image: null,
  },
  {
    date: "2022-01-08",
    titleEn: "Be Long Hair Tonic Spray for Women",
    summaryEn: "Be Long hair tonic spray (Dexpanthenol) for women. Powered by Vitamin B5, Be Long helps women combat hair loss, strengthen follicles, and achieve healthier hair.",
    contentEn: "Be Long Hair Tonic Spray for Women – Dexpanthenol Safety and Efficacy\n\nBe Long for Women contains Dexpanthenol (Vitamin B5) which:\n- Nourishes hair follicles from root to tip\n- Increases hair volume and density\n- Strengthens hair and reduces breakage\n- Promotes healthy hair growth\n- Improves hair texture and shine\n\nApply to the scalp daily for best results.\n\n#BeLong #Dexpanthenol #WomensHair #AmmanPharma",
    lang: "en" as const, image: null,
  },
  {
    date: "2021-12-07",
    titleEn: "Serving Patients Across the Arab World",
    lang: "ar" as const,
    titleAr: "خدمة المرضى في الوطن العربي",
    summaryAr: "ترسيخاً لرسالة شركة عمان للصناعات الدوائية بخدمة المرضى في الوطن العربي والتأكيد على وصول أدويتها إلى جميع الدول العربية.",
    contentAr: "ترسيخاً لرسالة شركة عمان للصناعات الدوائية بخدمة المرضى في الوطن العربي، تواصل الشركة توسيع شبكة توزيعها لضمان وصول منتجاتها عالية الجودة إلى أكبر عدد من المرضى في جميع الدول العربية.\n\n#عمان_فارما #الوطن_العربي",
    image: null,
  },
  {
    date: "2021-11-15",
    titleEn: "Honoring Ceremony for Dr. Mohammad Al-Atrash",
    lang: "ar" as const,
    titleAr: "حفل تكريم الدكتور محمد الأطرش",
    summaryAr: "أُقيم حفل تكريم الدكتور محمد الأطرش، مؤسس شركة عمان للصناعات الدوائية، تقديراً لمسيرته في بناء الصناعة الدوائية الأردنية.",
    contentAr: "رُعيَ حفل تكريم الدكتور محمد الأطرش، مؤسس شركة عمان للصناعات الدوائية، تقديراً لمسيرته الحافلة بالإنجازات في مجال الصناعة الدوائية وإسهاماته في بناء قطاع دوائي وطني رائد.\n\n#تكريم #عمان_فارما #الدكتور_محمد_الأطرش",
    image: null,
  },
  {
    date: "2021-11-11",
    titleEn: "Amman Pharma Introduces New Interactive Employee Activities",
    lang: "ar" as const,
    titleAr: "استحداث أنشطة جديدة",
    summaryAr: "استحداث أنشطة جديدة وأنشطة تفاعلية داخل شركة عمان للصناعات الدوائية لتعزيز روح المشاركة بين الموظفين.",
    contentAr: "من باب استحداث أنشطة جديدة واستجابةً لتطور بيئة العمل وخلق أنشطة تفاعلية داخل الشركة وتعزيز روح المشاركة، قام موظفو شركة عمان للصناعات الدوائية بتنظيم مجموعة من الأنشطة المميزة التي تقوّي العلاقات بين الفريق وترفع الروح المعنوية.\n\n#عمان_فارما #فريق_العمل",
    image: null,
  },
  {
    date: "2021-10-21",
    titleEn: "Amman Pharma Signs Technology Transfer Agreement with Hikma",
    lang: "ar" as const,
    titleAr: "اتفاقية شركة عمان مع الحكمة",
    summaryAr: "وقّعت مجموعة الحكمة الدوائية اتفاقية نقل التكنولوجيا والترخيص مع شركة عمان للصناعات الدوائية في شراكة استراتيجية لتعزيز الصناعة الدوائية الأردنية.",
    contentAr: "وقّعت مجموعة الحكمة الدوائية اتفاقية نقل التكنولوجيا والترخيص مع شركة عمان للصناعات الدوائية، مما يُعزز قدرات الشركة التصنيعية ويوسّع محفظتها المنتجاتية ويدعم الصناعة الدوائية الوطنية.\n\n#عمان_فارما #الحكمة #شراكة_استراتيجية",
    image: null,
  },
  {
    date: "2021-10-20",
    titleEn: "Your Health is Our Specialty – New Social Media Platforms Launch",
    lang: "ar" as const,
    titleAr: "صحتك هي تخصصنا",
    summaryAr: "لأن صحتك هي تخصصنا، أطلقنا منصات جديدة على شبكات التواصل الاجتماعي لخدمة احتياجاتك الصحية وتزويدك بأحدث المعلومات الطبية والصيدلانية.",
    contentAr: "لأن صحتك هي تخصصنا، أطلقنا العديد من المنصات الجديدة على شبكات التواصل الاجتماعي مثل Facebook وInstagram، المخصصة لخدمة احتياجاتك الصحية وتزويدك بأحدث المعلومات الطبية والصيدلانية. تابعونا وكونوا على تواصل دائم مع فريق عمان فارما.\n\n#عمان_فارما #صحتك_تخصصنا",
    image: null,
  },
  {
    date: "2021-10-17",
    titleEn: "Amman Pharma Contributes to Improving Educational Quality at Pharmacy Colleges",
    lang: "ar" as const,
    titleAr: "تحسين جودة مخرجات العملية التعليمية",
    summaryAr: "إيماناً بتحسين جودة مخرجات العملية التعليمية، نظّمت شركة عمان للصناعات الدوائية محاضرات توعوية لطلبة كليات الصيدلة حول مخاطر الأدوية المزيفة.",
    contentAr: "إيماناً من شركة عمان للصناعات الدوائية بتحسين جودة مخرجات العملية التعليمية وبضرورة توعية طلبة كليات الصيدلة بمخاطر الأدوية المزيّفة، عُقدت محاضرات توعوية متخصصة بالتعاون مع كليات الصيدلة في عدد من الجامعات الأردنية.\n\nتلتزم شركة عمان فارما بدعم التعليم الصيدلاني وتأهيل الجيل القادم من الصيادلة.\n\n#عمان_فارما #التعليم_الصيدلاني",
    image: null,
  },
];

async function run() {
  for (const art of remaining) {
    console.log(`Processing: ${art.titleEn}`);
    
    let titleAr = (art as any).titleAr || "";
    let summaryEn = (art as any).summaryEn || "";
    let summaryAr = (art as any).summaryAr || "";
    let contentEn = (art as any).contentEn || "";
    let contentAr = (art as any).contentAr || "";
    
    if (art.lang === "en") {
      titleAr = await tr(art.titleEn, "en-to-ar");
      summaryAr = await tr(summaryEn, "en-to-ar");
      contentAr = await tr(contentEn, "en-to-ar");
    } else {
      summaryEn = await tr(summaryAr, "ar-to-en");
      contentEn = await tr(contentAr, "ar-to-en");
    }
    
    const [r] = await db.insert(newsArticles).values({
      titleEn: art.titleEn,
      titleAr: titleAr || art.titleEn,
      slugEn: slugEn(art.titleEn),
      slugAr: slugAr(titleAr),
      summaryEn: summaryEn || null,
      summaryAr: summaryAr || null,
      contentEn: contentEn || null,
      contentAr: contentAr || null,
      image: art.image,
      publishedAt: new Date(art.date),
      isArManuallyEdited: art.lang === "ar",
    }).returning({ id: newsArticles.id });
    
    console.log(`  ✓ ${r.id}`);
  }
  console.log("\n✅ Done!");
}
run().catch(console.error);
