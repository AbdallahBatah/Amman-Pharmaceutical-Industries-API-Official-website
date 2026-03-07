import type { Express } from "express";
import { requireAuth, requireRole, hashPassword } from "./auth";
import { storage } from "./storage";
import { db } from "./db";
import {
  products, newsArticles, contactMessages, safetyReports,
  jobApplications, users, orders, customers, coupons, categories,
} from "@shared/schema";
import { eq, desc, sql, isNull, isNotNull, asc } from "drizzle-orm";
import { z } from "zod";

const productSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  descriptionEn: z.string().optional().or(z.literal("")),
  descriptionAr: z.string().optional().or(z.literal("")),
  category: z.string().min(1),
  image: z.string().optional().or(z.literal("")).nullable(),
  price: z.number().int().min(0).optional().default(0),
  forSale: z.boolean().optional().default(false),
  sortOrder: z.number().optional().default(0),
}).superRefine((data, ctx) => {
  if (data.forSale && (!data.price || data.price <= 0)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Price must be greater than 0 when product is for sale", path: ["price"] });
  }
});

const newsSchema = z.object({
  titleEn: z.string().min(1),
  titleAr: z.string().min(1),
  summaryEn: z.string().optional().or(z.literal("")),
  summaryAr: z.string().optional().or(z.literal("")),
  contentEn: z.string().optional().or(z.literal("")).nullable(),
  contentAr: z.string().optional().or(z.literal("")).nullable(),
  image: z.string().optional().or(z.literal("")).nullable(),
});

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
    const [p] = await db.insert(products).values(parsed.data).returning();
    res.json(p);
  });

  app.put("/api/admin/products/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const [p] = await db.update(products).set(parsed.data).where(eq(products.id, req.params.id)).returning();
    if (!p) return res.status(404).json({ message: "Product not found" });
    res.json(p);
  });

  app.delete("/api/admin/products/:id", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    await db.delete(products).where(eq(products.id, req.params.id));
    res.json({ success: true });
  });

  app.post("/api/admin/products/import", requireRole("super_admin", "editor", "shop_manager"), async (req, res) => {
    try {
      const rows = req.body.products as any[];
      if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ message: "No products provided" });
      let imported = 0;
      for (const row of rows) {
        const parsed = productSchema.safeParse({
          nameEn: row.nameEn || row["Name (EN)"] || "",
          nameAr: row.nameAr || row["Name (AR)"] || "",
          category: row.category || row["Category"] || "Uncategorized",
          descriptionEn: row.descriptionEn || row["Description (EN)"] || "",
          descriptionAr: row.descriptionAr || row["Description (AR)"] || "",
          image: row.image || row["Image"] || null,
          price: Number(row.price || row["Price"] || 0),
          forSale: row.forSale === true || row.forSale === "true" || row["For Sale"] === true || row["For Sale"] === "true" || false,
          sortOrder: Number(row.sortOrder || row["Sort Order"] || 0),
        });
        if (parsed.success) {
          await db.insert(products).values(parsed.data);
          imported++;
        }
      }
      res.json({ success: true, imported, total: rows.length });
    } catch (error) {
      res.status(500).json({ message: "Import failed" });
    }
  });

  app.get("/api/admin/products/export", requireAuth, async (_req, res) => {
    const all = await db.select().from(products).orderBy(products.sortOrder);
    res.json(all);
  });

  app.get("/api/admin/news", requireAuth, async (_req, res) => {
    const all = await db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt));
    res.json(all);
  });

  app.post("/api/admin/news", requireRole("super_admin", "editor"), async (req, res) => {
    const parsed = newsSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const [n] = await db.insert(newsArticles).values(parsed.data).returning();
    res.json(n);
  });

  app.put("/api/admin/news/:id", requireRole("super_admin", "editor"), async (req, res) => {
    const parsed = newsSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid data", errors: parsed.error.flatten() });
    const [n] = await db.update(newsArticles).set(parsed.data).where(eq(newsArticles.id, req.params.id)).returning();
    if (!n) return res.status(404).json({ message: "Article not found" });
    res.json(n);
  });

  app.delete("/api/admin/news/:id", requireRole("super_admin", "editor"), async (req, res) => {
    await db.delete(newsArticles).where(eq(newsArticles.id, req.params.id));
    res.json({ success: true });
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
}
