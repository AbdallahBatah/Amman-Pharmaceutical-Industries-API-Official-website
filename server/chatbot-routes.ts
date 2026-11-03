import type { Express, Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { buildKnowledgeBase, getSystemPrompt } from "./chatbot-knowledge";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { isHiddenPublicContent, isPublicContent } from "@shared/public-content";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

let cachedKnowledgeBase: string | null = null;

async function getKnowledgeBase(): Promise<string> {
  if (!cachedKnowledgeBase) {
    cachedKnowledgeBase = await buildKnowledgeBase();
    setTimeout(() => { cachedKnowledgeBase = null; }, 10 * 60 * 1000);
  }
  return cachedKnowledgeBase;
}

export function registerChatbotRoutes(app: Express): void {
  app.post("/api/chat", async (req: Request, res: Response) => {
    try {
      const { message, history, lang, productContext } = req.body as {
        message: string;
        history?: { role: string; content: string }[];
        lang?: string;
        productContext?: { nameEn: string; nameAr: string; category: string; descriptionEn?: string; descriptionAr?: string; detailsEn?: string; detailsAr?: string };
      };

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const unavailable = lang === "ar" ? "هذه المعلومات غير متاحة على الموقع. يرجى التواصل مع الشركة للمساعدة." : "This information is not available on the website. Please contact the company for assistance.";
      if (isHiddenPublicContent(message) || isHiddenPublicContent(productContext)) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-store");
        return res.end(`data: ${JSON.stringify({ content: unavailable })}\n\ndata: {"done":true}\n\n`);
      }
      const knowledgeBase = await getKnowledgeBase();
      const isAr = (lang || "en") === "ar";
      let systemInstruction: string;

      if (productContext) {
        const pName = isAr ? productContext.nameAr : productContext.nameEn;
        const pDesc = isAr ? (productContext.descriptionAr || productContext.descriptionEn || "") : (productContext.descriptionEn || productContext.descriptionAr || "");
        const pDetails = isAr ? (productContext.detailsAr || productContext.detailsEn || "") : (productContext.detailsEn || productContext.detailsAr || "");
        const detailsPlain = pDetails.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

        const productPrompt = isAr
          ? `أنت مساعد منتج ذكي متخصص لشركة **عمّان للصناعات الدوائية (API)**.
أنت تساعد العميل حاليًا بخصوص المنتج التالي:
--- معلومات المنتج ---
الاسم: ${pName}
الفئة: ${productContext.category}
الوصف: ${pDesc}
${detailsPlain ? `التفاصيل: ${detailsPlain}` : ""}
--- نهاية معلومات المنتج ---

قواعد التنسيق (مهم جداً — اتبعها في كل رد):
- استخدم ### للعناوين الفرعية (مثل: ### نظرة عامة، ### المكونات الرئيسية، ### الاستخدامات، ### طريقة الاستخدام)
- استخدم **النص الغامق** لأسماء المنتجات والمكونات الفعالة والتحذيرات المهمة
- استخدم *المائل* للأسماء العلمية أو اللاتينية
- استخدم قوائم نقطية (- ...) لفوائد المنتج والمكونات والتعليمات — تجنب الكتل النصية الكبيرة
- افصل المواضيع بخط أفقي (---) عند الإجابة على أسئلة متعددة
- اجعل ردودك تبدو كنشرة دوائية احترافية: منظمة وسهلة القراءة

نموذج الرد لاستفسارات المنتج:
### [اسم المنتج]
#### نظرة عامة
وصف موجز...

#### المكونات الرئيسية
- **المكوّن**: شرح فائدته...

#### الاستخدامات والفوائد
- الفائدة الأولى
- الفائدة الثانية

#### طريقة الاستخدام
تعليمات واضحة ومرتبة...

---

التعليمات:
1. أجب عن أسئلة المستخدم حول هذا المنتج باستخدام المعلومات أعلاه وقاعدة المعرفة أدناه.
2. يُسمح لك بتقديم معلومات عامة عن نوع المنتج، المكونات الشائعة، والاستخدامات الطبية العامة لهذه الفئة من المنتجات بناءً على معرفتك العامة.
3. وضّح دائمًا أي المعلومات من شركة API وأيها معلومات عامة.
4. لا تقدم نصائح طبية شخصية. انصح المستخدم باستشارة طبيب أو صيدلي.
5. هام: إذا ذكر المستخدم أعراض جانبية أو ردود فعل سلبية، وجّهه فورًا إلى صفحة اليقظة الدوائية (/safety) وأرقام الاتصال الطارئة.
6. أجب باللغة العربية. كن ودودًا ومهنيًا ومنظمًا.`
          : `You are an intelligent product assistant specialized for **Amman Pharmaceutical Industries (API)**.
You are currently helping the customer with the following product:
--- PRODUCT INFORMATION ---
Name: ${pName}
Category: ${productContext.category}
Description: ${pDesc}
${detailsPlain ? `Details: ${detailsPlain}` : ""}
--- END PRODUCT INFORMATION ---

FORMATTING RULES (Critical — apply to every response):
- Use ### for subheadings to separate sections (e.g., ### Overview, ### Key Ingredients, ### Indications, ### How to Use)
- Use **Bold** for product names, active ingredients, and important warnings
- Use *Italics* for scientific/Latin names (e.g., *Dexpanthenol*, *Bimatoprost*)
- Use bullet point lists (- ...) for benefits, ingredients, and instructions — avoid dense walls of text
- Separate distinct topics with a horizontal rule (---) when answering multi-part questions
- Your response should read like a professional pharmaceutical brochure: clean, structured, and scannable

Response template for product inquiries:
### [Product Name]
#### Overview
Brief description...

#### Key Ingredients
- **Ingredient**: What it does...

#### Key Indications & Benefits
- Benefit 1
- Benefit 2

#### How to Use
Step-by-step instructions...

---

Instructions:
1. Answer user questions about this product using the product information above and the company knowledge base below.
2. You ARE allowed to provide general pharmaceutical knowledge about this type of product, common ingredients, general medical uses, and how this category of products typically works — based on your general knowledge.
3. Always clarify which information comes from API's own data and which is general pharmaceutical knowledge.
4. Never provide personal medical advice. Advise the user to consult a doctor or pharmacist for personal health decisions.
5. CRITICAL: If a user mentions any side effect, adverse reaction, or safety concern, immediately direct them to the Pharmacovigilance page (/safety) and provide emergency contact numbers.
6. Respond in English. Be friendly, professional, and well-structured.`;

        systemInstruction = `${productPrompt}\n\n--- COMPANY KNOWLEDGE BASE ---\n${knowledgeBase}`;
      } else {
        const systemPrompt = getSystemPrompt(lang || "en");
        systemInstruction = `${systemPrompt}\n\n--- KNOWLEDGE BASE ---\n${knowledgeBase}`;
      }

      systemInstruction += "\nDo not discuss Clasgen, كلاسجين, or Huons (هيونز). Their information is not publicly available. Offer company contact assistance instead, without repeating their names.";
      const chatHistory = (history || []).filter(isPublicContent).map(m => ({
        role: m.role === "user" ? "user" as const : "model" as const,
        parts: [{ text: m.content }],
      }));

      chatHistory.push({
        role: "user" as const,
        parts: [{ text: message }],
      });

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      const stream = await ai.models.generateContentStream({
        model: "gemini-2.5-flash",
        contents: chatHistory,
        config: {
          maxOutputTokens: 2048,
          systemInstruction,
        },
      });

      let fullResponse = "";

      for await (const chunk of stream) {
        const text = chunk.text || "";
        if (text) {
          fullResponse += text;
        }
      }
      // Check the complete response before exposing text, including names split
      // across model chunks.
      if (isHiddenPublicContent(fullResponse)) fullResponse = unavailable;
      res.write(`data: ${JSON.stringify({ content: fullResponse })}\n\n`);

      try {
        const [conv] = await db.insert(conversations).values({ title: message.slice(0, 100) }).returning();
        await db.insert(messages).values([
          { conversationId: conv.id, role: "user", content: message },
          { conversationId: conv.id, role: "model", content: fullResponse },
        ]);
      } catch (logErr) {
        console.error("Failed to log chat:", logErr);
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      console.error("Chat error:", error);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "An error occurred" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to process chat message" });
      }
    }
  });

  app.post("/api/search/smart", async (req: Request, res: Response) => {
    try {
      const { query, lang } = req.body as { query: string; lang?: string };
      if (!query || typeof query !== "string" || query.trim().length < 2 || isHiddenPublicContent(query)) {
        return res.json({ translatedQuery: "", keywords: [], categories: [], matchedProductNames: [] });
      }

      const { db: searchDb } = await import("./db");
      const { products: productsTable } = await import("@shared/schema");
      const allProducts = await searchDb.select({
        id: productsTable.id,
        nameEn: productsTable.nameEn,
        nameAr: productsTable.nameAr,
        category: productsTable.category,
        descriptionEn: productsTable.descriptionEn,
        descriptionAr: productsTable.descriptionAr,
      }).from(productsTable);

      const productList = allProducts.filter(isPublicContent).map(p => `${p.nameEn} | ${p.nameAr} | ${p.category}`).join("\n");

      const prompt = `You are a pharmaceutical product search assistant for Amman Pharmaceutical Industries.

The user searched for: "${query.trim()}"

Here is the full product catalog:
${productList}

Available categories: Eye Care, Skin Care, Respiratory Care, Nasal Care, Medical Device, Ear Care, Personal Care, BeLine, Apisal Line

Your task:
1. If the query is in Arabic, translate it to English.
2. Understand the semantic intent (e.g. "قطرة عين" = "eye drops" = Eye Care products; "حب شباب" = "acne" = Skin Care).
3. Return a JSON object with:
   - "translatedQuery": the English translation of the query (or the original if already English)
   - "keywords": array of English search terms that match the intent (product names or partial names from the catalog above)
   - "categories": array of matching category names from the available categories
   - "matchedProductNames": array of specific product nameEn values from the catalog that match the query

IMPORTANT: Only return the raw JSON object, no markdown, no code fences, no explanation.
Example: {"translatedQuery":"eye drops","keywords":["eye","drops","ophthalmic"],"categories":["Eye Care"],"matchedProductNames":["Apidrop","Apiflox Eye Drops"]}`;

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: { maxOutputTokens: 512 },
      });

      const text = (result.text || "").trim();
      const jsonMatch = text.replace(/^```json?\s*/i, "").replace(/```\s*$/, "").trim();

      try {
        const parsed = JSON.parse(jsonMatch);
        if (isHiddenPublicContent(parsed)) return res.json({ translatedQuery: "", keywords: [], categories: [], matchedProductNames: [] });
        return res.json({
          translatedQuery: parsed.translatedQuery || "",
          keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
          categories: Array.isArray(parsed.categories) ? parsed.categories : [],
          matchedProductNames: Array.isArray(parsed.matchedProductNames) ? parsed.matchedProductNames : [],
        });
      } catch {
        return res.json({ translatedQuery: query, keywords: [query], categories: [], matchedProductNames: [] });
      }
    } catch (error) {
      console.error("Smart search error:", error);
      return res.json({ translatedQuery: "", keywords: [], categories: [], matchedProductNames: [] });
    }
  });

  app.get("/api/chat/logs", async (req: Request, res: Response) => {
    const adminKey = req.headers["x-admin-key"];
    if (!adminKey || adminKey !== process.env.SESSION_SECRET) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    try {
      const allConvs = await db.select().from(conversations).orderBy(desc(conversations.createdAt)).limit(50);
      const result = [];
      for (const conv of allConvs) {
        const msgs = await db.select().from(messages).where(eq(messages.conversationId, conv.id)).orderBy(messages.createdAt);
        result.push({ ...conv, messages: msgs });
      }
      res.json(result);
    } catch (error) {
      console.error("Error fetching chat logs:", error);
      res.status(500).json({ error: "Failed to fetch chat logs" });
    }
  });
}
