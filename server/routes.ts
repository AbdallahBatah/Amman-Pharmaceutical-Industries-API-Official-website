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
    const { db } = await import("./db");
    const { products, productCategories } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");

    const allProducts = await db.select().from(products);
    const activeProducts = allProducts.filter(p => !p.archived);
    const allPc = await db.select().from(productCategories);
    const categoryMap = new Map<string, string[]>();
    for (const pc of allPc) {
      if (!categoryMap.has(pc.productId)) categoryMap.set(pc.productId, []);
      categoryMap.get(pc.productId)!.push(pc.categoryId);
    }
    const result = activeProducts.map(p => ({
      ...p,
      categoryIds: categoryMap.get(p.id) || [],
    }));
    res.json(result);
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

  app.post("/api/coupons/validate", async (req, res) => {
    const { code } = req.body;
    if (!code || typeof code !== "string") return res.status(400).json({ message: "Coupon code required" });

    const { db } = await import("./db");
    const { coupons } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");

    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code.trim().toUpperCase()));
    if (!coupon) return res.status(404).json({ message: "Invalid coupon code" });
    if (!coupon.active) return res.status(400).json({ message: "Coupon is no longer active" });
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return res.status(400).json({ message: "Coupon has expired" });
    if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) return res.status(400).json({ message: "Coupon usage limit reached" });

    res.json({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    });
  });

  const SHIPPING_FEES: Record<string, number> = {
    "Amman": 200, "Zarqa": 300, "Irbid": 350, "Balqa": 300, "Madaba": 300,
    "Mafraq": 400, "Jerash": 350, "Ajloun": 350, "Karak": 400, "Tafilah": 450,
    "Ma'an": 500, "Aqaba": 500,
  };
  const TAX_RATE = 0.16;

  app.post("/api/checkout", async (req, res) => {
    const { db } = await import("./db");
    const { orders, customers, coupons, products } = await import("@shared/schema");
    const { eq, inArray } = await import("drizzle-orm");

    const checkoutSchema = z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      email: z.string().email(),
      phone: z.string().min(5),
      governorate: z.string().min(1),
      city: z.string().min(1),
      street: z.string().min(1),
      building: z.string().optional().or(z.literal("")),
      apartment: z.string().optional().or(z.literal("")),
      paymentMethod: z.enum(["cod"]),
      couponCode: z.string().optional().or(z.literal("")),
      items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().int().positive().max(100),
      })).min(1),
    });

    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid checkout data", errors: parsed.error.flatten() });

    const data = parsed.data;

    const productIds = data.items.map((i) => i.productId);
    const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const verifiedItems: Array<{ productId: string; nameEn: string; nameAr: string; price: number; quantity: number; category: string }> = [];
    for (const item of data.items) {
      const prod = productMap.get(item.productId);
      if (!prod || !prod.price || !prod.forSale) return res.status(400).json({ message: `Product "${prod?.nameEn || item.productId}" is not available for sale` });
      const effectivePrice = (prod.discountPercent ?? 0) > 0
        ? Math.round(prod.price * (100 - prod.discountPercent!) / 100)
        : prod.price;
      verifiedItems.push({
        productId: prod.id,
        nameEn: prod.nameEn,
        nameAr: prod.nameAr,
        price: effectivePrice,
        quantity: item.quantity,
        category: prod.category,
      });
    }

    const subtotal = verifiedItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingFee = SHIPPING_FEES[data.governorate] || 500;
    const tax = Math.round(subtotal * TAX_RATE);

    let discount = 0;
    let appliedCouponCode: string | null = null;
    if (data.couponCode) {
      const code = data.couponCode.trim().toUpperCase();
      const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code));
      if (coupon && coupon.active) {
        if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
          return res.status(400).json({ message: "Coupon has expired" });
        }
        if (coupon.usageLimit && (coupon.usageCount || 0) >= coupon.usageLimit) {
          return res.status(400).json({ message: "Coupon usage limit reached" });
        }
        if (coupon.discountType === "percentage") {
          discount = Math.round(subtotal * coupon.discountValue / 100);
        } else {
          discount = coupon.discountValue;
        }
        appliedCouponCode = coupon.code;
        await db.update(coupons).set({ usageCount: (coupon.usageCount || 0) + 1 }).where(eq(coupons.id, coupon.id));
      }
    }

    const total = Math.max(0, subtotal + shippingFee + tax - discount);
    const trackingNumber = `API-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const customerName = `${data.firstName} ${data.lastName}`;
    const accessToken = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

    const [order] = await db.insert(orders).values({
      trackingNumber,
      customerName,
      customerEmail: data.email,
      customerPhone: data.phone,
      firstName: data.firstName,
      lastName: data.lastName,
      governorate: data.governorate,
      city: data.city,
      street: data.street,
      building: data.building || null,
      apartment: data.apartment || null,
      paymentMethod: data.paymentMethod,
      items: verifiedItems,
      subtotal,
      shippingFee,
      tax,
      discount,
      couponCode: appliedCouponCode,
      total,
      status: "pending",
    }).returning();

    const existingCustomers = await db.select().from(customers).where(eq(customers.email, data.email));
    if (existingCustomers.length === 0) {
      await db.insert(customers).values({
        name: customerName,
        email: data.email,
        phone: data.phone,
      });
    }

    res.json({
      orderId: order.id,
      trackingNumber: order.trackingNumber,
      accessToken,
    });
  });

  const orderAccessTokens = new Map<string, string>();

  app.get("/api/orders/:id", async (req, res) => {
    const { db } = await import("./db");
    const { orders } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");

    const [order] = await db.select().from(orders).where(eq(orders.id, req.params.id));
    if (!order) return res.status(404).json({ message: "Order not found" });

    const safeOrder = {
      id: order.id,
      trackingNumber: order.trackingNumber,
      customerName: order.customerName,
      governorate: order.governorate,
      city: order.city,
      street: order.street,
      building: order.building,
      apartment: order.apartment,
      paymentMethod: order.paymentMethod,
      items: order.items,
      subtotal: order.subtotal,
      shippingFee: order.shippingFee,
      tax: order.tax,
      discount: order.discount,
      couponCode: order.couponCode,
      total: order.total,
      status: order.status,
      date: order.date,
    };
    res.json(safeOrder);
  });

  registerChatbotRoutes(app);
  registerAdminRoutes(app);

  return httpServer;
}
