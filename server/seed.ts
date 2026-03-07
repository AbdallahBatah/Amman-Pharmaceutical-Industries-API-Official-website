import { db } from "./db";
import { products, newsArticles, leaders } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingProducts = await db.select({ id: products.id }).from(products).limit(1);
  if (existingProducts.length > 0) return;

  const productData = [
    { nameEn: "Acne Mafee", nameAr: "أكني مافي", category: "Skin Care", descriptionEn: "Skin cream for acne treatment", descriptionAr: "كريم للبشرة لعلاج حب الشباب" },
    { nameEn: "Apicort", nameAr: "أبيكورت", category: "Eye Care", descriptionEn: "Eye drops for steroid-responsive conditions", descriptionAr: "قطرات عيون للحالات المستجيبة للستيرويد" },
    { nameEn: "Apicort Forte", nameAr: "أبيكورت فورت", category: "Eye Care", descriptionEn: "Forte strength eye drops", descriptionAr: "قطرات عيون بقوة فورت" },
    { nameEn: "Apiclof", nameAr: "أبيكلوف", category: "Eye Care", descriptionEn: "Anti-inflammatory eye drops", descriptionAr: "قطرات عيون مضادة للالتهابات" },
    { nameEn: "Apicrom", nameAr: "أبيكروم", category: "Eye Care", descriptionEn: "Eye/Nose drops for allergies", descriptionAr: "قطرات عيون/أنف للحساسية" },
    { nameEn: "Apidex", nameAr: "أبيدكس", category: "Eye Care", descriptionEn: "Ophthalmic solution", descriptionAr: "محلول عيون" },
    { nameEn: "Apidexol Elixir", nameAr: "أبيدكسول إكسير", category: "Eye Care", descriptionEn: "Oral elixir preparation", descriptionAr: "مستحضر إكسير فموي" },
    { nameEn: "Apiflox", nameAr: "أبيفلوكس", category: "Eye Care", descriptionEn: "Antibiotic eye drops", descriptionAr: "قطرات عيون مضاد حيوي" },
    { nameEn: "Apifrin", nameAr: "أبيفرين", category: "Eye Care", descriptionEn: "Decongestant eye drops", descriptionAr: "قطرات عيون مزيلة للاحتقان" },
    { nameEn: "Apigen", nameAr: "أبيجين", category: "Eye Care", descriptionEn: "Antibiotic ophthalmic ointment", descriptionAr: "مرهم عيون مضاد حيوي" },
    { nameEn: "Apigen Oint", nameAr: "أبيجين مرهم", category: "Eye Care", descriptionEn: "Ophthalmic ointment", descriptionAr: "مرهم عيون" },
    { nameEn: "Apihist", nameAr: "أبيهست", category: "Eye Care", descriptionEn: "Antihistamine eye drops", descriptionAr: "قطرات عيون مضادة للهستامين" },
    { nameEn: "Apilast", nameAr: "أبيلاست", category: "Eye Care", descriptionEn: "Mast cell stabilizer eye drops", descriptionAr: "قطرات عيون مثبت خلايا البدينة" },
    { nameEn: "Apilerg", nameAr: "أبيلرج", category: "Eye Care", descriptionEn: "Anti-allergic eye drops", descriptionAr: "قطرات عيون مضادة للحساسية" },
    { nameEn: "Apisal Nasal Spray", nameAr: "أبيسال بخاخ أنف", category: "Apisal Line", descriptionEn: "Saline nasal spray", descriptionAr: "بخاخ أنف ملحي" },
    { nameEn: "Apisal Baby Nasal Drops", nameAr: "أبيسال قطرات أنف للأطفال", category: "Apisal Line", descriptionEn: "Saline nasal drops for babies", descriptionAr: "قطرات أنف ملحية للأطفال" },
    { nameEn: "Apisal Eye Drops", nameAr: "أبيسال قطرات عيون", category: "Apisal Line", descriptionEn: "Saline eye drops", descriptionAr: "قطرات عيون ملحية" },
    { nameEn: "Apisal Wound Wash", nameAr: "أبيسال غسول جروح", category: "Apisal Line", descriptionEn: "Saline wound wash", descriptionAr: "غسول جروح ملحي" },
    { nameEn: "Apisal Mouth Wash", nameAr: "أبيسال غسول فم", category: "Apisal Line", descriptionEn: "Saline mouth wash", descriptionAr: "غسول فم ملحي" },
    { nameEn: "BeLine Skin Cream", nameAr: "بيلاين كريم بشرة", category: "BeLine", descriptionEn: "Personal care skin cream", descriptionAr: "كريم بشرة للعناية الشخصية" },
    { nameEn: "BeLine Body Lotion", nameAr: "بيلاين لوشن جسم", category: "BeLine", descriptionEn: "Moisturizing body lotion", descriptionAr: "لوشن جسم مرطب" },
    { nameEn: "BeLine Lip Balm", nameAr: "بيلاين بلسم شفاه", category: "BeLine", descriptionEn: "Moisturizing lip balm", descriptionAr: "بلسم شفاه مرطب" },
    { nameEn: "Apimol Ear Drops", nameAr: "أبيمول قطرات أذن", category: "Ear Care", descriptionEn: "Ear drops for pain relief", descriptionAr: "قطرات أذن لتخفيف الألم" },
    { nameEn: "Apiwax Ear Drops", nameAr: "أبيواكس قطرات أذن", category: "Ear Care", descriptionEn: "Ear drops for wax removal", descriptionAr: "قطرات أذن لإزالة الشمع" },
    { nameEn: "Nasosal Nasal Spray", nameAr: "ناسوسال بخاخ أنف", category: "Nasal Care", descriptionEn: "Nasal decongestant spray", descriptionAr: "بخاخ أنف مزيل للاحتقان" },
    { nameEn: "Nasolin Nasal Spray", nameAr: "ناسولين بخاخ أنف", category: "Nasal Care", descriptionEn: "Steroidal nasal spray", descriptionAr: "بخاخ أنف ستيرويدي" },
    { nameEn: "Nasomist Nasal Spray", nameAr: "ناسوميست بخاخ أنف", category: "Nasal Care", descriptionEn: "Moisturizing nasal spray", descriptionAr: "بخاخ أنف مرطب" },
    { nameEn: "Salbutal Inhaler", nameAr: "سالبوتال بخاخ", category: "Respiratory Care", descriptionEn: "Bronchodilator inhaler", descriptionAr: "بخاخ موسع للقصبات" },
    { nameEn: "Apibeclo Inhaler", nameAr: "أبيبيكلو بخاخ", category: "Respiratory Care", descriptionEn: "Corticosteroid inhaler", descriptionAr: "بخاخ كورتيكوستيرويد" },
    { nameEn: "Apiderm Cream", nameAr: "أبيديرم كريم", category: "Skin Care", descriptionEn: "Dermatological cream", descriptionAr: "كريم جلدي" },
    { nameEn: "Apifung Cream", nameAr: "أبيفنج كريم", category: "Skin Care", descriptionEn: "Antifungal cream", descriptionAr: "كريم مضاد للفطريات" },
    { nameEn: "Apicare Hand Sanitizer", nameAr: "أبيكير معقم يدين", category: "Personal Care", descriptionEn: "Antibacterial hand sanitizer", descriptionAr: "معقم يدين مضاد للبكتيريا" },
    { nameEn: "Apicare Shower Gel", nameAr: "أبيكير جل استحمام", category: "Personal Care", descriptionEn: "Gentle shower gel", descriptionAr: "جل استحمام لطيف" },
    { nameEn: "Apisal Nebulizer Solution", nameAr: "أبيسال محلول للتبخير", category: "Medical Device", descriptionEn: "Nebulizer saline solution", descriptionAr: "محلول ملحي للتبخير" },
    { nameEn: "Apisal Contact Lens Solution", nameAr: "أبيسال محلول عدسات لاصقة", category: "Medical Device", descriptionEn: "Contact lens saline solution", descriptionAr: "محلول ملحي للعدسات اللاصقة" },
  ];

  await db.insert(products).values(
    productData.map((p, i) => ({ ...p, sortOrder: i }))
  );

  await db.insert(leaders).values([
    {
      nameEn: "Dr. Mohammad Al-Atrash",
      nameAr: "د. محمد الأطرش",
      titleEn: "Chairman / Non Executive Director",
      titleAr: "رئيس مجلس الإدارة / عضو غير تنفيذي",
      bioEn: "Dr. Mohammad has over 45 years of experience in the pharmaceutical industry in the MENA region having worked and represented multinational companies such as Organon, Eli Lilly, and Squibb. In 1989, equipped with extensive expertise and entrepreneurial initiative, Dr. Mohammad established Amman Pharmaceutical Industries (API).",
      bioAr: "يمتلك الدكتور محمد أكثر من 45 عامًا من الخبرة في صناعة الأدوية في منطقة الشرق الأوسط وشمال أفريقيا حيث عمل ومثل شركات متعددة الجنسيات مثل أورغانون وإيلي ليلي وسكويب. في عام 1989، أسس الدكتور محمد شركة عمّان للصناعات الدوائية.",
      qualificationsEn: "Bachelors in Pharmacy, Cairo University, Egypt | PHD in Pharmacology, USA",
      qualificationsAr: "بكالوريوس صيدلة، جامعة القاهرة، مصر | دكتوراه في علم الأدوية، الولايات المتحدة",
      sortOrder: 0,
    },
    {
      nameEn: "Dr. Fadi Al-Atrash",
      nameAr: "د. فادي الأطرش",
      titleEn: "General Manager / Board Director",
      titleAr: "المدير العام / عضو مجلس الإدارة",
      bioEn: "After receiving his bachelor's degree in Pharmacy from Amman Ahliyah University in 1998, Fadi started his career in sales & marketing at Les Laboratoires SERVIER. He later moved to Saudi Arabia to work as a product manager for Novartis. Dr. Fadi has many years of experience in the industry on both regional and international levels.",
      bioAr: "بعد حصوله على شهادة البكالوريوس في الصيدلة من جامعة عمّان الأهلية عام 1998، بدأ فادي مسيرته المهنية في المبيعات والتسويق في مختبرات سيرفييه. ثم انتقل إلى المملكة العربية السعودية للعمل كمدير منتج في نوفارتس.",
      qualificationsEn: "Bachelors in Pharmacy, Amman Ahliyah University, Jordan | MBA, London, UK",
      qualificationsAr: "بكالوريوس صيدلة، جامعة عمّان الأهلية، الأردن | ماجستير إدارة أعمال، لندن، المملكة المتحدة",
      sortOrder: 1,
    },
    {
      nameEn: "Ismail Al-Atrash",
      nameAr: "إسماعيل الأطرش",
      titleEn: "Deputy General Manager",
      titleAr: "نائب المدير العام",
      bioEn: "Ismail started his career as a consultant for Ernst and Young in Saudi Arabia where he advised leading Saudi corporations. He later worked in the Venture Capital industry. Ismail is a Business Development, Strategy, and Finance expert who also oversees international sourcing and procurement activities.",
      bioAr: "بدأ إسماعيل مسيرته المهنية كمستشار في إرنست ويونغ في المملكة العربية السعودية. ثم عمل في صناعة رأس المال الاستثماري. إسماعيل خبير في تطوير الأعمال والاستراتيجية والمالية.",
      qualificationsEn: "Bachelors in Commerce, McGill University, Canada | MBA, Cass Business School, City University, London",
      qualificationsAr: "بكالوريوس تجارة، جامعة ماكجيل، كندا | ماجستير إدارة أعمال، كلية كاس للأعمال، جامعة سيتي، لندن",
      sortOrder: 2,
    },
    {
      nameEn: "Dr. Alaa Abboud",
      nameAr: "د. علاء عبود",
      titleEn: "Sales & Marketing Director",
      titleAr: "مدير المبيعات والتسويق",
      bioEn: "Alaa started his career in sales & marketing at BMS – UPSA division in 2000. He became the first Field Force manager at JOSWE medical, then Jordan country manager for JORIVER Co. and MENA Regional Manager. Dr. Alaa has many years of experience in pharmaceutical marketing and sales development.",
      bioAr: "بدأ علاء مسيرته المهنية في المبيعات والتسويق في قسم BMS-UPSA عام 2000. أصبح أول مدير قوة ميدانية في JOSWE الطبية، ثم مدير دولة الأردن لشركة JORIVER ومدير إقليمي لمنطقة الشرق الأوسط وشمال أفريقيا.",
      qualificationsEn: "Pharmacy degree with extensive pharmaceutical marketing experience",
      qualificationsAr: "شهادة صيدلة مع خبرة واسعة في تسويق الأدوية",
      sortOrder: 3,
    },
    {
      nameEn: "Dr. Shareefeh Abu Ali",
      nameAr: "د. شريفة أبو علي",
      titleEn: "Technical Director",
      titleAr: "المديرة الفنية",
      bioEn: "Dr. Shareefeh has over 24+ years of experience in the pharmaceutical industry. She started her career working at Amman Pharmaceutical Industries, where she provides strategic and operational leadership across technical departments, and drives continuous improvement. She oversees technology transfer with current Good Manufacturing Practice (cGMP) standards, provides guidance and develops individuals within the organization to maintain a strong manufacturing culture, process improvement, and validation capability recognized for its quality, creative accomplishments, speed of action, and technical expertise.",
      bioAr: "تمتلك الدكتورة شريفة أكثر من 24 عامًا من الخبرة في صناعة الأدوية. بدأت مسيرتها المهنية في شركة عمّان للصناعات الدوائية، حيث تقدم القيادة الاستراتيجية والتشغيلية عبر الأقسام الفنية وتقود التحسين المستمر. تشرف على نقل التكنولوجيا وفقًا لمعايير ممارسات التصنيع الجيدة الحالية (cGMP)، وتقدم التوجيه وتطور الأفراد داخل المؤسسة للحفاظ على ثقافة تصنيع قوية وتحسين العمليات وقدرات التحقق المعترف بها لجودتها وإنجازاتها الإبداعية وسرعة العمل والخبرة الفنية.",
      qualificationsEn: "Bachelors in Pharmacy, Al-Zaytoonah University, Jordan",
      qualificationsAr: "بكالوريوس صيدلة، جامعة الزيتونة، الأردن",
      sortOrder: 4,
    },
  ]);

  await db.insert(newsArticles).values([
    {
      titleEn: "Iraqi KIMADIA Delegation Visits Amman Pharmaceutical Industries",
      titleAr: "وفد كيماديا العراقي يزور شركة عمّان للصناعات الدوائية",
      summaryEn: "A delegation from Iraq's KIMADIA (State Company for Marketing Drugs and Medical Appliances) visited API's manufacturing facilities to explore partnership opportunities.",
      summaryAr: "زار وفد من شركة كيماديا العراقية مرافق التصنيع في الشركة لاستكشاف فرص الشراكة.",
      publishedAt: new Date("2025-09-07"),
    },
    {
      titleEn: "API Committed to Expanding Patient Access with USP",
      titleAr: "التزام الشركة بتوسيع وصول المرضى مع USP",
      summaryEn: "API is committed to expanding patient access to affordable medicines through its partnership with the United States Pharmacopeia (USP).",
      summaryAr: "تلتزم الشركة بتوسيع وصول المرضى إلى الأدوية بأسعار معقولة من خلال شراكتها مع دستور الأدوية الأمريكي.",
      publishedAt: new Date("2025-09-07"),
    },
    {
      titleEn: "Amman Pharma at the International Pharmacy Conference 2025",
      titleAr: "عمّان فارما في المؤتمر الدولي للصيدلة 2025",
      summaryEn: "Amman Pharmaceutical Industries participated in the International Pharmacy Conference 2025 held in Amman, showcasing its latest products and innovations.",
      summaryAr: "شاركت شركة عمّان للصناعات الدوائية في المؤتمر الدولي للصيدلة 2025 الذي عقد في عمّان، حيث عرضت أحدث منتجاتها وابتكاراتها.",
      publishedAt: new Date("2025-08-04"),
    },
    {
      titleEn: "Ministers Visit Amman Pharma to Follow Up on Expansion Plans",
      titleAr: "وزراء يزورون عمّان فارما لمتابعة خطط التوسع",
      summaryEn: "Ministers of Investment and Environment visited Amman Pharma Company to follow up on expansion and growth plans, reaffirming government support for the pharmaceutical sector.",
      summaryAr: "زار وزيرا الاستثمار والبيئة شركة عمّان فارما لمتابعة خطط التوسع والنمو، مؤكدين دعم الحكومة لقطاع الأدوية.",
      publishedAt: new Date("2025-02-10"),
    },
    {
      titleEn: "DUPHAT 2025 - Amman Pharmaceutical Industries",
      titleAr: "دوفات 2025 - شركة عمّان للصناعات الدوائية",
      summaryEn: "API participated in DUPHAT 2025, one of the largest pharmaceutical conferences in the region, strengthening industry connections and showcasing innovations.",
      summaryAr: "شاركت الشركة في دوفات 2025، أحد أكبر المؤتمرات الصيدلانية في المنطقة، لتعزيز الروابط الصناعية وعرض الابتكارات.",
      publishedAt: new Date("2025-01-10"),
    },
    {
      titleEn: "Amman Pharmaceutical Industries at CPHI Exhibition",
      titleAr: "شركة عمّان للصناعات الدوائية في معرض CPHI",
      summaryEn: "API participated in the CPHI Exhibition, connecting with global pharmaceutical partners and exploring new business opportunities.",
      summaryAr: "شاركت الشركة في معرض CPHI، والتواصل مع شركاء الأدوية العالميين واستكشاف فرص أعمال جديدة.",
      publishedAt: new Date("2024-12-12"),
    },
  ]);

  console.log("Database seeded successfully");
}
