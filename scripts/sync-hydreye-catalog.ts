import sharp from "sharp";

type Product = Record<string, unknown> & { id: string; nameEn: string; slug?: string };
type AuthenticatedRequest = (path: string, init?: RequestInit) => Promise<Response>;

const variants = [
  { strength: "0.2", image: "attached_assets/IMG_4901_1794284251823.PNG" },
  { strength: "0.3", image: "attached_assets/IMG_4902_1794284247995.PNG" },
  { strength: "0.4", image: "attached_assets/IMG_4903_1794284250064.PNG" },
];

// Invoke with an authenticated admin API client for the explicitly chosen
// environment. Never connect directly to, or migrate, a production database.
export async function syncHydreyeCatalog(request: AuthenticatedRequest) {
  const list = await request("/api/admin/products");
  if (!list.ok) throw new Error(`Cannot read catalog: ${list.status}`);
  const allProducts: Product[] = await list.json();
  const result: { id: string; name: string; slug?: string; action: string; imageBytes: number }[] = [];

  // Prepare and validate all media before making any catalog changes.
  const prepared = await Promise.all(variants.map(async variant => {
    const bytes = await sharp(variant.image).rotate()
      .resize({ width: 900, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 }).toBuffer();
    if (bytes.length > 250_000) throw new Error("Product image exceeds size budget");
    return { ...variant, bytes };
  }));

  for (const { strength, bytes } of prepared) {
    const matches = allProducts.filter(p =>
      /hydreye/i.test(p.nameEn) && p.nameEn.includes(strength));
    if (matches.length > 1) throw new Error(`Ambiguous existing hydrEYE ${strength} records`);
    const existing = matches[0];
    const severe = strength === "0.3";
    const indicationEn = severe
      ? "For severe dryness and persistent discomfort."
      : "For moderate dry eye symptoms.";
    const benefitsEn = severe
      ? "Enhanced viscosity ensures extended ocular surface protection and moisture retention."
      : "Balanced viscosity delivers longer-lasting relief from frequent irritation, burning, or tired eyes.";
    const recommendedEn = severe
      ? "Recommended for patients with chronic dry eye conditions or post-ocular surgery dryness."
      : "Ideal for office workers, people exposed to dry or air-conditioned environments, and those experiencing post-ocular surgery dryness.";
    const indicationAr = severe
      ? "للجفاف الشديد والانزعاج المستمر."
      : "لأعراض جفاف العين المتوسطة.";
    const benefitsAr = severe
      ? "توفّر اللزوجة المعززة حماية ممتدة لسطح العين وتساعد على الاحتفاظ بالرطوبة."
      : "توفّر اللزوجة المتوازنة راحة تدوم لفترة أطول من التهيج المتكرر أو الحرقة أو إرهاق العينين.";
    const recommendedAr = severe
      ? "يوصى بها للمرضى الذين يعانون من جفاف العين المزمن أو الجفاف بعد جراحات العين."
      : "مناسبة للعاملين في المكاتب، وللمعرّضين للبيئات الجافة أو المكيّفة، ولحالات الجفاف بعد جراحات العين.";
    const nameEn = `hydrEYE ${strength}%`;
    const nameAr = `هايدراي ${strength}%`;
    const descriptionEn = `Sodium Hyaluronate ${strength}% eye drops in a multidose bottle. ${indicationEn} ${benefitsEn} Compatible with contact lenses.`;
    const descriptionAr = `قطرة عينية تحتوي على هيالورونات الصوديوم بتركيز ${strength}% في عبوة متعددة الجرعات. ${indicationAr} ${benefitsAr} متوافقة مع العدسات اللاصقة.`;
    const detailsEn = `<table><tr><th>Dosage Form</th><td>Eye drops</td></tr><tr><th>Active Ingredient</th><td>Sodium Hyaluronate ${strength}%</td></tr><tr><th>Pack</th><td>10 mL multidose bottle</td></tr><tr><th>Preservatives</th><td>Preservative-free</td></tr></table><h3>Indications</h3><p>${indicationEn}</p><p>${benefitsEn}</p><p>${recommendedEn}</p><h3>Contact Lens Compatibility</h3><p>hydrEYE ${strength} is compatible with contact lenses.</p>`;
    const detailsAr = `<table><tr><th>الشكل الصيدلاني</th><td>قطرة عينية</td></tr><tr><th>المادة الفعالة</th><td>هيالورونات الصوديوم ${strength}%</td></tr><tr><th>العبوة</th><td>عبوة متعددة الجرعات بحجم 10 مل</td></tr><tr><th>المواد الحافظة</th><td>خالية من المواد الحافظة</td></tr></table><h3>دواعي الاستعمال</h3><p>${indicationAr}</p><p>${benefitsAr}</p><p>${recommendedAr}</p><h3>التوافق مع العدسات اللاصقة</h3><p>هايدراي ${strength} متوافقة مع العدسات اللاصقة.</p>`;
    const payload = {
      ...existing,
      nameEn,
      nameAr,
      descriptionEn,
      descriptionAr,
      detailsEn,
      detailsAr,
      category: "Eye Care",
      // Store optimized image bytes in the existing text field so production
      // does not depend on an instance-local upload or a new deployment.
      image: `data:image/webp;base64,${bytes.toString("base64")}`,
      imageAlt: `${nameEn} Sodium Hyaluronate ${strength}% — 10 mL multidose eye drops`,
      isForSale: false,
      status: "active",
      stock: existing?.stock ?? 0,
      price: existing?.price ?? 0,
      discountPercent: existing?.discountPercent ?? 0,
      sortOrder: existing?.sortOrder ?? 0,
      seoTitle: `${nameEn} Eye Drops | Amman Pharmaceutical Industries`,
      seoDescription: descriptionEn.slice(0, 160),
      focusKeyword: nameEn,
    };
    const response = await request(existing ? `/api/admin/products/${existing.id}` : "/api/admin/products", {
      method: existing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`Cannot save ${nameEn}: ${response.status} ${JSON.stringify(error.errors || error.message || "")}`);
    }
    const saved: Product = await response.json();
    result.push({ id: saved.id, name: saved.nameEn, slug: saved.slug,
      action: existing ? "updated" : "created", imageBytes: bytes.length });
  }
  return result;
}
