/**
 * Product studio data. Benefit lines come only from the product descriptions in the catalogue
 * (final_product_import.json) and from the packaging text; keep them in sync if labels change.
 * Prescription-only products are intentionally left out of this consumer showcase.
 */

export type CategoryKey = "eye" | "nose" | "hair" | "lash";
export type Applicator = "drop" | "spray" | "serum";
export type Condition =
  | "dry" | "red" | "allergy"            // eye
  | "rinse" | "congested" | "nasal-dry"  // nose
  | "thin"                               // hair
  | "lashes" | "brows";                  // lashes & brows

export interface StudioProduct {
  key: string;
  name: string;
  nameAr: string;
  condition: Condition;
  effect: { en: string; ar: string };
  detail: { en: string; ar: string };
}

export interface StudioCategory {
  key: CategoryKey;
  label: { en: string; ar: string };
  /** catalogue category used for the "browse" link */
  catalogue: string;
  applicator: Applicator;
  products: StudioProduct[];
}

/** before → after wording shown on the caption chips */
export const CONDITION_STATES: Record<Condition, { before: { en: string; ar: string }; after: { en: string; ar: string } }> = {
  dry: { before: { en: "Dry, tired eye", ar: "عين جافة ومتعبة" }, after: { en: "Hydrated & comfortable", ar: "مرطّبة ومرتاحة" } },
  red: { before: { en: "Red eye", ar: "عين محمرّة" }, after: { en: "Clear & white", ar: "صافية وبيضاء" } },
  allergy: { before: { en: "Allergic, itchy eye", ar: "حساسية وحكّة" }, after: { en: "Calm & clear", ar: "هادئة وصافية" } },
  rinse: { before: { en: "Dust & mucus", ar: "غبار ومخاط" }, after: { en: "Clean & moist", ar: "نظيف ورطب" } },
  congested: { before: { en: "Blocked nose", ar: "أنف مسدود" }, after: { en: "Breathing freely", ar: "تنفّس بحرية" } },
  "nasal-dry": { before: { en: "Dry, burning nose", ar: "جفاف وحرقة" }, after: { en: "Soothed & protected", ar: "مهدّأ ومحمي" } },
  thin: { before: { en: "Thin, weak hair", ar: "شعر خفيف وضعيف" }, after: { en: "Stronger hair", ar: "شعر أقوى" } },
  lashes: { before: { en: "Short, sparse lashes", ar: "رموش قصيرة وخفيفة" }, after: { en: "Longer, fuller lashes", ar: "رموش أطول وأكثف" } },
  brows: { before: { en: "Sparse brows", ar: "حواجب خفيفة" }, after: { en: "Thicker, fuller brows", ar: "حواجب أكثف" } },
};

