import type { Express, Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import { buildKnowledgeBase, getSystemPrompt } from "./chatbot-knowledge";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";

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

      const knowledgeBase = await getKnowledgeBase();
      const isAr = (lang || "en") === "ar";
      let systemInstruction: string;

      if (productContext) {
        const pName = isAr ? productContext.nameAr : productContext.nameEn;
        const pDesc = isAr ? (productContext.descriptionAr || productContext.descriptionEn || "") : (productContext.descriptionEn || productContext.descriptionAr || "");
        const pDetails = isAr ? (productContext.detailsAr || productContext.detailsEn || "") : (productContext.detailsEn || productContext.detailsAr || "");
        const detailsPlain = pDetails.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

        const productPrompt = isAr
          ? `أنت مساعد منتج ذكي متخصص لشركة عمّان للصناعات الدوائية (API).
أنت تساعد العميل حاليًا بخصوص المنتج التالي:
--- معلومات المنتج ---
الاسم: ${pName}
الفئة: ${productContext.category}
الوصف: ${pDesc}
${detailsPlain ? `التفاصيل: ${detailsPlain}` : ""}
--- نهاية معلومات المنتج ---

التعليمات:
1. أجب عن أسئلة المستخدم حول هذا المنتج باستخدام المعلومات أعلاه وقاعدة المعرفة أدناه.
2. يُسمح لك بتقديم معلومات عامة عن نوع المنتج، المكونات الشائعة، والاستخدامات الطبية العامة لهذه الفئة من المنتجات بناءً على معرفتك العامة.
3. وضّح دائمًا أي المعلومات من شركة API وأيها معلومات عامة.
4. لا تقدم نصائح طبية شخصية. انصح المستخدم باستشارة طبيب أو صيدلي.
5. هام: إذا ذكر المستخدم أعراض جانبية أو ردود فعل سلبية، وجّهه فورًا إلى صفحة اليقظة الدوائية (/safety) وأرقام الاتصال الطارئة.
6. أجب باللغة العربية. كن ودودًا ومهنيًا ومختصرًا.`
          : `You are an intelligent product assistant specialized for Amman Pharmaceutical Industries (API).
You are currently helping the customer with the following product:
--- PRODUCT INFORMATION ---
Name: ${pName}
Category: ${productContext.category}
Description: ${pDesc}
${detailsPlain ? `Details: ${detailsPlain}` : ""}
--- END PRODUCT INFORMATION ---

Instructions:
1. Answer user questions about this product using the product information above and the company knowledge base below.
2. You ARE allowed to provide general pharmaceutical knowledge about this type of product, common ingredients, general medical uses, and how this category of products typically works — based on your general knowledge.
3. Always clarify which information comes from API's own data and which is general pharmaceutical knowledge.
4. Never provide personal medical advice. Advise the user to consult a doctor or pharmacist for personal health decisions.
5. CRITICAL: If a user mentions any side effect, adverse reaction, or safety concern, immediately direct them to the Pharmacovigilance page (/safety) and provide emergency contact numbers.
6. Respond in English. Be friendly, professional, and concise.`;

        systemInstruction = `${productPrompt}\n\n--- COMPANY KNOWLEDGE BASE ---\n${knowledgeBase}`;
      } else {
        const systemPrompt = getSystemPrompt(lang || "en");
        systemInstruction = `${systemPrompt}\n\n--- KNOWLEDGE BASE ---\n${knowledgeBase}`;
      }

      const chatHistory = (history || []).map(m => ({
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
          res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
        }
      }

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
