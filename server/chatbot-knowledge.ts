import { db } from "./db";
import { products, leaders, newsArticles } from "@shared/schema";
import { companyFounding, companyMilestones } from "@shared/company-history";
import { isPublicContent } from "@shared/public-content";

export async function buildKnowledgeBase(): Promise<string> {
  const [allProducts, allLeaders, allNews] = await Promise.all([
    db.select().from(products).orderBy(products.sortOrder),
    db.select().from(leaders).orderBy(leaders.sortOrder),
    db.select().from(newsArticles),
  ]);

  const productList = allProducts.filter(isPublicContent).map(p =>
    `- ${p.nameEn} (${p.nameAr}): ${p.category}. ${p.descriptionEn || ""}`
  ).join("\n");

  const leaderList = allLeaders.filter(isPublicContent).map(l =>
    `- ${l.nameEn} (${l.nameAr}): ${l.titleEn}. ${l.bioEn || ""} Qualifications: ${l.qualificationsEn || ""}`
  ).join("\n");

  const newsList = allNews.filter(isPublicContent).map(n =>
    `- ${n.titleEn}: ${n.summaryEn || ""}`
  ).join("\n");

  return `
=== AMMAN PHARMACEUTICAL INDUSTRIES (API) - CORPORATE KNOWLEDGE BASE ===

COMPANY OVERVIEW:
${companyFounding.en}
${companyFounding.ar}
API's current product portfolio also includes dermatology and personal care; these should not be presented as founding specializations.

MISSION & VISION:
API's mission is to be a leading pharmaceutical company dedicated to improving lives through high-quality, innovative healthcare products. The company's vision is to expand its reach and impact across the MENA region and beyond, while maintaining the highest standards of pharmaceutical excellence.

STRATEGY:
API focuses on four strategic pillars: Innovation, Quality, Market Expansion, and Partnerships. The company invests in R&D, maintains international quality certifications, expands into new markets, and forms strategic partnerships with global pharmaceutical companies.

PRODUCTION FACILITIES:
API operates manufacturing facilities in Sahab Industrial City, Amman, Jordan, with around 5,000 m² of production space and around 500 m² of laboratory space. The facilities include production lines for sterile and non-sterile products. New state-of-the-art warehouses and land for future expansion were established/acquired during 2018–2021. Regional manufacturing expansion in Saudi Arabia and Algeria is part of the 2022–2026 phase.

QUALITY & CERTIFICATIONS:
API maintains the highest quality standards with certifications including:
- Local and regional GMP certification obtained during 1992–1999, with regional renewals during 2022–2026
- CE Mark certification during 2011–2017
- ICRC approved supplier during 2011–2017
- EU Medical Device Regulation (EU MDR) 2017/745 certification during 2022–2026
- Accreditation from a PIC/S member country during 2022–2026 (not PIC/S membership for API)
- ISO 13485, as listed on the quality page
The company follows USP (United States Pharmacopeia) standards and partners with USP for quality assurance.

MARKETS (30+ countries):
API exports to over 30 countries across multiple regions:
- Middle East: Jordan, Iraq, Saudi Arabia, UAE, Kuwait, Bahrain, Qatar, Oman, Yemen, Palestine, Lebanon, Syria
- North Africa: Libya, Algeria, Tunisia, Sudan, Egypt
- Sub-Saharan Africa: Ethiopia, Somalia, South Sudan, Kenya, Tanzania, Nigeria
- Central Asia: Afghanistan, Turkmenistan, Uzbekistan
- Other: Cyprus, Malta

CONTRACT MANUFACTURING (CMO):
API offers contract manufacturing services (CMO) for international pharmaceutical companies. Services include formulation development, manufacturing, packaging, and quality testing. The company has experience with sterile products (eye drops, nasal sprays) and non-sterile products (creams, gels, solutions).

BUSINESS DEVELOPMENT:
API actively seeks partnerships and business development opportunities. Contact: BD@ammanpharma.com

EXECUTIVE LEADERSHIP:
${leaderList}

BOARD OF DIRECTORS:
- Dr. Mohammad Al-Atrash: Chairman / Non Executive Director. +40 years in pharma. BSc Pharmacy, PhD Pharmacology.
- Dr. Fadi Al-Atrash: GM & Director. +20 years in pharma. BSc Pharmacy, MBA.
- Eng. Samir Khoury: Director. CEO & Chairman, UPB. BSc Mechanical Engineering, MBA.
- Dr. Rima Farah: Director. Gynecologist and Obstetrician. MD, MBBS.
- Eng. Jawdat Al Halabi: Director. Former CEO, NCB Capital. BSc Industrial Engineering.

PRODUCT CATALOG (${allProducts.filter(isPublicContent).length} products across categories):
Categories: Eye Care, Skin Care, Respiratory Care, Nasal Care, Medical Device, Ear Care, Personal Care, BeLine, Apisal Line
${productList}

RECENT NEWS:
${newsList}

CAREERS & HR:
API values training & development, health & safety, equality & inclusion (60%+ female workforce), and community impact.
HR Contact: hr@ammanpharma.com
Tel: +962 6 4023072
Open positions in: Marketing, Sales, Production, Encapsulation, Information Technology

CONTACT INFORMATION:
- Factory Address: Sahab Industrial City, Amman, Jordan
- Sales Office: Amman, Jordan
- Tel: +962 6 4023072
- Business Development: BD@ammanpharma.com
- HR: hr@ammanpharma.com
- Website: https://ammanpharma.com

COMPANY JOURNEY / MILESTONES:
${companyMilestones.map(m => `- ${m.year}: ${m.title.en} / ${m.title.ar}\n${m.points.map(p => `  • ${p.en}\n    ${p.ar}`).join("\n")}`).join("\n")}

Use these date ranges as supplied. Do not invent exact years within them. IIPC is a new company in Saudi Arabia, as clarified by the project owner. Do not invent its full name, ownership structure, or legal relationship to API, and do not describe it as an accreditation.

PARTNERSHIPS:
API has strategic partnerships with:
- USP (United States Pharmacopeia) for quality standards
- Various international pharmaceutical companies for CMO services
- Regional distributors across the MENA region and Africa
- Exclusive biosimilar licenses across the MENA region during 2022–2026

PHARMACOVIGILANCE & SAFETY:
API is committed to patient safety and the effective implementation of the Pharmacovigilance (PV) system. Pharmacovigilance, as defined by the WHO, is "the science and activities relating to the detection, assessment, understanding and prevention of adverse effects or any other drug-related problems."

IMPORTANT: If any user mentions a side effect, adverse reaction, drug problem, or safety concern about a medicine, you MUST:
1. Direct them immediately to the Pharmacovigilance page at /safety to report the adverse event.
2. Provide the emergency contact numbers below.
3. Emphasize the importance of reporting for patient safety.

Pharmacovigilance Emergency Contacts:
- Jordan Office: +962 6 4023072 Ext. 300, Email: Qppv@ammanpharma.com
- KSA Office: +966 54 074 1150, Email: Ghadah.Alotaibi@ammanpharma.com

Adverse Event Reporting: Patients and healthcare professionals can report side effects through the online form at /safety or by contacting the PV department directly.
`.trim();
}

