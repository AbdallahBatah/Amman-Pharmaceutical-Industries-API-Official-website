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
import { registerHyperPayRoutes } from "./hyperpay-routes";
import { db } from "./db";
import { products, productCategories, newsArticles, shippingSettings } from "@shared/schema";
import { eq } from "drizzle-orm";
import { generateProductMetaTitle, generateProductMetaDescription, generateProductImageAlt } from "@shared/seo-utils";
import { DEFAULT_SHIPPING_CONFIG } from "@shared/shipping";
import { publicNewsArticle, isStoredNewsImage, storedNewsImageBytes } from "./news-images";
import { isHiddenPublicContent, isPublicContent } from "@shared/public-content";
import { guardPublicContent } from "./public-content";

let productsCache: { data: unknown[]; ts: number } | null = null;
const PRODUCTS_CACHE_TTL = 5 * 60 * 1000;

export function invalidateProductsCache() {
  productsCache = null;
}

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

export async function getShippingConfig() {
  const rows = await db.select().from(shippingSettings);
  if (rows.length > 0) return rows[0].config as typeof DEFAULT_SHIPPING_CONFIG;
  return DEFAULT_SHIPPING_CONFIG;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use(guardPublicContent);
  registerHyperPayRoutes(app);

  app.get("/product-category/all-products/beline-en/", (_req, res) => {
    res.redirect(301, "/en/shop");
  });
  app.get("/product-category/all-products/beline-en", (_req, res) => {
    res.redirect(301, "/en/shop");
  });

  app.get("/belong-woman-package", (_req, res) => {
    res.redirect(301, "/en/product/belong-woman-package");
  });
  app.get("/belong-women-package", (_req, res) => {
    res.redirect(301, "/en/product/belong-woman-package");
  });
  app.get("/en/product/belong-women-package", (_req, res) => {
    res.redirect(301, "/en/product/belong-woman-package");
  });

  app.get("/api/products", async (_req, res) => {
    const now = Date.now();
    if (productsCache && now - productsCache.ts < PRODUCTS_CACHE_TTL) {
      res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      res.setHeader("X-Cache", "HIT");
      return res.json(productsCache.data);
    }

    const [allProducts, allPc] = await Promise.all([
      db.select().from(products),
      db.select().from(productCategories),
    ]);
    const activeProducts = allProducts.filter(p => isPublicContent(p) && (p.status === "active" || p.status === "out_of_stock"));
    const categoryMap = new Map<string, string[]>();
    for (const pc of allPc) {
      if (!categoryMap.has(pc.productId)) categoryMap.set(pc.productId, []);
      categoryMap.get(pc.productId)!.push(pc.categoryId);
    }
    const result = activeProducts.map(p => ({
      id: p.id,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      descriptionEn: p.descriptionEn ? p.descriptionEn.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220) : null,
      descriptionAr: p.descriptionAr ? p.descriptionAr.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 220) : null,
      category: p.category,
      image: p.image,
      isForSale: p.isForSale,
      price: p.price,
      buttonTextOverride: p.buttonTextOverride,
      status: p.status,
      stock: p.stock,
      discountPercent: p.discountPercent,
      slug: p.slug,
      sortOrder: p.sortOrder,
      seoTitle: generateProductMetaTitle(p.nameEn, p.category, p.seoTitle),
      seoDescription: generateProductMetaDescription(p.nameEn, p.category, p.descriptionEn, p.seoDescription),
      imageAlt: generateProductImageAlt(p.nameEn, p.category, p.imageAlt),
      categoryIds: categoryMap.get(p.id) || [],
    }));

    productsCache = { data: result, ts: now };
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    res.setHeader("X-Cache", "MISS");
    res.json(result);
  });

  // Single product by slug (public)
  app.get("/api/products/slug/:slug", async (req, res) => {
    try {
      const [product] = await db.select().from(products).where(eq(products.slug, req.params.slug));
      if (!product || isHiddenPublicContent(product) || (product.status !== "active" && product.status !== "out_of_stock")) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      res.json({
        ...product,
        seoTitle: generateProductMetaTitle(product.nameEn, product.category, product.seoTitle),
        seoDescription: generateProductMetaDescription(product.nameEn, product.category, product.descriptionEn, product.seoDescription),
        imageAlt: generateProductImageAlt(product.nameEn, product.category, product.imageAlt),
      });
    } catch {
      res.status(500).json({ message: "Failed to fetch product" });
    }
  });

  // Dynamic sitemap.xml
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const [allProducts, allNews] = await Promise.all([
        db.select().from(products),
        db.select().from(newsArticles),
      ]);

      const activeProducts = allProducts.filter(p => isPublicContent(p) && p.status === "active" && p.slug);
      const BASE = "https://ammanpharma.com";
      const today = new Date().toISOString().split("T")[0];

      const staticUrls = [
        { loc: `${BASE}/en`, priority: "1.0", changefreq: "weekly" },
        { loc: `${BASE}/ar`, priority: "1.0", changefreq: "weekly" },
        { loc: `${BASE}/en/about`, priority: "0.9", changefreq: "monthly" },
        { loc: `${BASE}/ar/%D8%B9%D9%86-%D8%A7%D9%84%D8%B4%D8%B1%D9%83%D8%A9`, priority: "0.9", changefreq: "monthly" },
        { loc: `${BASE}/en/products`, priority: "0.9", changefreq: "weekly" },
        { loc: `${BASE}/ar/%D8%A7%D9%84%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA`, priority: "0.9", changefreq: "weekly" },
        { loc: `${BASE}/en/shop`, priority: "0.8", changefreq: "weekly" },
        { loc: `${BASE}/ar/%D8%A7%D9%84%D9%85%D8%AA%D8%AC%D8%B1`, priority: "0.8", changefreq: "weekly" },
        { loc: `${BASE}/en/news`, priority: "0.8", changefreq: "weekly" },
        { loc: `${BASE}/ar/%D8%A7%D9%84%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1`, priority: "0.8", changefreq: "weekly" },
        { loc: `${BASE}/en/quality`, priority: "0.8", changefreq: "monthly" },
        { loc: `${BASE}/en/facilities`, priority: "0.8", changefreq: "monthly" },
        { loc: `${BASE}/en/markets`, priority: "0.8", changefreq: "monthly" },
        { loc: `${BASE}/en/cmo`, priority: "0.8", changefreq: "monthly" },
        { loc: `${BASE}/en/careers`, priority: "0.8", changefreq: "weekly" },
        { loc: `${BASE}/en/contact`, priority: "0.8", changefreq: "monthly" },
        { loc: `${BASE}/en/leadership`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/board-of-directors`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/journey`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/strategy`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/business-development`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/partnerships`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/safety`, priority: "0.7", changefreq: "monthly" },
        { loc: `${BASE}/en/corporate-responsibility`, priority: "0.7", changefreq: "monthly" },
      ];

      const productUrls = activeProducts.map(p => [
        `  <url>\n    <loc>${BASE}/en/product/${p.slug}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
        `  <url>\n    <loc>${BASE}/ar/%D9%85%D9%86%D8%AA%D8%AC/${p.slug}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`,
      ]).flat();

      const newsUrls = allNews.filter(n => isPublicContent(n) && n.slugEn).map(n => [
        `  <url>\n    <loc>${BASE}/en/news/${n.slugEn}</loc>\n    <lastmod>${n.publishedAt ? new Date(n.publishedAt).toISOString().split("T")[0] : today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>`,
        n.slugAr ? `  <url>\n    <loc>${BASE}/ar/%D8%A7%D9%84%D8%A3%D8%AE%D8%A8%D8%A7%D8%B1/${n.slugAr}</loc>\n    <lastmod>${n.publishedAt ? new Date(n.publishedAt).toISOString().split("T")[0] : today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.7</priority>\n  </url>` : null,
      ]).flat().filter(Boolean);

      const staticEntries = staticUrls.map(u =>
        `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
      );

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...staticEntries, ...productUrls, ...newsUrls].join("\n")}\n</urlset>`;

      res.setHeader("Content-Type", "application/xml");
      res.setHeader("Cache-Control", "public, max-age=3600");
      res.send(xml);
    } catch (err) {
      console.error("Sitemap error:", err);
      res.status(500).send("Failed to generate sitemap");
    }
  });

  app.get("/api/markets", async (_req, res) => {
    const allMarkets = await storage.getActiveMarkets();
    res.json(allMarkets.filter(isPublicContent));
  });

  app.get("/api/page-images", async (_req, res) => {
    const rows = await storage.getPageImages();
    const map: Record<string, string | null> = {};
    rows.filter(isPublicContent).forEach((r) => { map[r.pageKey] = r.imagePath; });
    res.json(map);
  });

  app.get("/api/news", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const news = await storage.getNews();
    res.json(news.filter(isPublicContent).map(publicNewsArticle));
  });

  app.get("/api/news/:idOrSlug", async (req, res) => {
    try {
      const { db } = await import("./db");
      const { newsArticles } = await import("@shared/schema");
      const { eq, or } = await import("drizzle-orm");
      const param = req.params.idOrSlug;
      const [article] = await db.select().from(newsArticles).where(
        or(eq(newsArticles.id, param), eq(newsArticles.slugEn, param), eq(newsArticles.slugAr, param))
      );
      if (!article || isHiddenPublicContent(article)) return res.status(404).json({ message: "Article not found" });
      res.json(publicNewsArticle(article));
    } catch {
      res.status(500).json({ message: "Failed to fetch article" });
    }
  });


  app.get("/api/leaders", async (_req, res) => {
    const leaders = await storage.getLeaders();
    res.json(leaders.filter(isPublicContent));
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

  app.use("/uploads/products", express.static(path.join(process.cwd(), "public", "uploads", "products")));
  app.get("/uploads/news/stored/:id", async (req, res) => {
    try {
      const [article] = await db.select()
        .from(newsArticles).where(eq(newsArticles.id, String(req.params.id)));
      if (!article || isHiddenPublicContent(article) || !isStoredNewsImage(article.image)) return res.sendStatus(404);
      res.setHeader("Content-Type", "image/webp");
      res.setHeader("Cache-Control", "public, max-age=60");
      return res.send(storedNewsImageBytes(article.image));
    } catch (error) {
      console.error("Failed to serve news image:", error);
      return res.sendStatus(500);
    }
  });
  app.use("/uploads/news", express.static(path.join(process.cwd(), "public", "uploads", "news")));
  app.use("/uploads/pages", express.static(path.join(process.cwd(), "public", "uploads", "pages")));
  app.use("/uploads/certifications", express.static(path.join(process.cwd(), "public", "uploads", "certifications")));
  app.use("/uploads", (req, res, next) => {
    if (req.path.toLowerCase().endsWith(".pdf")) {
      res.setHeader("Content-Disposition", "attachment");
    }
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

  const TAX_RATE = 0.16;

  app.get("/api/shipping/config", async (_req, res) => {
    const config = await getShippingConfig();
    res.json(config);
  });

  app.post("/api/checkout", async (req, res) => {
    const { db } = await import("./db");
    const { orders, customers, coupons, products } = await import("@shared/schema");
    const { eq, inArray } = await import("drizzle-orm");
    const { getZoneForGovernorate, getShippingFee, getAvailableSpeeds, isInBlackoutWindow } = await import("@shared/shipping");
    const config = await getShippingConfig();

    const checkoutSchema = z.object({
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      email: z.string().email(),
      phone: z.string().min(5),
      governorate: z.string().optional().or(z.literal("")),
      city: z.string().optional().or(z.literal("")),
      street: z.string().optional().or(z.literal("")),
      building: z.string().optional().or(z.literal("")),
      apartment: z.string().optional().or(z.literal("")),
      paymentMethod: z.enum(["cod", "card"]),
      deliveryMethod: z.enum(["delivery", "pickup"]).default("delivery"),
      deliverySpeed: z.enum(["standard", "fast", "express"]).default("standard"),
      shippingNotes: z.string().optional().or(z.literal("")),
      couponCode: z.string().optional().or(z.literal("")),
      items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().int().positive().max(100),
      })).min(1),
    });

    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid checkout data", errors: parsed.error.flatten() });

    const data = parsed.data;

    if (data.deliveryMethod === "delivery" && (!data.governorate || !data.city || !data.street)) {
      return res.status(400).json({ message: "Address is required for delivery orders" });
    }

    if (data.deliveryMethod === "delivery") {
      const zone = getZoneForGovernorate(data.governorate!);
      const speeds = getAvailableSpeeds(config, zone);
      const selectedSpeed = speeds.find(s => s.speed === data.deliverySpeed);
      if (!selectedSpeed || !selectedSpeed.available) {
        return res.status(400).json({ message: `${data.deliverySpeed} delivery is not available for your area` });
      }
    }

    if (data.deliveryMethod === "pickup" && !config.methods.pickup.enabled) {
      return res.status(400).json({ message: "Store pickup is currently not available" });
    }

    const productIds = data.items.map((i) => i.productId);
    const dbProducts = await db.select().from(products).where(inArray(products.id, productIds));
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    const verifiedItems: Array<{ productId: string; nameEn: string; nameAr: string; price: number; quantity: number; category: string }> = [];
    for (const item of data.items) {
      const prod = productMap.get(item.productId);
      if (!prod || !prod.price || prod.status !== "active" || !prod.isForSale) return res.status(400).json({ message: `Product "${prod?.nameEn || item.productId}" is not available for sale` });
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
    const zone = data.deliveryMethod === "delivery" ? getZoneForGovernorate(data.governorate!) : "zone1";
    const shippingFee = getShippingFee(config, data.deliveryMethod, data.deliverySpeed, zone, subtotal);
    const tax = 0;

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
      governorate: data.deliveryMethod === "delivery" ? data.governorate! : "Pickup",
      city: data.deliveryMethod === "delivery" ? data.city! : "Store",
      street: data.deliveryMethod === "delivery" ? data.street! : "",
      building: data.building || null,
      apartment: data.apartment || null,
      paymentMethod: data.paymentMethod,
      deliveryMethod: data.deliveryMethod,
      deliverySpeed: data.deliverySpeed,
      shippingNotes: data.shippingNotes || null,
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

  app.get("/api/certifications", async (_req, res) => {
    try {
      const certs = await storage.getActiveCertifications();
      res.json(certs.filter(isPublicContent));
    } catch {
      res.status(500).json({ message: "Failed to load certifications" });
    }
  });

  registerChatbotRoutes(app);
  registerAdminRoutes(app);

  app.get("/sitemap.xml", async (req, res) => {
    const { db } = await import("./db");
    const { products, categories, newsArticles } = await import("@shared/schema");
    const { inArray, desc } = await import("drizzle-orm");

    const host = (req.get("host") || "").replace(/^www\./, "");
    const baseUrl = req.protocol + "://" + host;

    const activeProducts = await db.select().from(products).where(inArray(products.status, ["active", "out_of_stock"]));
    const allCategories = await db.select().from(categories);
    const allNews = await db.select({
      id: newsArticles.id,
      slugEn: newsArticles.slugEn,
      slugAr: newsArticles.slugAr,
      publishedAt: newsArticles.publishedAt,
    }).from(newsArticles).orderBy(desc(newsArticles.publishedAt));

    const staticPages = [
      "/", "/about", "/strategy", "/leadership", "/board-of-directors",
      "/journey", "/facilities", "/quality", "/markets", "/cmo",
      "/business-development", "/partnerships", "/news", "/products",
      "/contact", "/careers", "/safety", "/corporate-responsibility",
    ];

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`;

    for (const page of staticPages) {
      xml += `  <url>\n    <loc>${baseUrl}${page}</loc>\n    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}${page}"/>\n    <xhtml:link rel="alternate" hreflang="ar" href="${baseUrl}${page}"/>\n    <changefreq>weekly</changefreq>\n    <priority>${page === "/" ? "1.0" : "0.8"}</priority>\n  </url>\n`;
    }

    for (const product of activeProducts.filter(isPublicContent)) {
      xml += `  <url>\n    <loc>${baseUrl}/products/${product.id}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>\n`;
    }

    for (const category of allCategories.filter(isPublicContent)) {
      xml += `  <url>\n    <loc>${baseUrl}/products?category=${category.slug}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
    }

    for (const a of allNews.filter(isPublicContent)) {
      const slugEn = a.slugEn || a.id;
      const slugAr = a.slugAr || a.id;
      const date = a.publishedAt ? new Date(a.publishedAt).toISOString().split("T")[0] : "";
      xml += `  <url>\n    <loc>${baseUrl}/news/${slugEn}</loc>\n    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}/news/${slugEn}"/>\n    <xhtml:link rel="alternate" hreflang="ar" href="${baseUrl}/news/${encodeURIComponent(slugAr)}"/>\n    ${date ? `<lastmod>${date}</lastmod>\n    ` : ""}<changefreq>monthly</changefreq>\n    <priority>0.6</priority>\n  </url>\n`;
    }

    xml += `</urlset>`;

    res.set("Content-Type", "application/xml; charset=utf-8");
    res.send(xml);
  });

  app.get("/robots.txt", (req, res) => {
    const host = (req.get("host") || "").replace(/^www\./, "");
    const baseUrl = req.protocol + "://" + host;
    const content = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cart\nDisallow: /checkout\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
    res.set("Content-Type", "text/plain");
    res.send(content);
  });

  app.get("/llms.txt", async (req, res) => {
    const { db } = await import("./db");
    const { products, categories } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");

    const allCategories = await db.select().from(categories);
    const activeProducts = await db.select().from(products).where(eq(products.status, "active"));
    const topProducts = activeProducts.filter(isPublicContent).slice(0, 20);

    let content = `# Amman Pharmaceutical Industries (API)\n\n`;
    content += `Amman Pharmaceutical Industries (API) is a leading pharmaceutical manufacturing company based in Amman, Jordan. API specializes in the development, manufacturing, and marketing of high-quality pharmaceutical products including generics, branded generics, and contract manufacturing services.\n\n`;
    content += `## Product Categories\n\n`;
    for (const cat of allCategories.filter(isPublicContent)) {
      content += `- ${cat.nameEn}\n`;
    }
    content += `\n## Top Products\n\n`;
    for (const product of topProducts) {
      content += `- ${product.nameEn}\n`;
    }

    res.set("Content-Type", "text/plain");
    res.send(content);
  });

  app.get("/.well-known/llms-full.txt", async (_req, res) => {
    const { db } = await import("./db");
    const { products, categories } = await import("@shared/schema");
    const { eq } = await import("drizzle-orm");
    const { generateProductMetaDescription, generateCategoryMetaDescription } = await import("@shared/seo-utils");

    const allCategories = await db.select().from(categories);
    const activeProducts = await db.select().from(products).where(eq(products.status, "active"));

    let content = `# Amman Pharmaceutical Industries (API) - Full Information\n\n`;
    content += `## About the Company\n\n`;
    content += `Amman Pharmaceutical Industries (API) is a leading pharmaceutical manufacturing company based in Amman, Jordan. Established with a vision to provide affordable, high-quality medicines, API has grown to become one of the most trusted pharmaceutical companies in the Middle East and North Africa region.\n\n`;
    content += `API specializes in the development, manufacturing, and marketing of pharmaceutical products across multiple therapeutic areas. The company operates state-of-the-art manufacturing facilities that comply with international quality standards including GMP (Good Manufacturing Practice).\n\n`;
    content += `## Services\n\n`;
    content += `- Contract Manufacturing (CMO)\n`;
    content += `- Business Development & Partnerships\n`;
    content += `- Research & Development\n`;
    content += `- Quality Assurance & Control\n\n`;
    content += `## Markets\n\n`;
    content += `API serves markets across the Middle East, North Africa, and beyond, delivering pharmaceutical products to patients who need them.\n\n`;
    content += `## Product Categories\n\n`;
    for (const cat of allCategories.filter(isPublicContent)) {
      const desc = cat.seoDescription || generateCategoryMetaDescription(cat.nameEn);
      content += `### ${cat.nameEn}\n${desc}\n\n`;
    }
    content += `## All Active Products\n\n`;
    for (const product of activeProducts.filter(isPublicContent)) {
      content += `### ${product.nameEn}\n`;
      const desc = product.seoDescription || generateProductMetaDescription(product.nameEn, product.category, product.descriptionEn);
      content += `${desc}\n`;
      content += `- Category: ${product.category}\n\n`;
    }

    res.set("Content-Type", "text/plain");
    res.send(content);
  });

  return httpServer;
}
