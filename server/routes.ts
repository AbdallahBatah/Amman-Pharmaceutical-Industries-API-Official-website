import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";
import { registerChatbotRoutes } from "./chatbot-routes";
import { registerAdminRoutes } from "./admin-routes";

const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const cvStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `cv-${uniqueSuffix}${ext}`);
  },
});

const cvUpload = multer({
  storage: cvStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF and DOCX files are allowed"));
    }
  },
});

const safetyReportSchema = z.object({
  firstName: z.string().min(1),
  country: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  medicineName: z.string().optional().or(z.literal("")),
  batchNumber: z.string().optional().or(z.literal("")),
  sideEffect: z.string().optional().or(z.literal("")),
  notes: z.string().max(180).optional().or(z.literal("")),
});

const contactSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  subject: z.string().min(1),
  message: z.string().min(1),
});

const jobApplicationSchema = z.object({
  firstName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(1),
  jobRole: z.enum(["Marketing", "Sales", "Production", "Encapsulation", "Information Technology"]),
  notes: z.string().max(180).optional().or(z.literal("")),
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/products", async (_req, res) => {
    const products = await storage.getProducts();
    res.json(products);
  });

  app.get("/api/news", async (_req, res) => {
    const news = await storage.getNews();
    res.json(news);
  });

  app.get("/api/leaders", async (_req, res) => {
    const leaders = await storage.getLeaders();
    res.json(leaders);
  });

  app.post("/api/contact", async (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid form data", errors: parsed.error.flatten() });
    }
    await storage.createContactMessage(parsed.data);
    res.json({ success: true, message: "Message received successfully" });
  });

  app.post("/api/job-applications", (req, res) => {
    cvUpload.single("cv")(req, res, async (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({ message: "File size must be under 5MB" });
        }
        return res.status(400).json({ message: err.message });
      }
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      if (!req.file) {
        return res.status(400).json({ message: "CV file is required" });
      }

      const parsed = jobApplicationSchema.safeParse(req.body);
      if (!parsed.success) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Invalid form data", errors: parsed.error.flatten() });
      }

      try {
        const application = await storage.createJobApplication({
          ...parsed.data,
          cvPath: req.file.filename,
        });
        res.json({ success: true, message: "Application submitted successfully", id: application.id });
      } catch (error) {
        fs.unlinkSync(req.file.path);
        res.status(500).json({ message: "Failed to submit application" });
      }
    });
  });

  app.post("/api/safety-reports", async (req, res) => {
    const parsed = safetyReportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid form data", errors: parsed.error.flatten() });
    }
    try {
      await storage.createSafetyReport(parsed.data);
      res.json({ success: true, message: "Safety report submitted successfully" });
    } catch (error) {
      console.error("Safety report error:", error);
      res.status(500).json({ message: "Failed to submit safety report" });
    }
  });

  app.use("/uploads", (req, res, next) => {
    res.setHeader("Content-Disposition", "attachment");
    next();
  }, express.static(uploadsDir));

  registerChatbotRoutes(app);
  registerAdminRoutes(app);

  return httpServer;
}
