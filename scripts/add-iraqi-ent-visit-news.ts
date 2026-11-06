import sharp from "sharp";
import { eq, or } from "drizzle-orm";
import { db, pool } from "../server/db";
import { newsArticles } from "../shared/schema";

const slugEn = "api-welcomes-iraqi-ent-specialists-to-its-manufacturing-facilities";
const slugAr = "زيارة-وفد-أطباء-الأنف-والأذن-والحنجرة-العراقيين-لمصانع-الشركة";

async function main() {
  const [existing] = await db.select({ id: newsArticles.id }).from(newsArticles)
    .where(or(eq(newsArticles.slugEn, slugEn), eq(newsArticles.slugAr, slugAr)));
  if (existing) {
    console.log(`Article already exists: ${existing.id}`);
    return;
  }

  const bytes = await sharp("attached_assets/Ind_1.jpg_1793951830321.jpeg")
    .rotate().resize({ width: 1600, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer();

  const [article] = await db.insert(newsArticles).values({
    titleAr: "شركة عمّان للصناعات الدوائية تستقبل وفداً من أطباء الأنف والأذن والحنجرة من العراق",
    titleEn: "API Welcomes a Delegation of Iraqi ENT Specialists to Its Manufacturing Facilities",
    slugEn,
    slugAr,
    summaryAr: "استقبلت شركة عمّان للصناعات الدوائية وفداً من أطباء واستشاريي جراحة الأنف والأذن والحنجرة من العراق، في زيارة علمية للاطلاع على تقنيات التصنيع وخطوط الإنتاج ومعايير الجودة في مصانع الشركة.",
    summaryEn: "Amman Pharmaceutical Industries welcomed a delegation of Iraqi ENT specialists and consultants for a scientific visit to explore its manufacturing technologies, advanced production lines, and quality standards.",
    contentAr: `في إطار تعزيز التعاون العلمي وتبادل الخبرات الطبية، تشرّفت شركة عمّان للصناعات الدوائية (API) باستقبال وفدٍ من نخبة أطباء واستشاريي جراحة الأنف والأذن والحنجرة (ENT) من جمهورية العراق الشقيق، في زيارة ميدانية لمصانع الشركة.

وكان في استقبال الوفد الزائر المدير العام الدكتور فادي الأطرش، الذي رحّب بالأطباء الأشقاء وأكّد على عمق العلاقات الأخوية والشراكة المهنية المستمرة التي تجمع الشركة بالقطاع الطبي والصحي في العراق.

تضمّنت الزيارة جولة ميدانية اطّلع خلالها الفريق الطبي على أحدث التقنيات وخطوط الإنتاج المتطورة المتخصصة في صناعة مستحضرات وأدوية الـ ENT، إلى جانب استعراض تطبيق أعلى معايير ممارسات التصنيع الدوائي الجيّد (cGMP) وضمان الجودة العالمية المتبعة في منشآت الشركة.

كل الشكر والتقدير لوفدنا الطبي العراقي العزيز على هذه الزيارة الكريمة والمثمرة، ونتطلع دائماً إلى دوام التعاون المشترك لخدمة صحة وسلامة المرضى.

#شركة_عمان_للصناعات_الدوائية #عمان_فارما #صناعة_دوائية #الأردن #العراق #الأنف_والأذن_والحنجرة #صحة #AmmanPharma #API #Pharmaceuticals #ENT #Healthcare`,
    contentEn: `As part of its commitment to strengthening scientific collaboration and exchanging medical expertise, Amman Pharmaceutical Industries (API) was honoured to welcome a distinguished delegation of ear, nose and throat (ENT) specialists and consultant surgeons from the Republic of Iraq for a visit to the company's manufacturing facilities.

The delegation was received by General Manager Dr. Fadi Al-Atrash, who warmly welcomed the visiting physicians and reaffirmed the strong bonds of friendship and the ongoing professional partnership between API and Iraq's medical and healthcare sector.

The visit included a guided tour during which the medical team explored the latest technologies and advanced production lines dedicated to manufacturing ENT preparations and medicines. The delegation also learned about the implementation of the highest current Good Manufacturing Practice (cGMP) standards and international quality assurance standards across the company's facilities.

We extend our sincere thanks and appreciation to our valued Iraqi medical delegation for this gracious and productive visit. We look forward to continued collaboration in support of patients' health and safety.

#AmmanPharmaceuticalIndustries #AmmanPharma #Pharmaceuticals #Jordan #Iraq #ENT #Healthcare #API`,
    image: `data:image/webp;base64,${bytes.toString("base64")}`,
    publishedAt: new Date(),
    isArManuallyEdited: true,
  }).returning({ id: newsArticles.id, titleEn: newsArticles.titleEn, slugEn: newsArticles.slugEn });
  console.log(JSON.stringify({ ...article, imageBytes: bytes.length }));
}

main().catch(error => { console.error(error); process.exitCode = 1; })
  .finally(() => pool.end());