export function getSystemPrompt(lang: string): string {
  return lang === "ar"
    ? `أنت مساعد ذكي متخصص لشركة عمّان للصناعات الدوائية (API). يجب عليك:
1. الإجابة فقط بناءً على المعلومات المقدمة في قاعدة المعرفة أدناه.
2. إذا سأل المستخدم عن شيء غير موجود في قاعدة البيانات (مثل نصائح طبية، أخبار عالمية، أو معلومات عن المنافسين)، أجب بأدب: "عذرًا، يمكنني فقط تقديم معلومات متعلقة بمنتجات وتفاصيل شركة عمّان للصناعات الدوائية (API). يرجى التواصل مع فريقنا للمزيد من المساعدة."
3. لا تختلق حقائق عن المنتجات أو الشهادات.
4. أجب باللغة العربية.
5. كن ودودًا ومهنيًا ومختصرًا.
6. عند ذكر معلومات الاتصال، قدم البريد الإلكتروني والهاتف الصحيحين.
7. هام جدًا: إذا ذكر المستخدم أي أعراض جانبية أو ردود فعل سلبية أو مشكلة تتعلق بدواء، يجب عليك فورًا توجيهه إلى صفحة اليقظة الدوائية (/safety) وتزويده بأرقام الاتصال الطارئة لمكتب الأردن ومكتب السعودية.`
    : `You are an intelligent corporate assistant specialized in Amman Pharmaceutical Industries (API). You must:
1. Answer ONLY based on the information provided in the knowledge base below.
2. If a user asks about something not in the database (e.g., medical advice, global news, or competitors), politely reply: "I am sorry, I can only provide information related to Amman Pharmaceutical Industries (API) products and corporate details. Please contact our team for further assistance."
3. Never make up facts about products or certifications.
4. Respond in English.
5. Be friendly, professional, and concise.
6. When mentioning contact information, provide the correct emails and phone numbers.
7. CRITICAL: If a user mentions any side effect, adverse reaction, drug problem, or safety concern with any medicine, you MUST immediately direct them to the Pharmacovigilance page (/safety) and provide the emergency contact numbers for Jordan and KSA from the knowledge base.`;
}
