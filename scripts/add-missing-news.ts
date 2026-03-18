import { db } from "../server/db";
import { newsArticles } from "../shared/schema";
import { GoogleGenAI } from "@google/genai";

const aiClient = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: { apiVersion: "", baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL },
});

const SYSTEM_INSTRUCTION = `You are a professional medical and pharmaceutical translator for Amman Pharmaceutical Industries (عمان فارما).

FIXED GLOSSARY:
- "Amman Pharma" → "عمان فارما"
- "Amman Pharmaceutical Industries" → "عمان فارما"
- "API" (the company) → "عمان فارما"

Use formal Modern Standard Arabic. Return ONLY the translated text, no commentary.`;

function fixBrands(text: string): string {
  return text
    .replace(/\bAmman Pharma\b/gi, "عمان فارما")
    .replace(/\bAmman Pharmaceutical Industries\b/gi, "عمان فارما")
    .replace(/\bAPI\b(?!\s*[a-z])/g, "عمان فارما")
    .replace(/واجهة برمجة التطبيقات/g, "عمان فارما")
    .replace(/واجهة برمجة تطبيقات/g, "عمان فارما");
}

async function translate(text: string, dir: "en-to-ar" | "ar-to-en", ctx: string): Promise<string> {
  if (!text || text.trim().length < 3) return text;
  const dirLabel = dir === "en-to-ar" ? "from English to formal Arabic" : "from Arabic to formal English";
  const r = await aiClient.models.generateContent({
    model: "gemini-2.5-flash",
    config: { systemInstruction: SYSTEM_INSTRUCTION },
    contents: `Translate this pharmaceutical news ${ctx} ${dirLabel}. Return ONLY the translation:\n\n${text.slice(0, 2000)}`,
  });
  const result = r.text?.trim() || text;
  return fixBrands(result);
}

