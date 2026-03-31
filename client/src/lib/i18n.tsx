import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useLocation } from "wouter";
import { getLangFromPath } from "./routes";

type Language = "en" | "ar";

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const translations: Record<string, Record<Language, string>> = {
  "nav.home": { en: "Home", ar: "الرئيسية" },
  "nav.about": { en: "About API", ar: "عن الشركة" },
  "nav.strategy": { en: "Strategy", ar: "الاستراتيجية" },
  "nav.leadership": { en: "Executive Leadership", ar: "القيادة التنفيذية" },
  "nav.board": { en: "Board of Directors", ar: "مجلس الإدارة" },
  "nav.journey": { en: "Our Journey", ar: "مسيرتنا" },
  "nav.facilities": { en: "Production Facilities", ar: "مرافق الإنتاج" },
  "nav.quality": { en: "Quality Certifications", ar: "شهادات الجودة" },
  "nav.markets": { en: "Our Markets", ar: "أسواقنا" },
  "nav.cmo": { en: "CMO Services", ar: "خدمات التصنيع التعاقدي" },
  "nav.bd": { en: "Business Development", ar: "تطوير الأعمال" },
  "nav.partnerships": { en: "Partnerships", ar: "الشراكات" },
  "nav.news": { en: "News", ar: "الأخبار" },
  "nav.products": { en: "Products", ar: "المنتجات" },
  "nav.shop": { en: "Shop", ar: "المتجر" },
  "nav.contact": { en: "Contact Us", ar: "اتصل بنا" },
  "nav.careers": { en: "Join API", ar: "انضم إلينا" },
  "nav.safety": { en: "Pharmacovigilance", ar: "اليقظة الدوائية" },
  "nav.csr": { en: "Corporate Responsibility", ar: "المسؤولية المجتمعية" },
  "nav.corporate": { en: "Corporate", ar: "الشركة" },
  "nav.operations": { en: "Operations", ar: "العمليات" },
  "nav.growth": { en: "Partnerships", ar: "الشراكات" },

  "hero.title": { en: "Amman Pharmaceutical Industries", ar: "شركة عمّان للصناعات الدوائية" },
  "hero.subtitle": { en: "Pioneering Pharmaceutical Excellence Since 1989", ar: "رائدة التميز الدوائي منذ 1989" },
  "hero.cta": { en: "Explore Our Products", ar: "استكشف منتجاتنا" },
  "hero.cta2": { en: "Learn More", ar: "اعرف المزيد" },

  "stats.products": { en: "Registered Products", ar: "منتج مسجّل" },
  "stats.lines": { en: "Production Lines", ar: "خطوط إنتاج" },
  "stats.employees": { en: "Employees", ar: "موظف" },
  "stats.markets": { en: "Global Markets", ar: "سوق عالمي" },

  "about.title": { en: "About API", ar: "عن الشركة" },
  "about.desc": {
    en: "Amman Pharmaceutical Industries (API) was established in 1989 as one of the first pharmaceutical companies in the MENA region to pioneer the production of niche branded generics in the therapeutic areas of Ophthalmology, ENT (Ear, Nose & Throat), respiratory, and Dermatology.",
    ar: "تأسست شركة عمّان للصناعات الدوائية عام 1989 كواحدة من أولى الشركات الدوائية في منطقة الشرق الأوسط وشمال افريقيا لتكون رائدة في إنتاج الأدوية المتخصصة ذات العلامة التجارية المسجلة في المجالات العلاجية لأمراض العيون، والأنف والأذن والحنجرة، والجهاز التنفسي والجلدية."
  },
  "about.desc2": {
    en: "After many years of success, API is still focused on its differentiator and proud to be a leader in the MENA region having expanded into 8 production lines producing +200 registered products, exporting to +30 markets globally, and employing +300 employees in Jordan and the region.",
    ar: "وبعد سنوات عديدة من النجاح، لا تزال شركة عمّان للصناعات الدوائية تصب اهتمامها على ما يميزها وتفتخر لكونها الرائدة في منطقة الشرق الأوسط وشمال أفريقيا إذ وسعّت أعمالها لتشمل ما يزيد عن 8 خطوط إنتاج منتجة لأكثر من 200 منتج مسجّل، ومصدّرة إلى أكثر من 30 سوق عالمي، وتوظف أكثر من 300 موظف."
  },
  "about.quality": {
    en: "Manufacturing high quality products under superior production conditions is of the utmost importance to Amman Pharma and our manufacturing facilities have an exceptional compliance history with national, regional, and international regulatory authorities.",
    ar: "إن تصنيع منتجات عالية الجودة في ظل ظروف إنتاج متفوقة هو أمر بالغ الأهمية لشركة عمّان للصناعات الدوائية، ومرافقنا التصنيعية لديها سجل امتثال استثنائي مع السلطات التنظيمية الوطنية والإقليمية والدولية."
  },

  "strategy.title": { en: "Strategy", ar: "الاستراتيجية" },
  "strategy.vision.title": { en: "Vision", ar: "الرؤية" },
  "strategy.vision.desc": {
    en: "To become the regional Market Leader in Niche, Differentiated, and Specialized generics and grow further into a Global Player through the formation of Strategic Partnerships for distribution, contract manufacturing and licensing opportunities.",
    ar: "أن نصبح الشركة الرائدة في السوق الإقليمي في الأدوية المتخصصة والمتميزة والنمو أكثر لتصبح لاعبًا عالميًا من خلال تكوين شراكات استراتيجية للتوزيع والتصنيع التعاقدي وفرص الترخيص."
  },
  "strategy.mission.title": { en: "Mission", ar: "المهمة" },
  "strategy.mission.desc": {
    en: "To provide patients worldwide with Quality Products that are Affordable & Most Effective while maintaining high levels of production excellence, quality standards, patient satisfaction, and employee engagement.",
    ar: "تزويد المرضى في جميع أنحاء العالم بمنتجات عالية الجودة وبأسعار معقولة وأكثر فعالية مع الحفاظ على مستويات عالية من التميز في الإنتاج ومعايير الجودة ورضا المرضى ومشاركة الموظفين."
  },

  "products.title": { en: "Our Products", ar: "منتجاتنا" },
  "products.subtitle": {
    en: "Our products are provided in more than 30 markets globally through an established network of distributors, agents, and regional offices.",
    ar: "توفّر منتجاتنا في أكثر من 30 سوق على مستوى العالم من خلال شبكة راسخة من الموزعين والوكلاء والمكاتب الإقليمية."
  },
  "products.all": { en: "All Products", ar: "جميع المنتجات" },

  "news.title": { en: "Latest News", ar: "آخر الأخبار" },
  "news.readMore": { en: "Read More", ar: "اقرأ المزيد" },

  "contact.title": { en: "Contact Us", ar: "اتصل بنا" },
  "contact.hq": { en: "Headquarters – Jordan", ar: "المقر الرئيسي – الأردن" },
  "contact.factory": { en: "Factory", ar: "المصنع" },
  "contact.factoryAddr": {
    en: "Building 108, Street A3, King Abdullah II Industrial City, Sahab, Amman, Jordan",
    ar: "مبنى 108، شارع A3، مدينة الملك عبدالله الثاني الصناعية، سحاب، عمّان، الأردن"
  },
  "contact.sales": { en: "Sales & Marketing Office", ar: "مكتب المبيعات والتسويق" },
  "contact.salesAddr": {
    en: "Shuhadaa Al Haram, Salti Al-Ibrahimi Street, 7th Circle, Amman, Jordan",
    ar: "شارع شهداء الحرم، شارع الصالحي الإبراهيمي، الدوار السابع، عمّان، الأردن"
  },
  "contact.bd": { en: "Business Development", ar: "تطوير الأعمال" },
  "contact.hr": { en: "Human Resources", ar: "الموارد البشرية" },
  "contact.sendMessage": { en: "Send a Message", ar: "أرسل رسالة" },
  "contact.name": { en: "Full Name", ar: "الاسم الكامل" },
  "contact.email": { en: "Email Address", ar: "البريد الإلكتروني" },
  "contact.subject": { en: "Subject", ar: "الموضوع" },
  "contact.message": { en: "Message", ar: "الرسالة" },
  "contact.send": { en: "Send Message", ar: "إرسال" },

  "footer.rights": { en: "All Rights Reserved", ar: "جميع الحقوق محفوظة" },
  "footer.tagline": {
    en: "Pioneering Pharmaceutical Excellence Since 1989",
    ar: "رائدة التميز الدوائي منذ 1989"
  },

  "leadership.title": { en: "Executive Leadership", ar: "القيادة التنفيذية" },
  "board.title": { en: "Board of Directors", ar: "مجلس الإدارة" },
  "journey.title": { en: "Our Journey", ar: "مسيرتنا" },
  "facilities.title": { en: "Production Facilities", ar: "مرافق الإنتاج" },
  "quality.title": { en: "Quality Certifications", ar: "شهادات الجودة" },
  "markets.title": { en: "Our Markets", ar: "أسواقنا" },
  "cmo.title": { en: "CMO Services", ar: "خدمات التصنيع التعاقدي" },
  "bd.title": { en: "Business Development", ar: "تطوير الأعمال" },
  "partnerships.title": { en: "Partnerships", ar: "الشراكات" },
  "careers.title": { en: "Join API", ar: "انضم إلينا" },
  "safety.title": { en: "Safety", ar: "السلامة" },

  "readMore": { en: "Read More", ar: "اقرأ المزيد" },
  "viewAll": { en: "View All", ar: "عرض الكل" },
  "learnMore": { en: "Learn More", ar: "اعرف المزيد" },
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    if (typeof window !== "undefined") {
      const path = window.location.pathname;
      return getLangFromPath(path);
    }
    return "en";
  });

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem("lang", newLang);
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  const t = useCallback(
    (key: string) => {
      return translations[key]?.[lang] || key;
    },
    [lang]
  );

  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}

export function UrlLangSync() {
  const { setLang } = useI18n();
  const [location] = useLocation();

  useEffect(() => {
    const detected = getLangFromPath(location);
    setLang(detected);
  }, [location, setLang]);

  return null;
}
