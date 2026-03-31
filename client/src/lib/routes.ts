export type Lang = "en" | "ar";

export const ROUTE_SLUGS: Record<string, { en: string; ar: string }> = {
  "":                           { en: "",                          ar: "" },
  "about":                      { en: "about",                    ar: "عن-الشركة" },
  "strategy":                   { en: "strategy",                 ar: "الاستراتيجية" },
  "leadership":                 { en: "leadership",               ar: "القيادة-التنفيذية" },
  "board-of-directors":         { en: "board-of-directors",       ar: "مجلس-الإدارة" },
  "journey":                    { en: "journey",                  ar: "مسيرتنا" },
  "facilities":                 { en: "facilities",               ar: "مرافق-الإنتاج" },
  "quality":                    { en: "quality",                  ar: "شهادات-الجودة" },
  "markets":                    { en: "markets",                  ar: "أسواقنا" },
  "cmo":                        { en: "cmo",                      ar: "خدمات-التصنيع-التعاقدي" },
  "business-development":       { en: "business-development",     ar: "تطوير-الأعمال" },
  "partnerships":               { en: "partnerships",             ar: "الشراكات" },
  "product":                    { en: "product",                  ar: "منتج" },
  "news":                       { en: "news",                     ar: "الأخبار" },
  "products":                   { en: "products",                 ar: "المنتجات" },
  "shop":                       { en: "shop",                     ar: "المتجر" },
  "contact":                    { en: "contact",                  ar: "اتصل-بنا" },
  "careers":                    { en: "careers",                  ar: "انضم-إلينا" },
  "safety":                     { en: "safety",                   ar: "اليقظة-الدوائية" },
  "corporate-responsibility":   { en: "corporate-responsibility", ar: "المسؤولية-المجتمعية" },
  "cart":                       { en: "cart",                     ar: "عربة-التسوق" },
  "checkout":                   { en: "checkout",                 ar: "الدفع" },
  "thank-you":                  { en: "thank-you",                ar: "شكراً" },
  "payment-result":             { en: "payment-result",           ar: "نتيجة-الدفع" },
};

const enSlugToKey: Record<string, string> = {};
const arSlugToKey: Record<string, string> = {};
for (const [key, slugs] of Object.entries(ROUTE_SLUGS)) {
  enSlugToKey[slugs.en] = key;
  arSlugToKey[slugs.ar] = key;
}

export function getLangFromPath(path: string): Lang {
  if (path === "/ar" || path.startsWith("/ar/")) return "ar";
  return "en";
}

export function localePath(enSlug: string, lang: Lang, trailing?: string): string {
  const slugs = ROUTE_SLUGS[enSlug];
  const targetSlug = slugs ? slugs[lang] : enSlug;
  const base = targetSlug ? `/${lang}/${targetSlug}` : `/${lang}`;
  return trailing ? `${base}/${trailing}` : base;
}

export function switchLangPath(currentPath: string, newLang: Lang): string {
  const match = currentPath.match(/^\/(en|ar)(\/(.+))?(\?.*)?$/);
  if (!match) return `/${newLang}`;

  const currentLang = match[1] as Lang;
  if (currentLang === newLang) return currentPath;

  const restPath = match[3] || "";
  const query = match[4] || "";
  if (!restPath) return `/${newLang}${query}`;

  const parts = restPath.split("/");
  const firstSlug = decodeURIComponent(parts[0]);

  const routeKey =
    currentLang === "en"
      ? (enSlugToKey[firstSlug] ?? firstSlug)
      : (arSlugToKey[firstSlug] ?? firstSlug);

  const slugs = ROUTE_SLUGS[routeKey];
  const targetSlug = slugs ? slugs[newLang] : firstSlug;
  const remaining = parts.slice(1).join("/");
  const base = `/${newLang}/${targetSlug}`;
  return `${remaining ? `${base}/${remaining}` : base}${query}`;
}

export function getEnSlugFromLocalePath(localizedPath: string): string {
  const match = localizedPath.match(/^\/(en|ar)(\/(.+))?$/);
  if (!match) return localizedPath;
  const lang = match[1] as Lang;
  const restPath = match[3] || "";
  if (!restPath) return "";
  const parts = restPath.split("/");
  const firstSlug = decodeURIComponent(parts[0]);
  const routeKey =
    lang === "en"
      ? (enSlugToKey[firstSlug] ?? firstSlug)
      : (arSlugToKey[firstSlug] ?? firstSlug);
  const slugs = ROUTE_SLUGS[routeKey];
  const enSlug = slugs ? slugs.en : firstSlug;
  const remaining = parts.slice(1).join("/");
  return remaining ? `${enSlug}/${remaining}` : enSlug;
}
