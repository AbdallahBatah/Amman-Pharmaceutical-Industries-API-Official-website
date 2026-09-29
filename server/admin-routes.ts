import type { Express } from "express";
import { requireAuth, requireRole, hashPassword } from "./auth";
import { storage } from "./storage";
import { invalidateProductsCache } from "./routes";
import { db } from "./db";
import {
  products, newsArticles, contactMessages, safetyReports,
  jobApplications, users, orders, customers, coupons, categories, productCategories,
  shippingSettings, markets,
  PRODUCT_STATUSES,
} from "@shared/schema";
import { eq, desc, sql, isNull, isNotNull, asc, inArray } from "drizzle-orm";
import { z } from "zod";
import ExcelJS from "exceljs";
import multer from "multer";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import { publicNewsArticle, isStoredNewsImage } from "./news-images";

const productImagesDir = path.join(process.cwd(), "public", "uploads", "products");
if (!fs.existsSync(productImagesDir)) {
  fs.mkdirSync(productImagesDir, { recursive: true });
}

const pageImagesDir = path.join(process.cwd(), "public", "uploads", "pages");
if (!fs.existsSync(pageImagesDir)) {
  fs.mkdirSync(pageImagesDir, { recursive: true });
}

const newsImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});

const pageImageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, pageImagesDir),
  filename: (req, file, cb) => {
    const pageKey = (req.params.pageKey || "page").replace(/[^a-z0-9-]/g, "");
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${pageKey}-${Date.now()}${ext}`);
  },
});

const pageImageUpload = multer({
  storage: pageImageStorage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});

const productImageStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, productImagesDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `product-${uniqueSuffix}${ext}`);
  },
});

const productImageUpload = multer({
  storage: productImageStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only image files are allowed (JPEG, PNG, WebP, GIF, AVIF)"));
  },
});

const PRODUCT_EXPORT_COLUMNS = [
  "Name (EN)", "Name (AR)", "Category", "Description (EN)", "Description (AR)",
  "For Sale", "Price", "Stock", "Discount %", "Button Text", "Status",
  "Sort Order", "Image", "SEO Title", "SEO Description", "Focus Keyword", "Image Alt"
];

function productToRow(p: any) {
  return {
    "Name (EN)": p.nameEn || "",
    "Name (AR)": p.nameAr || "",
    "Category": p.category || "",
    "Description (EN)": p.descriptionEn || "",
    "Description (AR)": p.descriptionAr || "",
    "For Sale": p.isForSale ? "yes" : "no",
    "Price": p.price || 0,
    "Stock": p.stock || 0,
    "Discount %": p.discountPercent || 0,
    "Button Text": p.buttonTextOverride || "",
    "Status": p.status || "draft",
    "Sort Order": p.sortOrder || 0,
    "Image": p.image || "",
    "SEO Title": p.seoTitle || "",
    "SEO Description": p.seoDescription || "",
    "Focus Keyword": p.focusKeyword || "",
    "Image Alt": p.imageAlt || "",
  };
}

function parseImportRow(row: any) {
  const rawForSale = row.isForSale ?? row["For Sale"] ?? row["is_for_sale"] ?? false;
  const isForSale = rawForSale === true || rawForSale === "true" || rawForSale === 1 || rawForSale === "1" || rawForSale === "yes";
  return {
    nameEn: row.nameEn || row["Name (EN)"] || "",
    nameAr: row.nameAr || row["Name (AR)"] || "",
    category: row.category || row["Category"] || "Uncategorized",
    descriptionEn: row.descriptionEn || row["Description (EN)"] || "",
    descriptionAr: row.descriptionAr || row["Description (AR)"] || "",
    image: row.image || row["Image"] || null,
    isForSale,
    price: Number(row.price || row["Price"] || 0),
    stock: Number(row.stock || row["Stock"] || 0),
    discountPercent: Number(row.discountPercent || row["Discount %"] || 0),
    buttonTextOverride: row.buttonTextOverride || row["Button Text"] || row["button_text_override"] || null,
    status: row.status || row["Status"] || "draft",
    sortOrder: Number(row.sortOrder || row["Sort Order"] || 0),
    seoTitle: row.seoTitle || row["SEO Title"] || null,
    seoDescription: row.seoDescription || row["SEO Description"] || null,
    focusKeyword: row.focusKeyword || row["Focus Keyword"] || null,
    imageAlt: row.imageAlt || row["Image Alt"] || null,
  };
}

const productSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  descriptionEn: z.string().optional().or(z.literal("")),
  descriptionAr: z.string().optional().or(z.literal("")),
  detailsEn: z.string().optional().or(z.literal("")).nullable(),
  detailsAr: z.string().optional().or(z.literal("")).nullable(),
  category: z.string().min(1),
  image: z.string().optional().or(z.literal("")).nullable(),
  isForSale: z.boolean().optional().default(false),
  price: z.number().int().min(0).optional().default(0),
  buttonTextOverride: z.string().optional().or(z.literal("")).nullable(),
  status: z.enum(["active", "draft", "out_of_stock", "not_available", "archived"]).default("draft"),
  stock: z.number().int().min(0).optional().default(0),
  discountPercent: z.number().int().min(0).max(100).optional().default(0),
  sortOrder: z.number().optional().default(0),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  focusKeyword: z.string().optional().nullable(),
  imageAlt: z.string().optional().nullable(),
}).superRefine((data, ctx) => {
  if (data.isForSale && data.status === "active" && (!data.price || data.price <= 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price must be greater than 0 when a for-sale product is active", path: ["price"] });
  }
});

const bulkActionSchema = z.object({
  action: z.enum(["update_stock", "update_price", "set_discount", "change_category", "change_type", "delete", "set_status"]),
  productIds: z.array(z.string()).min(1),
  value: z.union([z.string(), z.number(), z.null()]).optional(),
});

const newsSchema = z.object({
  titleEn: z.string().min(1),
  titleAr: z.string().min(1),
  slugEn: z.string().optional().or(z.literal("")).nullable(),
  slugAr: z.string().optional().or(z.literal("")).nullable(),
  summaryEn: z.string().optional().or(z.literal("")),
  summaryAr: z.string().optional().or(z.literal("")).nullable(),
  contentEn: z.string().optional().or(z.literal("")).nullable(),
  contentAr: z.string().optional().or(z.literal("")).nullable(),
  image: z.string().optional().or(z.literal("")).nullable(),
  publishedAt: z.string().optional().nullable(),
  isArManuallyEdited: z.boolean().optional().default(false),
});

function makeSlugEn(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 80);
}

function makeSlugAr(title: string): string {
  return title.replace(/[^\u0600-\u06FF\s\d-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-").slice(0, 100);
}

const userSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  role: z.enum(["super_admin", "editor", "shop_manager"]),
});

const orderSchema = z.object({
  customerName: z.string().min(1),
  customerEmail: z.string().email().optional().or(z.literal("")).nullable(),
  date: z.string().optional().nullable(),
  total: z.number().min(0),
  status: z.enum(["pending", "processing", "completed", "cancelled"]).default("pending"),
});

const customerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional().or(z.literal("")).nullable(),
  company: z.string().optional().or(z.literal("")).nullable(),
});

const couponSchema = z.object({
  code: z.string().min(1),
  discountType: z.enum(["percentage", "fixed"]).default("percentage"),
  discountValue: z.number().min(0),
  expiresAt: z.string().optional().nullable(),
  usageLimit: z.number().optional().nullable(),
  active: z.boolean().default(true),
});

const categorySchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  slug: z.string().min(1),
  parentId: z.string().optional().or(z.literal("")).nullable(),
  thumbnail: z.string().optional().or(z.literal("")).nullable(),
  seoTitle: z.string().optional().or(z.literal("")).nullable(),
  seoDescription: z.string().optional().or(z.literal("")).nullable(),
  sortOrder: z.number().optional().default(0),
});

export function registerAdminRoutes(app: Express): void {
  app.get("/api/admin/stats", requireAuth, async (_req, res) => {
    try {
      const [prodCount] = await db.select({ count: sql<number>`count(*)` }).from(products);
      const [newsCount] = await db.select({ count: sql<number>`count(*)` }).from(newsArticles);
      const [msgCount] = await db.select({ count: sql<number>`count(*)` }).from(contactMessages);
      const [safetyCount] = await db.select({ count: sql<number>`count(*)` }).from(safetyReports);
      const [jobCount] = await db.select({ count: sql<number>`count(*)` }).from(jobApplications);
      const [userCount] = await db.select({ count: sql<number>`count(*)` }).from(users);
      const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(isNull(orders.trashedAt));
      const [orderTrashCount] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(isNotNull(orders.trashedAt));
      const [customerCount] = await db.select({ count: sql<number>`count(*)` }).from(customers);
      const [couponCount] = await db.select({ count: sql<number>`count(*)` }).from(coupons);
      const [categoryCount] = await db.select({ count: sql<number>`count(*)` }).from(categories);
      res.json({
        products: Number(prodCount.count),
        news: Number(newsCount.count),
        messages: Number(msgCount.count),
        safetyReports: Number(safetyCount.count),
        jobApplications: Number(jobCount.count),
        users: Number(userCount.count),
        orders: Number(orderCount.count),
        ordersTrash: Number(orderTrashCount.count),
        customers: Number(customerCount.count),
        coupons: Number(couponCount.count),
        categories: Number(categoryCount.count),
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/api/admin/products", requireAuth, async (_req, res) => {
    const all = await db.select().from(products).orderBy(products.sortOrder);
    res.json(all);
  });

  app.post("/api/admin/products", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const { generateProductSlug } = await import("@shared/seo-utils");
    const baseSlug = generateProductSlug(parsed.data.nameEn);
    // Ensure uniqueness by appending suffix if needed
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
      const [existing] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug));
      if (!existing) break;
      slug = `${baseSlug}-${suffix++}`;
    }
    const [p] = await db.insert(products).values({ ...parsed.data, slug }).returning();
    res.json(p);
  });

  app.put("/api/admin/products/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const { generateProductSlug } = await import("@shared/seo-utils");
    // Only regenerate slug if nameEn changed and current slug would be different
    const [existing] = await db.select().from(products).where(eq(products.id, req.params.id));
    let slug = existing?.slug;
    if (!slug || existing?.nameEn !== parsed.data.nameEn) {
      const baseSlug = generateProductSlug(parsed.data.nameEn);
      slug = baseSlug;
      let suffix = 1;
      while (true) {
        const [conflict] = await db.select({ id: products.id }).from(products).where(eq(products.slug, slug));
        if (!conflict || conflict.id === req.params.id) break;
        slug = `${baseSlug}-${suffix++}`;
      }
    }
    const [p] = await db.update(products).set({ ...parsed.data, slug }).where(eq(products.id, req.params.id)).returning();
    if (!p) return res.status(404).json({ message: "Product not found" });
    invalidateProductsCache();
    res.json(p);
  });

  app.delete("/api/admin/products/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    await db.delete(products).where(eq(products.id, req.params.id));
    invalidateProductsCache();
    res.json({ success: true });
  });

  app.post("/api/admin/products/bulk", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = bulkActionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const { action, productIds, value } = parsed.data;
    try {
      const result = await db.transaction(async (tx) => {
        switch (action) {
          case "update_stock": {
            const stockVal = Number(value);
            if (isNaN(stockVal) || stockVal < 0) throw new Error("Invalid stock value");
            const updated = await tx.update(products).set({ stock: stockVal }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          case "update_price": {
            const priceVal = Number(value);
            if (isNaN(priceVal) || priceVal < 0) throw new Error("Invalid price value");
            if (priceVal === 0) {
              await tx.update(products).set({ price: 0 }).where(inArray(products.id, productIds));
            }
            const updated = await tx.update(products).set({ price: priceVal }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          case "set_discount": {
            const discountVal = Number(value);
            if (isNaN(discountVal) || discountVal < 0 || discountVal > 100) throw new Error("Invalid discount value");
            const updated = await tx.update(products).set({ discountPercent: discountVal }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          case "change_category": {
            const categoryVal = String(value);
            if (!categoryVal) throw new Error("Invalid category value");
            const updated = await tx.update(products).set({ category: categoryVal }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          case "change_type": {
            const isForSale = String(value) === "shop";
            const updated = await tx.update(products).set({ isForSale }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          case "delete": {
            const deleted = await tx.delete(products).where(inArray(products.id, productIds)).returning();
            return deleted.length;
          }
          case "set_status": {
            const statusVal = String(value);
            if (!(PRODUCT_STATUSES as readonly string[]).includes(statusVal)) throw new Error("Invalid status value");
            const updated = await tx.update(products).set({ status: statusVal }).where(inArray(products.id, productIds)).returning();
            return updated.length;
          }
          default:
            throw new Error("Unknown action");
        }
      });
      invalidateProductsCache();
      res.json({ success: true, affected: result });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Bulk operation failed" });
    }
  });

  app.post("/api/admin/products/import", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    try {
      const rows = req.body.products as any[];
      if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ message: "No products provided" });
      let imported = 0;
      const errors: string[] = [];
      for (let i = 0; i < rows.length; i++) {
        const mapped = parseImportRow(rows[i]);
        const parsed = productSchema.safeParse(mapped);
        if (parsed.success) {
          await db.insert(products).values(parsed.data);
          imported++;
        } else {
          errors.push(`Row ${i + 1}: ${parsed.error.issues.map(e => e.message).join(", ")}`);
        }
      }
      res.json({ success: true, imported, total: rows.length, errors: errors.length > 0 ? errors : undefined });
    } catch (error) {
      res.status(500).json({ message: "Import failed" });
    }
  });

  app.get("/api/admin/products/export", requireAuth, async (req, res) => {
    const format = (req.query.format as string) || "xlsx";
    const all = await db.select().from(products).orderBy(products.sortOrder);
    const rows = all.map(productToRow);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Products");
    ws.columns = PRODUCT_EXPORT_COLUMNS.map(h => ({ header: h, key: h, width: Math.max(h.length + 2, 15) }));
    ws.addRows(rows);

    if (format === "csv") {
      const csvBuffer = await wb.csv.writeBuffer();
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=products.csv");
      return res.send(Buffer.from(csvBuffer));
    }

    const buf = await wb.xlsx.writeBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=products.xlsx");
    return res.send(Buffer.from(buf));
  });

  app.get("/api/admin/products/template", requireAuth, async (req, res) => {
    const format = (req.query.format as string) || "xlsx";
    const sampleRows = [
      {
        "Name (EN)": "Sample Product", "Name (AR)": "منتج تجريبي", "Category": "General",
        "Description (EN)": "Product description here", "Description (AR)": "وصف المنتج هنا",
        "For Sale": "no", "Price": 0, "Stock": 0, "Discount %": 0, "Button Text": "",
        "Status": "draft", "Sort Order": 0, "Image": "", "SEO Title": "",
        "SEO Description": "", "Focus Keyword": "", "Image Alt": "",
      },
      {
        "Name (EN)": "Shop Item Example", "Name (AR)": "مثال منتج متجر", "Category": "General",
        "Description (EN)": "A product for sale", "Description (AR)": "منتج للبيع",
        "For Sale": "yes", "Price": 1500, "Stock": 100, "Discount %": 10, "Button Text": "",
        "Status": "active", "Sort Order": 1, "Image": "", "SEO Title": "",
        "SEO Description": "", "Focus Keyword": "", "Image Alt": "",
      },
    ];

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Template");
    ws.columns = PRODUCT_EXPORT_COLUMNS.map(h => ({ header: h, key: h, width: Math.max(h.length + 2, 15) }));
    ws.addRows(sampleRows);

    if (format === "csv") {
      const csvBuffer = await wb.csv.writeBuffer();
      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=products_template.csv");
      return res.send(Buffer.from(csvBuffer));
    }

    const buf = await wb.xlsx.writeBuffer();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", "attachment; filename=products_template.xlsx");
    return res.send(Buffer.from(buf));
  });

  const spreadsheetUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

  app.post("/api/admin/products/parse-file", requireRole("super_admin", "editor", "shop_manager"), spreadsheetUpload.single("file"), async (req, res) => {
    try {
      const file = req.file;
      if (!file) return res.status(400).json({ message: "No file provided" });
      const ext = path.extname(file.originalname).toLowerCase();
      const wb = new ExcelJS.Workbook();
      if (ext === ".csv") {
        const { Readable } = await import("stream");
        await wb.csv.read(Readable.from(file.buffer));
      } else if (ext === ".xlsx" || ext === ".xls") {
        await wb.xlsx.load(file.buffer);
      } else {
        return res.status(400).json({ message: "Unsupported file type" });
      }
      const ws = wb.worksheets[0];
      if (!ws) return res.status(400).json({ message: "No worksheet found in file" });
      const headers: string[] = [];
      const rows: Record<string, unknown>[] = [];
      ws.eachRow((row, rowNumber) => {
        if (rowNumber === 1) {
          row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            headers[colNumber] = cell.value != null ? String(cell.value) : "";
          });
        } else {
          const obj: Record<string, unknown> = {};
          row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            const key = headers[colNumber];
            if (key) obj[key] = cell.value ?? "";
          });
          if (Object.keys(obj).length > 0) rows.push(obj);
        }
      });
      res.json({ rows });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Failed to parse file" });
    }
  });

  app.get("/api/admin/news", requireAuth, async (_req, res) => {
    const all = await db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt));
    res.json(all.map(publicNewsArticle));
  });

  // ── News image upload ────────────────────────────────────────────────
  app.post("/api/admin/news/upload-image", requireRole("super_admin", "editor"), (req, res) => {
    newsImageUpload.single("image")(req, res, async (err) => {
      if (err) return res.status(400).json({ message: err.message });
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      try {
        const bytes = await sharp(req.file.buffer, { limitInputPixels: 40_000_000 })
          .rotate()
          .resize({ width: 1600, height: 1200, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 75, effort: 4 })
          .toBuffer();
        if (bytes.length > 1_500_000) {
          return res.status(400).json({ message: "Image is too large after compression" });
        }
        // This data URL is submitted with the article and stored in the DB.
        return res.json({ path: `data:image/webp;base64,${bytes.toString("base64")}` });
      } catch (error) {
        console.error("News image processing failed:", error);
        return res.status(400).json({ message: "Could not process image" });
      }
    });
  });

  app.post("/api/admin/news", requireRole("super_admin", "editor"), async (req, res) => {
    try {
      const parsed = newsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
      if (parsed.data.image?.startsWith("data:") && (!isStoredNewsImage(parsed.data.image) || parsed.data.image.length > 2_100_000)) {
        return res.status(400).json({ message: "Invalid or oversized image" });
      }
      const data = {
        ...parsed.data,
        publishedAt: parsed.data.publishedAt ? new Date(`${parsed.data.publishedAt}T00:00:00`) : new Date(),
      };
      if (!data.slugEn && data.titleEn) data.slugEn = makeSlugEn(data.titleEn);
      if (!data.slugAr && data.titleAr) data.slugAr = makeSlugAr(data.titleAr);
      const [n] = await db.insert(newsArticles).values(data).returning();
      res.json(publicNewsArticle(n));
    } catch (error: any) {
      console.error("Failed to create news article:", error);
      res.status(500).json({ message: error.message || "Failed to create article" });
    }
  });

  app.put("/api/admin/news/:id", requireRole("super_admin", "editor"), async (req, res) => {
    try {
      const id = String(req.params.id);
      const parsed = newsSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
      if (parsed.data.image?.startsWith("data:") && (!isStoredNewsImage(parsed.data.image) || parsed.data.image.length > 2_100_000)) {
        return res.status(400).json({ message: "Invalid or oversized image" });
      }
      // The admin API exposes a short URL, not the stored bytes. Preserve the
      // image when editing an article without selecting a replacement.
      const [existing] = await db.select({ image: newsArticles.image })
        .from(newsArticles).where(eq(newsArticles.id, id));
      if (!existing) return res.status(404).json({ message: "Article not found" });
      const image = parsed.data.image === `/uploads/news/stored/${id}`
        ? existing.image
        : parsed.data.image;
      const data = {
        ...parsed.data,
        image,
        publishedAt: parsed.data.publishedAt ? new Date(`${parsed.data.publishedAt}T00:00:00`) : new Date(),
      };
      if (!data.slugEn && data.titleEn) data.slugEn = makeSlugEn(data.titleEn);
      if (!data.slugAr && data.titleAr) data.slugAr = makeSlugAr(data.titleAr);
      const [n] = await db.update(newsArticles).set(data).where(eq(newsArticles.id, id)).returning();
      if (!n) return res.status(404).json({ message: "Article not found" });
      res.json(publicNewsArticle(n));
    } catch (error: any) {
      console.error("Failed to update news article:", error);
      res.status(500).json({ message: error.message || "Failed to update article" });
    }
  });

  app.delete("/api/admin/news/:id", requireRole("super_admin", "editor"), async (req, res) => {
    await db.delete(newsArticles).where(eq(newsArticles.id, req.params.id));
    res.json({ success: true });
  });

  app.post("/api/admin/news/:id/translate", requireRole("super_admin", "editor"), async (req, res) => {
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const aiClient = new GoogleGenAI({
        apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
        httpOptions: { apiVersion: "", baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL },
      });
      const { titleEn, summaryEn, contentEn } = req.body as { titleEn: string; summaryEn?: string; contentEn?: string };
      if (!titleEn) return res.status(400).json({ message: "titleEn required" });

      const SYSTEM_INSTRUCTION = `You are a professional medical and pharmaceutical translator for Amman Pharmaceutical Industries (عمان فارما).

FIXED GLOSSARY — you MUST follow these rules exactly, without exception:
- "Amman Pharma" → "عمان فارما"
- "Amman Pharmaceutical Industries" → "عمان فارما"
- "API" (when referring to the company) → "عمان فارما"
- Never translate "API" as "واجهة برمجة تطبيقات" or any other meaning — in this context it always means Amman Pharmaceutical Industries.

Translation guidelines:
- Use formal Modern Standard Arabic (اللغة العربية الفصحى).
- Tone must be corporate, pharmaceutical, and professional.
- Keep specific drug names, scientific/chemical terms, and foreign proper nouns in their original form.
- Do not add commentary, notes, or explanations — return ONLY the translated text.`;

      function fixBrandNames(text: string): string {
        return text
          .replace(/\bAmman Pharma\b/gi, "عمان فارما")
          .replace(/\bAmman Pharmaceutical Industries\b/gi, "عمان فارما")
          .replace(/\bAPI\b(?!\s*[a-z])/g, "عمان فارما")
          .replace(/واجهة برمجة التطبيقات/g, "عمان فارما")
          .replace(/واجهة برمجة تطبيقات/g, "عمان فارما");
      }

      async function tr(text: string, ctx: string): Promise<string> {
        const r = await aiClient.models.generateContent({
          model: "gemini-2.5-flash",
          config: { systemInstruction: SYSTEM_INSTRUCTION },
          contents: `Translate the following pharmaceutical news ${ctx} from English to formal Arabic. Return ONLY the Arabic translation, with no extra commentary:\n\n${text.slice(0, 3000)}`,
        });
        const raw = r.text?.trim() || text;
        return fixBrandNames(raw);
      }

      const [titleAr, summaryAr, contentAr] = await Promise.all([
        tr(titleEn, "title"),
        summaryEn ? tr(summaryEn, "summary") : Promise.resolve(""),
        contentEn ? tr(contentEn, "article body") : Promise.resolve(""),
      ]);

      const slugArGenerated = makeSlugAr(titleAr);
      const [updated] = await db.update(newsArticles).set({
        titleAr, summaryAr: summaryAr || null, contentAr: contentAr || null,
        slugAr: slugArGenerated || null, isArManuallyEdited: false,
      }).where(eq(newsArticles.id, req.params.id)).returning();

      res.json({ success: true, titleAr, summaryAr, contentAr, slugAr: slugArGenerated, article: updated });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Translation failed";
      res.status(500).json({ message });
    }
  });

  app.get("/api/admin/contact-messages", requireAuth, async (_req, res) => {
    const all = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt));
    res.json(all);
  });

  app.get("/api/admin/safety-reports", requireAuth, async (_req, res) => {
    const all = await db.select().from(safetyReports).orderBy(desc(safetyReports.createdAt));
    res.json(all);
  });

  app.get("/api/admin/job-applications", requireAuth, async (_req, res) => {
    const all = await db.select().from(jobApplications).orderBy(desc(jobApplications.createdAt));
    res.json(all);
  });

  app.get("/api/admin/users", requireRole("super_admin"), async (_req, res) => {
    const all = await db.select({
      id: users.id,
      username: users.username,
      role: users.role,
    }).from(users);
    res.json(all);
  });

  app.post("/api/admin/users", requireRole("super_admin"), async (req, res) => {
    const parsed = userSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const existing = await storage.getUserByUsername(parsed.data.username);
    if (existing) return res.status(409).json({ message: "Username already exists" });
    const hashedPw = await hashPassword(parsed.data.password);
    const [u] = await db.insert(users).values({
      username: parsed.data.username,
      password: hashedPw,
      role: parsed.data.role,
    }).returning();
    res.json({ id: u.id, username: u.username, role: u.role });
  });

  app.delete("/api/admin/users/:id", requireRole("super_admin"), async (req, res) => {
    if (req.params.id === req.user!.id) {
      return res.status(400).json({ message: "Cannot delete your own account" });
    }
    await db.delete(users).where(eq(users.id, req.params.id));
    res.json({ success: true });
  });

  // ── Orders ──
  app.get("/api/admin/orders", requireAuth, async (req, res) => {
    const trash = req.query.trash === "true" || req.query.trash === "1";
    const all = await db.select().from(orders)
      .where(trash ? isNotNull(orders.trashedAt) : isNull(orders.trashedAt))
      .orderBy(desc(orders.createdAt));
    res.json(all);
  });

  app.post("/api/admin/orders", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (data.date) data.date = new Date(data.date);
    const [o] = await db.insert(orders).values(data).returning();
    res.json(o);
  });

  app.put("/api/admin/orders/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = orderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (data.date) data.date = new Date(data.date);
    const [o] = await db.update(orders).set(data).where(eq(orders.id, req.params.id)).returning();
    if (!o) return res.status(404).json({ message: "Order not found" });
    res.json(o);
  });

  app.delete("/api/admin/orders/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const [o] = await db.update(orders).set({ trashedAt: new Date() }).where(eq(orders.id, req.params.id)).returning();
    if (!o) return res.status(404).json({ message: "Order not found" });
    res.json({ success: true });
  });

  app.post("/api/admin/orders/:id/restore", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const [o] = await db.update(orders).set({ trashedAt: null }).where(eq(orders.id, req.params.id)).returning();
    if (!o) return res.status(404).json({ message: "Order not found" });
    res.json(o);
  });

  app.delete("/api/admin/orders/:id/permanent", requireRole("super_admin"), async (req, res) => {
    const [existing] = await db.select({ trashedAt: orders.trashedAt }).from(orders).where(eq(orders.id, req.params.id));
    if (!existing) return res.status(404).json({ message: "Order not found" });
    if (!existing.trashedAt) return res.status(400).json({ message: "Order must be in trash before permanent deletion" });
    await db.delete(orders).where(eq(orders.id, req.params.id));
    res.json({ success: true });
  });

  app.get("/api/admin/orders/export", requireAuth, async (_req, res) => {
    const all = await db.select().from(orders).where(isNull(orders.trashedAt)).orderBy(desc(orders.createdAt));
    const csvEscape = (val: string) => {
      const s = val.replace(/"/g, '""');
      if (/^[=+\-@\t\r]/.test(s)) return `"'${s}"`;
      return `"${s}"`;
    };
    const header = "Order ID,Customer,Email,Date,Total,Status\n";
    const rows = all.map(o =>
      `${csvEscape(o.id)},${csvEscape(o.customerName)},${csvEscape(o.customerEmail || "")},${csvEscape(o.date ? new Date(o.date).toLocaleDateString() : "")},${csvEscape(String(o.total))},${csvEscape(o.status)}`
    ).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=orders.csv");
    res.send(header + rows);
  });

  // ── Customers ──
  app.get("/api/admin/customers", requireAuth, async (_req, res) => {
    const all = await db.select().from(customers).orderBy(desc(customers.createdAt));
    res.json(all);
  });

  app.post("/api/admin/customers", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = customerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const [c] = await db.insert(customers).values(parsed.data).returning();
    res.json(c);
  });

  app.put("/api/admin/customers/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = customerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const [c] = await db.update(customers).set(parsed.data).where(eq(customers.id, req.params.id)).returning();
    if (!c) return res.status(404).json({ message: "Customer not found" });
    res.json(c);
  });

  app.delete("/api/admin/customers/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    await db.delete(customers).where(eq(customers.id, req.params.id));
    res.json({ success: true });
  });

  // ── Coupons ──
  app.get("/api/admin/coupons", requireAuth, async (_req, res) => {
    const all = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    res.json(all);
  });

  app.post("/api/admin/coupons", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (data.expiresAt) data.expiresAt = new Date(data.expiresAt);
    const [c] = await db.insert(coupons).values(data).returning();
    res.json(c);
  });

  app.put("/api/admin/coupons/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = couponSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (data.expiresAt) data.expiresAt = new Date(data.expiresAt);
    const [c] = await db.update(coupons).set(data).where(eq(coupons.id, req.params.id)).returning();
    if (!c) return res.status(404).json({ message: "Coupon not found" });
    res.json(c);
  });

  app.patch("/api/admin/coupons/:id/toggle", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const { active } = req.body;
    if (typeof active !== "boolean") return res.status(400).json({ message: "Invalid active value" });
    const [c] = await db.update(coupons).set({ active }).where(eq(coupons.id, req.params.id)).returning();
    if (!c) return res.status(404).json({ message: "Coupon not found" });
    res.json(c);
  });

  app.delete("/api/admin/coupons/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    await db.delete(coupons).where(eq(coupons.id, req.params.id));
    res.json({ success: true });
  });

  // ── Categories ──
  app.get("/api/admin/categories", requireAuth, async (_req, res) => {
    const all = await db.select().from(categories).orderBy(asc(categories.sortOrder));
    res.json(all);
  });

  app.post("/api/admin/categories", requireRole("super_admin", "editor"), async (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (!data.parentId) data.parentId = null;
    const [c] = await db.insert(categories).values(data).returning();
    res.json(c);
  });

  app.put("/api/admin/categories/:id", requireRole("super_admin", "editor"), async (req, res) => {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const data: any = { ...parsed.data };
    if (!data.parentId) data.parentId = null;
    const [c] = await db.update(categories).set(data).where(eq(categories.id, req.params.id)).returning();
    if (!c) return res.status(404).json({ message: "Category not found" });
    res.json(c);
  });

  app.delete("/api/admin/categories/:id", requireRole("super_admin", "editor"), async (req, res) => {
    await db.delete(categories).where(eq(categories.id, req.params.id));
    res.json({ success: true });
  });

  // ── Product Categories (join table) ──
  app.get("/api/admin/products/:id/categories", requireAuth, async (req, res) => {
    try {
      const rows = await db.select().from(productCategories).where(eq(productCategories.productId, req.params.id));
      res.json(rows.map(r => r.categoryId));
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch product categories" });
    }
  });

  app.put("/api/admin/products/:id/categories", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const schema = z.object({ categoryIds: z.array(z.string()) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const { categoryIds } = parsed.data;
    const productId = req.params.id;
    try {
      await db.transaction(async (tx) => {
        await tx.delete(productCategories).where(eq(productCategories.productId, productId));
        if (categoryIds.length > 0) {
          await tx.insert(productCategories).values(categoryIds.map(categoryId => ({ productId, categoryId })));
        }
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ message: "Failed to update product categories" });
    }
  });

  // ── Migrate categories from text field to join table ──
  app.post("/api/admin/products/migrate-categories", requireRole("super_admin"), async (_req, res) => {
    try {
      const allProducts = await db.select().from(products);
      const allCategories = await db.select().from(categories);
      const existingLinks = await db.select().from(productCategories);
      const existingSet = new Set(existingLinks.map(l => `${l.productId}::${l.categoryId}`));
      let migratedCount = 0;
      for (const product of allProducts) {
        if (!product.category) continue;
        const matchedCategory = allCategories.find(
          c => c.nameEn.toLowerCase() === product.category.toLowerCase()
        );
        if (!matchedCategory) continue;
        const key = `${product.id}::${matchedCategory.id}`;
        if (existingSet.has(key)) continue;
        await db.insert(productCategories).values({ productId: product.id, categoryId: matchedCategory.id });
        existingSet.add(key);
        migratedCount++;
      }
      res.json({ success: true, migrated: migratedCount });
    } catch (error) {
      res.status(500).json({ message: "Migration failed" });
    }
  });

  app.get("/api/admin/shipping", requireAuth, async (_req, res) => {
    const { DEFAULT_SHIPPING_CONFIG } = await import("@shared/shipping");
    const rows = await db.select().from(shippingSettings);
    if (rows.length > 0) {
      res.json(rows[0].config);
    } else {
      res.json(DEFAULT_SHIPPING_CONFIG);
    }
  });

  app.put("/api/admin/shipping", requireAuth, requireRole("super_admin", "shop_manager"), async (req, res) => {
    const config = req.body;
    if (!config || typeof config !== "object") {
      return res.status(400).json({ message: "Invalid config" });
    }

    const methodSchema = z.object({
      enabled: z.boolean(),
      label: z.string().min(1),
      labelAr: z.string().min(1),
      description: z.string().min(1),
      descriptionAr: z.string().min(1),
    });
    const pricingSchema = z.object({
      standard: z.number().int().min(0),
      fast: z.number().int().min(0),
      express: z.number().int().min(0),
    });
    const configSchema = z.object({
      methods: z.object({
        standard: methodSchema,
        fast: methodSchema,
        express: methodSchema,
        pickup: methodSchema,
      }),
      zonePricing: z.object({
        zone1: pricingSchema,
        zone2: pricingSchema,
      }),
      freeShipping: z.object({
        enabled: z.boolean(),
        threshold: z.number().int().min(0),
      }),
      expressBlackout: z.object({
        enabled: z.boolean(),
        startHour: z.number().int().min(0).max(23),
        endHour: z.number().int().min(0).max(23),
      }),
      pickupLocation: z.object({
        nameEn: z.string().min(1),
        nameAr: z.string().min(1),
        addressEn: z.string().min(1),
        addressAr: z.string().min(1),
      }),
      estimatedDelivery: z.object({
        standard: z.object({ zone1: z.string(), zone1Ar: z.string(), zone2: z.string(), zone2Ar: z.string() }),
        fast: z.object({ zone1: z.string(), zone1Ar: z.string(), zone2: z.string(), zone2Ar: z.string() }),
        express: z.object({ zone1: z.string(), zone1Ar: z.string(), zone2: z.string(), zone2Ar: z.string() }),
      }),
    });

    const parsed = configSchema.safeParse(config);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid shipping config", errors: parsed.error.flatten() });
    }
    const rows = await db.select().from(shippingSettings);
    if (rows.length > 0) {
      await db.update(shippingSettings).set({ config, updatedAt: new Date() }).where(eq(shippingSettings.id, rows[0].id));
    } else {
      await db.insert(shippingSettings).values({ config });
    }
    res.json({ success: true });
  });

  // Markets CRUD
  app.get("/api/admin/markets", requireAuth, async (_req, res) => {
    const all = await storage.getMarkets();
    res.json(all);
  });

  app.put("/api/admin/markets/:id", requireRole("super_admin", "editor"), async (req, res) => {
    const { id } = req.params;
    const { isActive, officeDetailsEn, officeDetailsAr, contactInfo } = req.body;
    const data: Record<string, unknown> = {};
    if (typeof isActive === "boolean") data.isActive = isActive;
    if (officeDetailsEn !== undefined) data.officeDetailsEn = officeDetailsEn;
    if (officeDetailsAr !== undefined) data.officeDetailsAr = officeDetailsAr;
    if (contactInfo !== undefined) data.contactInfo = contactInfo;
    const updated = await storage.updateMarket(id, data as any);
    res.json(updated);
  });

  app.patch("/api/admin/markets/:id/toggle", requireRole("super_admin", "editor"), async (req, res) => {
    const rows = await db.select().from(markets).where(eq(markets.id, req.params.id));
    if (!rows.length) return res.status(404).json({ message: "Not found" });
    const updated = await storage.updateMarket(req.params.id, { isActive: !rows[0].isActive });
    res.json(updated);
  });

  // Page Images
  app.get("/api/admin/page-images", requireAuth, async (_req, res) => {
    const rows = await storage.getPageImages();
    res.json(rows);
  });

  app.post("/api/admin/page-images/:pageKey/upload", requireAuth, (req, res) => {
    pageImageUpload.single("image")(req, res, async (err) => {
      if (err) return res.status(400).json({ message: err.message });
      if (!req.file) return res.status(400).json({ message: "No file provided" });
      const imagePath = `/uploads/pages/${req.file.filename}`;
      const row = await storage.upsertPageImage(req.params.pageKey, imagePath);
      res.json(row);
    });
  });

  app.post("/api/admin/page-images/:pageKey/import-url", requireAuth, async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ message: "No URL provided" });
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Failed to fetch: ${response.status}`);
      const contentType = response.headers.get("content-type") || "image/jpeg";
      const extMap: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "image/avif": ".avif" };
      let ext = ".jpg";
      for (const [mime, e] of Object.entries(extMap)) { if (contentType.includes(mime)) { ext = e; break; } }
      const urlExt = path.extname(new URL(url).pathname).toLowerCase();
      if ([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(urlExt)) ext = urlExt === ".jpeg" ? ".jpg" : urlExt;
      const pageKey = req.params.pageKey.replace(/[^a-z0-9-]/g, "");
      const filename = `${pageKey}-${Date.now()}${ext}`;
      const filePath = path.join(pageImagesDir, filename);
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(filePath, buffer);
      const imagePath = `/uploads/pages/${filename}`;
      const row = await storage.upsertPageImage(req.params.pageKey, imagePath);
      res.json(row);
    } catch (e: any) {
      res.status(500).json({ message: `URL import failed: ${e.message}` });
    }
  });

  app.delete("/api/admin/page-images/:pageKey", requireAuth, async (req, res) => {
    const row = await storage.upsertPageImage(req.params.pageKey, null);
    res.json(row);
  });

  // Image upload: direct file or import from URL
  app.post("/api/admin/upload-image", requireAuth, (req, res) => {
    productImageUpload.single("image")(req, res, async (err) => {
      if (err) return res.status(400).json({ message: err.message });

      if (req.file) {
        const publicPath = `/uploads/products/${req.file.filename}`;
        return res.json({ path: publicPath });
      }

      const { url } = req.body;
      if (!url) return res.status(400).json({ message: "No file or URL provided" });

      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to fetch image: ${response.status}`);

        const contentType = response.headers.get("content-type") || "image/jpeg";
        const extMap: Record<string, string> = {
          "image/jpeg": ".jpg",
          "image/jpg": ".jpg",
          "image/png": ".png",
          "image/webp": ".webp",
          "image/gif": ".gif",
          "image/avif": ".avif",
        };

        let ext = ".jpg";
        for (const [mime, e] of Object.entries(extMap)) {
          if (contentType.includes(mime)) { ext = e; break; }
        }
        const urlExt = path.extname(new URL(url).pathname).toLowerCase();
        if ([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"].includes(urlExt)) ext = urlExt === ".jpeg" ? ".jpg" : urlExt;

        const filename = `product-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        const filePath = path.join(productImagesDir, filename);

        const buffer = Buffer.from(await response.arrayBuffer());
        fs.writeFileSync(filePath, buffer);

        return res.json({ path: `/uploads/products/${filename}` });
      } catch (e: any) {
        return res.status(500).json({ message: `URL import failed: ${e.message}` });
      }
    });
  });

  // ── Certifications ──────────────────────────────────────────────────
  const certLogosDir = path.join(process.cwd(), "public", "uploads", "certifications");
  if (!fs.existsSync(certLogosDir)) fs.mkdirSync(certLogosDir, { recursive: true });

  const certLogoStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, certLogosDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `cert-${req.params.id || "new"}-${Date.now()}${ext}`);
    },
  });
  const certLogoUpload = multer({
    storage: certLogoStorage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/svg+xml"];
      if (allowed.includes(file.mimetype)) cb(null, true);
      else cb(new Error("Only image files are allowed"));
    },
  });

  app.get("/api/admin/certifications", requireAuth, async (_req, res) => {
    const certs = await storage.getCertifications();
    res.json(certs);
  });

  app.post("/api/admin/certifications", requireAuth, async (req, res) => {
    try {
      const { name, isActive, sortOrder } = req.body;
      if (!name?.trim()) return res.status(400).json({ message: "Name is required" });
      const cert = await storage.createCertification({
        name: name.trim(),
        isActive: isActive !== false,
        sortOrder: Number(sortOrder) || 0,
        logoPath: null,
      });
      res.json(cert);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.patch("/api/admin/certifications/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { name, isActive, sortOrder } = req.body;
      const data: any = {};
      if (name !== undefined) data.name = name.trim();
      if (isActive !== undefined) data.isActive = isActive;
      if (sortOrder !== undefined) data.sortOrder = Number(sortOrder);
      const cert = await storage.updateCertification(id, data);
      res.json(cert);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.delete("/api/admin/certifications/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCertification(id);
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  app.post("/api/admin/certifications/:id/upload-logo", requireAuth, (req, res) => {
    certLogoUpload.single("logo")(req, res, async (err) => {
      if (err) return res.status(400).json({ message: err.message });
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });
      const id = parseInt(req.params.id);
      const logoPath = `/uploads/certifications/${req.file.filename}`;
      const cert = await storage.updateCertification(id, { logoPath });
      res.json(cert);
    });
  });

  app.post("/api/admin/certifications/:id/import-logo-url", requireAuth, async (req, res) => {
    const { url } = req.body;
    if (!url?.trim()) return res.status(400).json({ message: "URL is required" });
    try {
      const id = parseInt(req.params.id);
      const response = await fetch(url.trim());
      if (!response.ok) return res.status(400).json({ message: "Failed to fetch image from URL" });
      const contentType = response.headers.get("content-type") || "";
      let ext = ".jpg";
      if (contentType.includes("png")) ext = ".png";
      else if (contentType.includes("webp")) ext = ".webp";
      else if (contentType.includes("gif")) ext = ".gif";
      else if (contentType.includes("svg")) ext = ".svg";
      else {
        const urlExt = path.extname(new URL(url).pathname).toLowerCase();
        if ([".jpg", ".jpeg", ".png", ".webp", ".gif", ".svg"].includes(urlExt))
          ext = urlExt === ".jpeg" ? ".jpg" : urlExt;
      }
      const filename = `cert-${id}-${Date.now()}${ext}`;
      const filePath = path.join(certLogosDir, filename);
      const buffer = Buffer.from(await response.arrayBuffer());
      fs.writeFileSync(filePath, buffer);
      const logoPath = `/uploads/certifications/${filename}`;
      const cert = await storage.updateCertification(id, { logoPath });
      res.json(cert);
    } catch (e: any) {
      res.status(500).json({ message: `URL import failed: ${e.message}` });
    }
  });

  app.delete("/api/admin/certifications/:id/logo", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const cert = await storage.updateCertification(id, { logoPath: null });
      res.json(cert);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });
}
