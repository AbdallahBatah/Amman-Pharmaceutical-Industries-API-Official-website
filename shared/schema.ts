import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, serial, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("editor"),
});

export const PRODUCT_STATUSES = ["active", "draft", "out_of_stock", "not_available", "archived"] as const;
export type ProductStatus = typeof PRODUCT_STATUSES[number];

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  descriptionEn: text("description_en"),
  descriptionAr: text("description_ar"),
  detailsEn: text("details_en"),
  detailsAr: text("details_ar"),
  category: text("category").notNull(),
  image: text("image"),
  isForSale: boolean("is_for_sale").notNull().default(false),
  price: integer("price"),
  buttonTextOverride: text("button_text_override"),
  status: text("status").notNull().default("draft"),
  stock: integer("stock").default(0),
  discountPercent: integer("discount_percent").default(0),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  focusKeyword: text("focus_keyword"),
  imageAlt: text("image_alt"),
  slug: text("slug").unique(),
  sortOrder: integer("sort_order").default(0),
});

export const productCategories = pgTable("product_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull(),
  categoryId: varchar("category_id").notNull(),
});

export const newsArticles = pgTable("news_articles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  titleEn: text("title_en").notNull(),
  titleAr: text("title_ar").notNull(),
  slugEn: text("slug_en").unique(),
  slugAr: text("slug_ar").unique(),
  summaryEn: text("summary_en"),
  summaryAr: text("summary_ar"),
  contentEn: text("content_en"),
  contentAr: text("content_ar"),
  image: text("image"),
  publishedAt: timestamp("published_at").defaultNow(),
  isArManuallyEdited: boolean("is_ar_manually_edited").default(false),
});

export const leaders = pgTable("leaders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  titleEn: text("title_en").notNull(),
  titleAr: text("title_ar").notNull(),
  bioEn: text("bio_en"),
  bioAr: text("bio_ar"),
  qualificationsEn: text("qualifications_en"),
  qualificationsAr: text("qualifications_ar"),
  image: text("image"),
  sortOrder: integer("sort_order").default(0),
});

export const contactMessages = pgTable("contact_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const jobApplications = pgTable("job_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  jobRole: text("job_role").notNull(),
  cvPath: text("cv_path").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const safetyReports = pgTable("safety_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  country: text("country").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  medicineName: text("medicine_name"),
  batchNumber: text("batch_number"),
  sideEffect: text("side_effect"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  trackingNumber: text("tracking_number"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  governorate: text("governorate"),
  city: text("city"),
  street: text("street"),
  building: text("building"),
  apartment: text("apartment"),
  paymentMethod: text("payment_method").default("cod"),
  deliveryMethod: text("delivery_method").default("delivery"),
  deliverySpeed: text("delivery_speed").default("standard"),
  shippingNotes: text("shipping_notes"),
  items: jsonb("items"),
  subtotal: integer("subtotal").default(0),
  shippingFee: integer("shipping_fee").default(0),
  tax: integer("tax").default(0),
  discount: integer("discount").default(0),
  couponCode: text("coupon_code"),
  date: timestamp("date").defaultNow(),
  total: integer("total").notNull().default(0),
  status: text("status").notNull().default("pending"),
  trashedAt: timestamp("trashed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const shippingSettings = pgTable("shipping_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  config: jsonb("config").notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  company: text("company"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const coupons = pgTable("coupons", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  discountType: text("discount_type").notNull().default("percentage"),
  discountValue: integer("discount_value").notNull().default(0),
  expiresAt: timestamp("expires_at"),
  usageCount: integer("usage_count").default(0),
  usageLimit: integer("usage_limit"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  slug: text("slug").notNull().unique(),
  parentId: varchar("parent_id"),
  thumbnail: text("thumbnail"),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  focusKeyword: text("focus_keyword"),
  sortOrder: integer("sort_order").default(0),
});

export const markets = pgTable("markets", {
  id: varchar("id").primaryKey(),
  isoCode: varchar("iso_code", { length: 3 }).notNull().unique(),
  isoNumeric: integer("iso_numeric"),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  region: text("region").notNull(),
  flag: text("flag"),
  isActive: boolean("is_active").notNull().default(true),
  officeDetailsEn: text("office_details_en"),
  officeDetailsAr: text("office_details_ar"),
  contactInfo: text("contact_info"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  sortOrder: integer("sort_order").default(0),
});

export const insertMarketSchema = createInsertSchema(markets).omit({ id: true });
export type Market = typeof markets.$inferSelect;
export type InsertMarket = z.infer<typeof insertMarketSchema>;

export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true, trashedAt: true });
export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertCouponSchema = createInsertSchema(coupons).omit({ id: true, createdAt: true, usageCount: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});
export const insertProductSchema = createInsertSchema(products).omit({ id: true });
export const insertProductCategorySchema = createInsertSchema(productCategories).omit({ id: true });
export const insertNewsSchema = createInsertSchema(newsArticles).omit({ id: true });
export const insertLeaderSchema = createInsertSchema(leaders).omit({ id: true });
export const insertContactSchema = createInsertSchema(contactMessages).omit({ id: true, createdAt: true });
export const insertJobApplicationSchema = createInsertSchema(jobApplications).omit({ id: true, createdAt: true });
export const insertSafetyReportSchema = createInsertSchema(safetyReports).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type ProductCategory = typeof productCategories.$inferSelect;
export type InsertProductCategory = z.infer<typeof insertProductCategorySchema>;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type NewsArticle = typeof newsArticles.$inferSelect;
export type InsertNews = z.infer<typeof insertNewsSchema>;
export type Leader = typeof leaders.$inferSelect;
export type InsertLeader = z.infer<typeof insertLeaderSchema>;
export type ContactMessage = typeof contactMessages.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type JobApplication = typeof jobApplications.$inferSelect;
export type InsertJobApplication = z.infer<typeof insertJobApplicationSchema>;
export type SafetyReport = typeof safetyReports.$inferSelect;
export type InsertSafetyReport = z.infer<typeof insertSafetyReportSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = z.infer<typeof insertCouponSchema>;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;

export const pageImages = pgTable("page_images", {
  pageKey: varchar("page_key").primaryKey(),
  pageLabel: text("page_label").notNull(),
  imagePath: text("image_path"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type PageImage = typeof pageImages.$inferSelect;

export const certifications = pgTable("certifications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  logoPath: text("logo_path"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const insertCertificationSchema = createInsertSchema(certifications).omit({ id: true });
export type Certification = typeof certifications.$inferSelect;
export type InsertCertification = z.infer<typeof insertCertificationSchema>;

export { conversations, messages } from "./models/chat";
export type { Conversation, Message } from "./models/chat";
