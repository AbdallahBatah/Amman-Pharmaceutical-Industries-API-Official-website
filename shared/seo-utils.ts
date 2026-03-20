const SITE_NAME = "Amman Pharmaceutical Industries";

export function generateProductSlug(nameEn: string): string {
  return nameEn
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function generateProductMetaTitle(nameEn: string, category: string, seoTitle?: string | null): string {
  if (seoTitle) return seoTitle;
  return `${nameEn} — ${category} | ${SITE_NAME}`.slice(0, 60);
}

export function generateProductMetaDescription(
  nameEn: string,
  category: string,
  descriptionEn?: string | null,
  seoDescription?: string | null
): string {
  if (seoDescription) return seoDescription;
  if (descriptionEn) {
    const base = descriptionEn.length > 120 ? descriptionEn.slice(0, 117) + "..." : descriptionEn;
    return `${base} — ${category} product by ${SITE_NAME}.`.slice(0, 160);
  }
  return `${nameEn} — High-quality ${category.toLowerCase()} product by ${SITE_NAME}. Available in Jordan and the MENA region.`.slice(0, 160);
}

export function generateProductImageAlt(nameEn: string, category: string, imageAlt?: string | null): string {
  if (imageAlt) return imageAlt;
  return `${nameEn} — ${category} product by ${SITE_NAME}`;
}

export function generateCategoryMetaTitle(nameEn: string, seoTitle?: string | null): string {
  if (seoTitle) return seoTitle;
  return `${nameEn} Products | ${SITE_NAME}`.slice(0, 60);
}

export function generateCategoryMetaDescription(nameEn: string, seoDescription?: string | null): string {
  if (seoDescription) return seoDescription;
  return `Browse our ${nameEn.toLowerCase()} pharmaceutical products. High-quality medications by ${SITE_NAME}, serving the MENA region since 1989.`.slice(0, 160);
}

export function generatePageMetaTitle(pageTitle: string): string {
  return `${pageTitle} | ${SITE_NAME}`.slice(0, 60);
}