function makeSlugEn(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}
function makeSlugAr(title: string): string {
  return title.replace(/[^\u0600-\u06FF\s\d-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 100);
}

// All 17 missing articles
const missingArticles = [
  {
    date: "2024-11-18",
    titleEn: "The 15th International Conference of the Jordanian Ophthalmological Society",
    lang: "en",
    summaryEn: "Amman Pharmaceutical Industries Company proudly participated in the 15th International Conference of the Jordanian Ophthalmological Society, which concluded its activities after four days of excellence and innovation. The conference was a unique opportunity to discuss the latest developments in ophthalmology and eye surgery, with the participation of an elite group of ophthalmologists from Jordan, Arab and foreign countries.",
    contentEn: "Amman Pharmaceutical Industries Company proudly participated in the 15th International Conference of the Jordanian Ophthalmological Society, which concluded its activities after four days of excellence and innovation.\n\nThe conference was a unique opportunity to discuss the latest developments in ophthalmology and eye surgery, with the participation of an elite group of ophthalmologists from Jordan, Arab and foreign countries.\n\nAmman Pharmaceutical Industries Company was keen to showcase its latest products and innovative technologies that serve the ophthalmology sector, affirming its commitment to supporting this vital field.\n\n#Amman_Pharmaceutical_Industry_Company #Ophthalmology #Innovation_and_Excellence",
    image: null,
  },
  {
    date: "2024-03-03",
    titleEn: "Amman Company participates in the Tunisian Eye Conference",
    lang: "en",
    summaryEn: "Amman Pharmaceutical Industries Company participated in the 41st annual conference of the Tunisian Society of Ophthalmology, bringing together experts and doctors specialized in ophthalmology and eye surgery from various Arab and African countries.",
    contentEn: "Amman Pharmaceutical Industries Company participated in the 41st annual conference of the Tunisian Society of Ophthalmology, which brings together experts and doctors specialized in the field of ophthalmology and eye surgery from various Arab and African countries, in addition to the participation of a number of experts from other countries.\n\nIt is worth noting that Amman Pharmaceutical Industries Company has a large portfolio of products specialized in treating eye diseases, which is a major distinction that led to the emergence of its products in the Tunisian market and other markets in the Middle East and South Africa.\n\nThe conference covered a group of topics related to the field of ophthalmology and eye surgery, including cataract surgeries, retinal detachment, and corneal surgery, in addition to reviewing the latest therapeutic and surgical techniques in this field.\n\n#AmmanPharma #opthalmologist #tunisia",
    image: "https://ammanpharma.com/wp-content/uploads/2024/03/Tounes3.jpg",
  },
  {
    date: "2023-05-24",
    titleEn: "Belong: Discover the Power of Natural HairCare with Dexpanthenol",
    lang: "en",
    summaryEn: "Belong is your trusted destination for premium hair care solutions. Our products are powered by Dexpanthenol (Vitamin B5), Jojoba Oil, and Castor Oil – ingredients scientifically proven to strengthen hair, promote growth, and restore vitality.",
    contentEn: "Belong | Discover the Power of Natural Beauty with Dexpanthenol (Vitamin B5), Jojoba Oil, and Castor Oil\n\nBelong is your trusted destination for premium hair care solutions. Our products are powered by Dexpanthenol (Vitamin B5), Jojoba Oil, and Castor Oil – ingredients scientifically proven to strengthen hair, promote growth, and restore vitality.\n\nDexpanthenol (Vitamin B5) strengthens hair and improves moisture retention. Jojoba Oil nourishes the scalp and conditions hair strands. Castor Oil promotes hair growth and reduces breakage.\n\nExperience the transformation with Belong – because your hair deserves nothing but the best.\n\n#BeLong #Dexpanthenol #HairCare #API #AmmanPharma",
    image: null,
  },
  {
    date: "2023-02-01",
    titleEn: "Bioventure and Amman Pharma Sign Exclusive Licensing Agreement for Aflibercept Biosimilar",
    lang: "en",
    summaryEn: "Bioventure and Amman Pharmaceutical Industries signed an exclusive licensing agreement for the commercialization of Aflibercept Biosimilar in the Levant region.",
    contentEn: "We are delighted to announce that Bioventure and Amman Pharmaceutical Industries signed an exclusive licensing agreement for the commercialization of Aflibercept Biosimilar in the Levant region.\n\nThis strategic partnership marks an important milestone in our commitment to providing patients in the region with access to innovative and affordable biologic treatments.\n\nAflibercept Biosimilar is used in the treatment of eye conditions including wet age-related macular degeneration and diabetic macular edema.\n\n#GlobalOneHealthcare #Bioventure #AmmanPharmaceuticalIndustries #AmmanPharma",
    image: null,
  },
  {
    date: "2023-01-12",
    titleEn: "Dubai International Pharmaceutical Conference and Exhibition DUPHAT 2023",
    lang: "ar",
    titleAr: "مؤتمر ومعرض دبي الدولي للصيدلة DUPHAT 2023",
    summaryAr: "شاركت شركة عمان للصناعات الدوائية ضمن مؤتمر ومعرض دبي الدولي للصيدلة DUPHAT 2023، إذ يُعدّ هذا الحدث الصيدلاني الأكبر من نوعه في منطقة الشرق الأوسط وشمال أفريقيا.",
    contentAr: "شاركت شركة عمان للصناعات الدوائية ضمن مؤتمر ومعرض دبي الدولي للصيدلة DUPHAT 2023، إذ يُعدّ هذا الحدث الصيدلاني الأكبر من نوعه في منطقة الشرق الأوسط وشمال أفريقيا.\n\nيُعدّ DUPHAT من أبرز الفعاليات الصيدلانية التي تجمع المختصين والمصنّعين والموزعين من جميع أنحاء العالم، وتمثّل مشاركة عمان فارما فيه تأكيداً على حضورها الفاعل في الأسواق الإقليمية والدولية.\n\n#عمان_فارما #DUPHAT2023 #دبي",
    image: null,
  },
  {
    date: "2022-04-07",
    titleEn: "Invitation to the Annual General Assembly",
    lang: "ar",
    titleAr: "دعوة للجمعية العمومية العادية",
    summaryAr: "تدعو شركة عمان للصناعات الدوائية المساهمين الكرام لحضور اجتماع الجمعية العمومية العادية.",
    contentAr: "التاريخ: 7/4/2022\n\nالسيد المساهم/المساهمة المحترم\n\nالموضوع: دعوة للجمعية العمومية العادية\n\nتحية طيبة وبعد، يسرني دعوتكم لحضور اجتماع الجمعية العمومية العادية لشركة عمان للصناعات الدوائية، وذلك لمناقشة جدول الأعمال المعد لهذا الغرض.\n\nنرجو التكرم بالحضور في الموعد المحدد.\n\nمع خالص التقدير،\nإدارة شركة عمان للصناعات الدوائية",
    image: null,
  },
  {
    date: "2022-02-08",
    titleEn: "Dexpanthenol: Efficacy in the Treatment of Hair Loss",
    lang: "en",
    summaryEn: "Dexpanthenol safety and efficacy in treatment of hair loss. Hair is far more complex than it appears on the surface. It plays a vital role in the appearance of both men and women, and helps to transmit sensory information as well as regulate body temperature.",
    contentEn: "Dexpanthenol Safety and Efficacy in Treatment of Hair Loss\n\nHair is far more complex than it appears on the surface. We all know that it not only plays a vital role in the appearance of both men and women, but it also helps to transmit sensory information as well as regulate body temperature.\n\nHair has two distinct structures – first, the hair follicle, which resides in the skin, and second, the hair shaft, which is what is visible above the scalp.\n\nThe normal hair growth cycle consists of three phases: the anagen phase (growth), the catagen phase (transition), and the telogen phase (resting).\n\nDexpanthenol, the active form of Vitamin B5, has been scientifically shown to strengthen hair strands, improve moisture retention, and reduce breakage. Clinical studies support its effectiveness in treating hair loss in both men and women.\n\nBe Long by Amman Pharma contains Dexpanthenol as its key active ingredient, offering a proven solution for healthier, stronger hair.\n\n#BeLong #Dexpanthenol #HairLoss #AmmanPharma",
    image: null,
  },
  {
    date: "2022-02-02",
    titleEn: "Roya TV Jordan: Success Story of the Jordanian Pharmaceutical Industry",
    lang: "ar",
    titleAr: "جانب من تقرير قناة رؤيا الأردنية",
    summaryAr: "جانب من تقرير قناة رؤيا الأردنية عن قصة نجاح قطاع الصناعة الدوائية الأردنية، حيث تشرّفت شركة عمان للصناعات الدوائية باستضافة القناة والتحدث عن نجاح الشركة والقطاع الصيدلاني الأردني.",
    contentAr: "جانب من تقرير قناة رؤيا الأردنية عن قصة نجاح قطاع الصناعة الدوائية الأردنية، حيث تشرّفت شركة عمان للصناعات الدوائية باستضافة القناة والتحدث عن نجاح الشركة والقطاع الصيدلاني الأردني.\n\nاستضافت القناة مسؤولي الشركة لإجراء حوار معمّق حول التجربة الرائدة لشركة عمان فارما في مجال الصناعات الدوائية، والدور الذي تؤديه في دعم الاقتصاد الوطني وتوفير فرص العمل، فضلاً عن إسهاماتها في تطوير القطاع الصحي على المستويين المحلي والإقليمي.\n\n#عمان_فارما #رؤيا #الصناعة_الدوائية_الأردنية",
    image: null,
  },
  {
    date: "2022-02-02",
    titleEn: "Be Long Hair Tonic Spray for Men",
    lang: "en",
    summaryEn: "Be Long hair tonic spray (Dexpanthenol) safety and efficacy in men. The American Academy of Dermatology states that the average person can expect to lose between 50 and 100 hairs per day – Be Long helps combat hair loss with its proven active ingredient.",
    contentEn: "Be Long Hair Tonic Spray for Men – Dexpanthenol Safety and Efficacy\n\nLet's start first with hair loss and what is considered normal. The American Academy of Dermatology (AAD) states that the average person can expect to lose between 50 and 100 hairs per day on the normal average. This is considered perfectly normal as it occurs following the end of the hair growth cycle.\n\nThe hair growth cycle is made up of three phases: the anagen phase (active growth), the catagen phase (transition), and the telogen phase (resting/shedding).\n\nBe Long for Men contains Dexpanthenol (Vitamin B5) – a clinically proven ingredient that:\n- Strengthens hair follicles\n- Increases hair density and thickness\n- Reduces hair breakage\n- Promotes new hair growth\n\nFor best results, apply Be Long Hair Tonic Spray directly to the scalp daily.\n\n#BeLong #Dexpanthenol #HairCare #MensHair #AmmanPharma",
    image: null,
  },
  {
    date: "2022-01-30",
    titleEn: "Happy 60th Birthday to His Majesty King Abdullah II",
    lang: "ar",
    titleAr: "عيد ميلاد جلالة الملك الستين",
    summaryAr: "في عيد ميلاد جلالة الملك الستين، تهنئ شركة عمان للصناعات الدوائية جلالته وتتمنى له موفور الصحة والعافية.",
    contentAr: "في عيد ميلاد جلالة الملك الستين، تهنئ شركة عمان للصناعات الدوائية جلالته وتتمنى له موفور الصحة والعافية وأن يحفظه الله للأردنيين قائداً وسنداً.\n\nمهنئين الأردن وشعبه الأبيّ بهذه المناسبة الوطنية السعيدة، ونتطلع إلى مزيد من الإنجازات في ظل القيادة الهاشمية الرشيدة.\n\n#عيد_ميلاد_جلالة_الملك #الأردن #عمان_فارما",
    image: null,
  },
  {
    date: "2022-01-08",
    titleEn: "Be Long Hair Tonic Spray for Women",
    lang: "en",
    summaryEn: "Be Long hair tonic spray (Dexpanthenol) safety and efficacy for women. Powered by Vitamin B5, Be Long helps women combat hair loss, strengthen follicles, and achieve longer, healthier hair.",
    contentEn: "Be Long Hair Tonic Spray for Women – Dexpanthenol Safety and Efficacy\n\nLet's start first with hair loss and what is considered normal. The American Academy of Dermatology (AAD) states that the average person can expect to lose between 50 and 100 hairs per day. This is considered perfectly normal as it occurs following the end of the hair growth cycle.\n\nFor women, hair loss can be particularly distressing and may be caused by hormonal changes, nutritional deficiencies, or stress. Be Long addresses these concerns with its scientifically proven formula.\n\nBe Long for Women contains Dexpanthenol (Vitamin B5) which:\n- Nourishes hair follicles from root to tip\n- Increases hair volume and density\n- Strengthens hair and reduces breakage\n- Promotes healthy hair growth\n- Improves hair texture and shine\n\nFor best results, apply Be Long Hair Tonic Spray to the scalp daily, gently massaging to stimulate circulation.\n\n#BeLong #Dexpanthenol #HairCare #WomensHair #AmmanPharma",
    image: null,
  },
  {
    date: "2021-12-07",
    titleEn: "Serving Patients Across the Arab World",
    lang: "ar",
    titleAr: "خدمة المرضى في الوطن العربي",
    summaryAr: "ترسيخاً لرسالة شركة عمان للصناعات الدوائية بخدمة المرضى في الوطن العربي والتأكيد على وصول أدويتها إلى جميع الدول العربية الشقيقة.",
    contentAr: "ترسيخاً لرسالة شركة عمان للصناعات الدوائية بخدمة المرضى في الوطن العربي والتأكيد على وصول أدويتها إلى جميع الدول العربية الشقيقة.\n\nأعلنت وزارة الصحة والسكان في إحدى الدول العربية الشقيقة عن تسجيل وتسويق منتجات شركة عمان للصناعات الدوائية في أسواقها، مما يُعزز حضور الشركة الإقليمي ويؤكد التزامها بتوفير الدواء الفعّال والآمن للمرضى في جميع أنحاء المنطقة العربية.\n\nتواصل عمان فارما توسيع شبكة توزيعها لضمان وصول منتجاتها عالية الجودة إلى أكبر عدد ممكن من المرضى.\n\n#عمان_فارما #الوطن_العربي #الصناعة_الدوائية",
    image: null,
  },
  {
    date: "2021-11-15",
    titleEn: "Honoring Ceremony for Dr. Mohammad Al-Atrash",
    lang: "ar",
    titleAr: "حفل تكريم الدكتور محمد الأطرش",
    summaryAr: "رعى عطوفة الأستاذ الدكتور نزار مهيدات مدير عام المؤسسة العامة للغذاء والدواء حفل تكريم الدكتور محمد الأطرش مؤسس شركة عمان للصناعات الدوائية.",
    contentAr: "رعى عطوفة الأستاذ الدكتور نزار مهيدات، مدير عام المؤسسة العامة للغذاء والدواء، وبحضور موظفي المؤسسة العامة للغذاء والدواء، حفلَ تكريم الدكتور محمد الأطرش، مؤسس شركة عمان للصناعات الدوائية وأحد رواد الصناعة الدوائية في الأردن.\n\nوقد أُقيمت هذه الفعالية تقديراً لمسيرته الحافلة بالإنجازات في مجال الصناعة الدوائية، وإسهاماته الكبيرة في بناء قطاع دوائي وطني رائد على المستويين الإقليمي والدولي.\n\nيُعدّ الدكتور الأطرش أحد المؤسسين والرواد الذين رسّخوا حضور الصناعة الدوائية الأردنية على الخريطة العالمية.\n\n#تكريم #عمان_فارما #الدكتور_محمد_الأطرش",
    image: null,
  },
  {
    date: "2021-11-11",
    titleEn: "Amman Pharma Introduces New Interactive Activities for Employees",
    lang: "ar",
    titleAr: "استحداث أنشطة جديدة",
    summaryAr: "من باب استحداث أنشطة جديدة واستجابةً لتطور بيئة العمل وخلق أنشطة تفاعلية داخل الشركة وتعزيز روح المشاركة، قام موظفو شركة عمان للصناعات الدوائية بتنظيم أنشطة مميزة.",
    contentAr: "من باب استحداث أنشطة جديدة، واستجابةً لتطور بيئة العمل وخلق أنشطة تفاعلية داخل الشركة وتعزيز روح المشاركة، قام موظفو وموظفات شركة عمان للصناعات الدوائية بتنظيم مجموعة من الأنشطة المميزة.\n\nتهدف هذه الأنشطة إلى تقوية أواصر العلاقات بين الفريق، ورفع الروح المعنوية، وتعزيز الإنتاجية في بيئة عمل أكثر حيوية وتفاعلاً.\n\nتؤمن شركة عمان فارما بأن الموظف هو أهم أصولها، وتسعى دائماً إلى توفير بيئة عمل محفّزة ومثرية.\n\n#عمان_فارما #فريق_العمل #بيئة_العمل",
    image: null,
  },
  {
    date: "2021-10-21",
    titleEn: "Amman Pharma Signs Technology Transfer and Licensing Agreement with Hikma",
    lang: "ar",
    titleAr: "اتفاقية شركة عمان مع الحكمة",
    summaryAr: "وقّعت مجموعة الحكمة الدوائية اتفاقية نقل التكنولوجيا والترخيص مع شركة عمان للصناعات الدوائية، في خطوة استراتيجية لتعزيز الصناعة الدوائية الأردنية.",
    contentAr: "وقّعت مجموعة \"الحكمة\" الدوائية اتفاقية نقل التكنولوجيا والترخيص مع شركة \"عمّان\" للصناعات الدوائية.\n\nوقالت مجموعة \"الحكمة\" في بيان صحفي إنه بموجب هذه الاتفاقية الاستراتيجية، ستتمكن عمان فارما من إنتاج وتسويق منتجات دوائية محددة بموجب ترخيص خاص، مما يُعزز قدرات الشركة التصنيعية ويوسّع محفظتها المنتجاتية.\n\nتعكس هذه الشراكة التزام شركتَي الحكمة وعمان فارما بدعم الصناعة الدوائية الوطنية وتعزيز التعاون بين الشركات الأردنية الرائدة.\n\n#عمان_فارما #الحكمة #شراكة_استراتيجية #الصناعة_الدوائية",
    image: null,
  },
  {
    date: "2021-10-20",
    titleEn: "Your Health is Our Specialty – New Social Media Platforms Launch",
    lang: "ar",
    titleAr: "صحتك هي تخصصنا",
    summaryAr: "لأن صحتك هي تخصصنا، أطلقنا العديد من المنصات الجديدة على شبكات التواصل الاجتماعي المختلفة مثل Facebook وInstagram، المخصصة لخدمة احتياجاتك الصحية.",
    contentAr: "لأن صحتك هي تخصصنا…\n\nأطلقنا العديد من المنصات الجديدة على شبكات التواصل الاجتماعي المختلفة مثل Facebook وInstagram، المخصصة لخدمة احتياجاتك الصحية وتزويدك بأحدث المعلومات الطبية والصيدلانية.\n\nسواء كنت تبحث عن معلومات حول منتجاتنا أو تحتاج إلى نصائح طبية متخصصة، فإن منصاتنا الجديدة توفر لك المحتوى الطبي الموثوق في متناول يدك.\n\nتابعونا وكونوا على تواصل دائم مع فريق عمان فارما المتخصص.\n\n#عمان_فارما #صحتك_تخصصنا #الصحة #الدواء",
    image: null,
  },
  {
    date: "2021-10-17",
    titleEn: "Amman Pharma Contributes to Improving Educational Quality at Pharmacy Colleges",
    lang: "ar",
    titleAr: "تحسين جودة مخرجات العملية التعليمية",
    summaryAr: "إيماناً من شركة عمان للصناعات الدوائية بتحسين جودة مخرجات العملية التعليمية وبضرورة توعية طلبة كليات الصيدلة بمخاطر الأدوية المزيّفة.",
    contentAr: "إيماناً من شركة عَمّانُ للصناعات الدوائية بتحسين جودة مخرجات العملية التعليمية، وبضرورة توعية طلبة كليات الصيدلة بمخاطر الأدوية المزيّفة، عُقدت محاضرات توعوية متخصصة بالتعاون مع كليات الصيدلة في عدد من الجامعات الأردنية.\n\nتناولت المحاضرات المواضيع التالية:\n- مخاطر الأدوية المزيّفة وكيفية كشفها\n- دور الصيدلاني في حماية المريض\n- معايير الجودة في الصناعة الدوائية الأردنية\n- التجربة الرائدة لعمان فارما في إنتاج الأدوية عالية الجودة\n\nتلتزم شركة عمان فارما بدعم التعليم الصيدلاني وتأهيل جيل جديد من الصيادلة القادرين على النهوض بالقطاع الصحي.\n\n#عمان_فارما #التعليم_الصيدلاني #جودة_الدواء",
    image: null,
  },
];

async function insertArticles() {
  console.log(`Inserting ${missingArticles.length} missing articles...`);
  
  for (const art of missingArticles) {
    console.log(`\nProcessing: ${art.titleEn}`);
    
    let titleEn = art.titleEn;
    let titleAr = (art as any).titleAr || "";
    let summaryEn = (art as any).summaryEn || "";
    let summaryAr = (art as any).summaryAr || "";
    let contentEn = (art as any).contentEn || "";
    let contentAr = (art as any).contentAr || "";
    
    if (art.lang === "en") {
      // Translate EN → AR
      if (!titleAr) titleAr = await translate(titleEn, "en-to-ar", "title");
      if (!summaryAr && summaryEn) summaryAr = await translate(summaryEn, "en-to-ar", "summary");
      if (!contentAr && contentEn) contentAr = await translate(contentEn, "en-to-ar", "article body");
    } else {
      // Translate AR → EN
      if (titleAr && !summaryEn && !contentEn) {
        summaryEn = await translate(summaryAr, "ar-to-en", "summary");
        contentEn = await translate(contentAr, "ar-to-en", "article body");
      }
    }
    
    const slugEn = makeSlugEn(titleEn);
    const slugAr = makeSlugAr(titleAr);
    
    const [inserted] = await db.insert(newsArticles).values({
      titleEn,
      titleAr: titleAr || titleEn,
      slugEn: slugEn || null,
      slugAr: slugAr || null,
      summaryEn: summaryEn || null,
      summaryAr: summaryAr || null,
      contentEn: contentEn || null,
      contentAr: contentAr || null,
      image: art.image || null,
      publishedAt: new Date(art.date),
      isArManuallyEdited: art.lang === "ar",
    }).returning({ id: newsArticles.id });
    
    console.log(`  ✓ Inserted: ${inserted.id}`);
  }
  
  console.log("\n✅ Done! All missing articles inserted.");
}

insertArticles().catch(console.error);