export const STUDIO: StudioCategory[] = [
  {
    key: "eye",
    label: { en: "Eye care", ar: "العيون" },
    catalogue: "Eye Care",
    applicator: "drop",
    products: [
      {
        key: "iviva", name: "i ViVA", nameAr: "آي ڤيڤا", condition: "dry",
        effect: { en: "Hydrates dry, tired eyes", ar: "يرطّب العين الجافة والمتعبة" },
        detail: { en: "Sodium hyaluronate forms a protective moisture film that relieves dryness, irritation and fatigue.", ar: "تكوّن هيالورونات الصوديوم طبقة مرطّبة واقية تخفّف الجفاف والتهيّج والتعب." },
      },
      {
        key: "dott-clear", name: "DOTT Clear Eyes", nameAr: "دوت كلير آيز", condition: "red",
        effect: { en: "Reduces eye redness", ar: "يخفّف احمرار العين" },
        detail: { en: "Red eye total comfort, with pheniramine and naphazoline.", ar: "راحة شاملة للعين المحمرّة، بالفينيرامين والنافازولين." },
      },
      {
        key: "isotears", name: "ISOTEARS", nameAr: "آيزوتيرز", condition: "dry",
        effect: { en: "Replaces natural tears", ar: "يعوّض الدموع الطبيعية" },
        detail: { en: "Strengthens the tear film and prevents dry spots on the eye's surface.", ar: "يقوّي طبقة الدموع ويمنع تكوّن البقع الجافة على سطح العين." },
      },
      {
        key: "dott-allergy", name: "DOTT Allergy Eyes", nameAr: "دوت أليرجي آيز", condition: "allergy",
        effect: { en: "Relieves eye allergy", ar: "يخفّف حساسية العين" },
        detail: { en: "An antihistamine with a decongestant (antazoline + naphazoline) for allergy redness and itching.", ar: "مضاد هيستامين مع مزيل احتقان (أنتازولين + نافازولين) لاحمرار الحساسية والحكّة." },
      },
      {
        key: "hydreye", name: "hydrEYE", nameAr: "هايدر آي", condition: "dry",
        effect: { en: "Hydrates and comforts", ar: "يرطّب ويريح العين" },
        detail: { en: "Improves visual comfort and makes contact lenses easier to wear.", ar: "يحسّن الراحة البصرية ويسهّل ارتداء العدسات اللاصقة." },
      },
      {
        key: "iviva-plus", name: "i ViVA PLUS", nameAr: "آي ڤيڤا بلس", condition: "dry",
        effect: { en: "Dual-action hydration", ar: "ترطيب مزدوج المفعول" },
        detail: { en: "Trehalose with sodium hyaluronate, preservative-free.", ar: "تريهالوز مع هيالورونات الصوديوم، بدون مواد حافظة." },
      },
      {
        key: "isotears-plus", name: "ISOTEARS PLUS", nameAr: "آيزوتيرز بلس", condition: "dry",
        effect: { en: "Relieves dry-eye discomfort", ar: "يخفّف انزعاج جفاف العين" },
        detail: { en: "Temporary relief from dryness and irritation caused by wind and sun.", ar: "راحة مؤقتة من الجفاف والتهيّج الناتج عن الرياح والشمس." },
      },
    ],
  },
  {
    key: "nose",
    label: { en: "Nasal care", ar: "الأنف" },
    catalogue: "Nasal Care",
    applicator: "spray",
    products: [
      {
        key: "apisal-jet", name: "APISAL JET", nameAr: "أبيسال جت", condition: "rinse",
        effect: { en: "Rinses and cleans the nose", ar: "ينظّف الأنف ويغسله" },
        detail: { en: "A natural, drug-free saline mist for adults and children from age 2.", ar: "رذاذ ملحي طبيعي خالٍ من الأدوية للكبار والأطفال من عمر سنتين." },
      },
      {
        key: "decozal", name: "Decozal", nameAr: "ديكوزال", condition: "congested",
        effect: { en: "Clears a blocked nose", ar: "يفتح انسداد الأنف" },
        detail: { en: "Xylometazoline narrows the nasal blood vessels to relieve congestion from colds.", ar: "يضيّق الزايلوميتازولين أوعية الأنف الدموية ليخفّف احتقان الزكام." },
      },
      {
        key: "apisal-jet-deadsea", name: "APISAL JET Dead Sea", nameAr: "أبيسال جت البحر الميت", condition: "congested",
        effect: { en: "Nasal & sinus allergy relief", ar: "يخفّف حساسية الأنف والجيوب" },
        detail: { en: "Hypertonic Dead Sea minerals, rich in magnesium chloride.", ar: "محلول مفرط التوتر بمعادن البحر الميت الغنية بكلوريد المغنيسيوم." },
      },
      {
        key: "apisal-gel", name: "APISAL Nasal Gel", nameAr: "أبيسال جل للأنف", condition: "nasal-dry",
        effect: { en: "Soothes nasal dryness", ar: "يهدّئ جفاف الأنف" },
        detail: { en: "A moisturising gel that protects the nasal lining and relieves burning and dryness.", ar: "جل مرطّب يحمي الغشاء المخاطي ويخفّف الحرقة والجفاف." },
      },
      {
        key: "apisal-mdns", name: "APISAL Metered Spray", nameAr: "أبيسال بخاخ بجرعات", condition: "rinse",
        effect: { en: "Physiological nasal rinse", ar: "غسول فسيولوجي للأنف" },
        detail: { en: "Isotonic metered-dose spray for rinsing the nose, anytime.", ar: "بخاخ متساوي التوتر بجرعات محددة لغسل الأنف في أي وقت." },
      },
    ],
  },
  {
    key: "hair",
    label: { en: "Hair", ar: "الشعر" },
    catalogue: "BeLine",
    applicator: "spray",
    products: [
      {
        key: "belong-women", name: "BE Long for Women", nameAr: "بي لونج للنساء", condition: "thin",
        effect: { en: "For stronger hair", ar: "لشعر أقوى" },
        detail: { en: "Vitamin hair tonic spray with dexpanthenol.", ar: "بخاخ مقوٍّ للشعر بالفيتامينات والديكسبانثينول." },
      },
      {
        key: "belong-men", name: "BE Long for Men", nameAr: "بي لونج للرجال", condition: "thin",
        effect: { en: "For stronger hair", ar: "لشعر أقوى" },
        detail: { en: "Vitamin hair tonic spray with dexpanthenol.", ar: "بخاخ مقوٍّ للشعر بالفيتامينات والديكسبانثينول." },
      },
    ],
  },
  {
    key: "lash",
    label: { en: "Lashes & brows", ar: "الرموش والحواجب" },
    catalogue: "BeLine",
    applicator: "serum",
    products: [
      {
        key: "oryx-lash", name: "BE ORYX Eyelash", nameAr: "بي أوريكس للرموش", condition: "lashes",
        effect: { en: "Longer, fuller lashes", ar: "رموش أطول وأكثف" },
        detail: { en: "Eyelash growth serum for thicker, stronger and longer lashes.", ar: "سيروم لنمو الرموش: أكثف وأقوى وأطول." },
      },
      {
        key: "oryx-brow", name: "BE ORYX Eyebrows", nameAr: "بي أوريكس للحواجب", condition: "brows",
        effect: { en: "Thicker eyebrows", ar: "حواجب أكثف" },
        detail: { en: "Serum for thicker, fuller and shapelier eyebrows.", ar: "سيروم لحواجب أكثف وأقوى وأجمل شكلاً." },
      },
    ],
  },
];
