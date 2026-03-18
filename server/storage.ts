import {
  type User, type InsertUser,
  type Product, type InsertProduct,
  type NewsArticle, type InsertNews,
  type Leader, type InsertLeader,
  type ContactMessage, type InsertContact,
  type JobApplication, type InsertJobApplication,
  type SafetyReport, type InsertSafetyReport,
  type Market, type InsertMarket,
  type PageImage,
  type Certification, type InsertCertification,
  users, products, newsArticles, leaders, contactMessages, jobApplications, safetyReports, markets, pageImages, certifications,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getProducts(): Promise<Product[]>;
  getProductsByCategory(category: string): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  getNews(): Promise<NewsArticle[]>;
  createNews(article: InsertNews): Promise<NewsArticle>;
  getLeaders(): Promise<Leader[]>;
  createLeader(leader: InsertLeader): Promise<Leader>;
  createContactMessage(msg: InsertContact): Promise<ContactMessage>;
  createJobApplication(app: InsertJobApplication): Promise<JobApplication>;
  createSafetyReport(report: InsertSafetyReport): Promise<SafetyReport>;
  getMarkets(): Promise<Market[]>;
  getActiveMarkets(): Promise<Market[]>;
  updateMarket(id: string, data: Partial<InsertMarket>): Promise<Market>;
  getPageImages(): Promise<PageImage[]>;
  upsertPageImage(pageKey: string, imagePath: string | null): Promise<PageImage>;
  getCertifications(): Promise<Certification[]>;
  getActiveCertifications(): Promise<Certification[]>;
  createCertification(data: InsertCertification): Promise<Certification>;
  updateCertification(id: number, data: Partial<InsertCertification>): Promise<Certification>;
  deleteCertification(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getProducts(): Promise<Product[]> {
    return db.select().from(products).orderBy(products.sortOrder);
  }

  async getProductsByCategory(category: string): Promise<Product[]> {
    return db.select().from(products).where(eq(products.category, category)).orderBy(products.sortOrder);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [p] = await db.insert(products).values(product).returning();
    return p;
  }

  async getNews(): Promise<NewsArticle[]> {
    return db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt));
  }

  async createNews(article: InsertNews): Promise<NewsArticle> {
    const [a] = await db.insert(newsArticles).values(article).returning();
    return a;
  }

  async getLeaders(): Promise<Leader[]> {
    return db.select().from(leaders).orderBy(leaders.sortOrder);
  }

  async createLeader(leader: InsertLeader): Promise<Leader> {
    const [l] = await db.insert(leaders).values(leader).returning();
    return l;
  }

  async createContactMessage(msg: InsertContact): Promise<ContactMessage> {
    const [m] = await db.insert(contactMessages).values(msg).returning();
    return m;
  }

  async createJobApplication(app: InsertJobApplication): Promise<JobApplication> {
    const [a] = await db.insert(jobApplications).values(app).returning();
    return a;
  }

  async createSafetyReport(report: InsertSafetyReport): Promise<SafetyReport> {
    const [r] = await db.insert(safetyReports).values(report).returning();
    return r;
  }

  async getMarkets(): Promise<Market[]> {
    return db.select().from(markets).orderBy(markets.sortOrder, markets.nameEn);
  }

  async getActiveMarkets(): Promise<Market[]> {
    return db.select().from(markets).where(eq(markets.isActive, true)).orderBy(markets.sortOrder, markets.nameEn);
  }

  async updateMarket(id: string, data: Partial<InsertMarket>): Promise<Market> {
    const [m] = await db.update(markets).set(data).where(eq(markets.id, id)).returning();
    return m;
  }

  async getPageImages(): Promise<PageImage[]> {
    return db.select().from(pageImages).orderBy(pageImages.pageKey);
  }

  async upsertPageImage(pageKey: string, imagePath: string | null): Promise<PageImage> {
    const [row] = await db
      .insert(pageImages)
      .values({ pageKey, pageLabel: pageKey, imagePath, updatedAt: new Date() })
      .onConflictDoUpdate({ target: pageImages.pageKey, set: { imagePath, updatedAt: new Date() } })
      .returning();
    return row;
  }

  async getCertifications(): Promise<Certification[]> {
    return db.select().from(certifications).orderBy(certifications.sortOrder, certifications.id);
  }

  async getActiveCertifications(): Promise<Certification[]> {
    return db.select().from(certifications).where(eq(certifications.isActive, true)).orderBy(certifications.sortOrder, certifications.id);
  }

  async createCertification(data: InsertCertification): Promise<Certification> {
    const [c] = await db.insert(certifications).values(data).returning();
    return c;
  }

  async updateCertification(id: number, data: Partial<InsertCertification>): Promise<Certification> {
    const [c] = await db.update(certifications).set(data).where(eq(certifications.id, id)).returning();
    return c;
  }

  async deleteCertification(id: number): Promise<void> {
    await db.delete(certifications).where(eq(certifications.id, id));
  }
}

export const storage = new DatabaseStorage();
