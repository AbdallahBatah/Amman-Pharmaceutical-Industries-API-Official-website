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
      const { message, history, lang } = req.body as {
        message: string;
        history?: { role: string; content: string }[];
        lang?: string;
      };

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message is required" });
      }

      const knowledgeBase = await getKnowledgeBase();
      const systemPrompt = getSystemPrompt(lang || "en");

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
          systemInstruction: `${systemPrompt}\n\n--- KNOWLEDGE BASE ---\n${knowledgeBase}`,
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
