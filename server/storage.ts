// Storage implementation for ads system
// Reference: javascript_auth_all_persistance integration and javascript_database integration

import { users, ads, categories, type User, type InsertUser, type Ad, type InsertAd, type Category, type InsertCategory, type AdWithDetails } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User management (for authentication)
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  updateUserTrustedStatus(id: number, isTrusted: boolean): Promise<void>;

  // Category management
  getCategories(): Promise<Category[]>;
  createCategory(insertCategory: InsertCategory): Promise<Category>;
  getCategoryById(id: number): Promise<Category | undefined>;

  // Ad management
  createAd(insertAd: InsertAd): Promise<Ad>;
  getAdById(id: number): Promise<AdWithDetails | undefined>;
  getAdsByUser(userId: number): Promise<Ad[]>;
  getAdsByStatus(status: string): Promise<AdWithDetails[]>;
  getPublicAds(categoryId?: number): Promise<AdWithDetails[]>;
  updateAdStatus(id: number, status: string, rejectionReason?: string): Promise<void>;
  updateAd(id: number, updateData: Partial<InsertAd>): Promise<Ad | undefined>;
  deleteAd(id: number): Promise<void>;
  expireOldAds(): Promise<void>;

  // Session store for authentication
  sessionStore: session.SessionStore;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  // User management methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUserTrustedStatus(id: number, isTrusted: boolean): Promise<void> {
    await db
      .update(users)
      .set({ isTrusted, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  // Category management methods
  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async createCategory(insertCategory: InsertCategory): Promise<Category> {
    const [category] = await db
      .insert(categories)
      .values(insertCategory)
      .returning();
    return category;
  }

  async getCategoryById(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  // Ad management methods
  async createAd(insertAd: InsertAd): Promise<Ad> {
    // Set expiry date to 30 days from now if not provided
    const expiresAt = insertAd.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const [ad] = await db
      .insert(ads)
      .values({ ...insertAd, expiresAt })
      .returning();
    return ad;
  }

  async getAdById(id: number): Promise<AdWithDetails | undefined> {
    const [result] = await db
      .select({
        id: ads.id,
        title: ads.title,
        description: ads.description,
        price: ads.price,
        contactInfo: ads.contactInfo,
        mediaUrls: ads.mediaUrls,
        categoryId: ads.categoryId,
        userId: ads.userId,
        status: ads.status,
        rejectionReason: ads.rejectionReason,
        createdAt: ads.createdAt,
        updatedAt: ads.updatedAt,
        expiresAt: ads.expiresAt,
        isActive: ads.isActive,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
        },
        category: {
          id: categories.id,
          name: categories.name,
        },
      })
      .from(ads)
      .innerJoin(users, eq(ads.userId, users.id))
      .innerJoin(categories, eq(ads.categoryId, categories.id))
      .where(eq(ads.id, id));

    return result || undefined;
  }

  async getAdsByUser(userId: number): Promise<Ad[]> {
    return await db
      .select()
      .from(ads)
      .where(eq(ads.userId, userId))
      .orderBy(desc(ads.createdAt));
  }

  async getAdsByStatus(status: string): Promise<AdWithDetails[]> {
    return await db
      .select({
        id: ads.id,
        title: ads.title,
        description: ads.description,
        price: ads.price,
        contactInfo: ads.contactInfo,
        mediaUrls: ads.mediaUrls,
        categoryId: ads.categoryId,
        userId: ads.userId,
        status: ads.status,
        rejectionReason: ads.rejectionReason,
        createdAt: ads.createdAt,
        updatedAt: ads.updatedAt,
        expiresAt: ads.expiresAt,
        isActive: ads.isActive,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
        },
        category: {
          id: categories.id,
          name: categories.name,
        },
      })
      .from(ads)
      .innerJoin(users, eq(ads.userId, users.id))
      .innerJoin(categories, eq(ads.categoryId, categories.id))
      .where(eq(ads.status, status))
      .orderBy(desc(ads.createdAt));
  }

  async getPublicAds(categoryId?: number): Promise<AdWithDetails[]> {
    const conditions = [
      eq(ads.status, "approved"),
      eq(ads.isActive, true),
      sql`${ads.expiresAt} > NOW()`, // Not expired
    ];

    if (categoryId) {
      conditions.push(eq(ads.categoryId, categoryId));
    }

    return await db
      .select({
        id: ads.id,
        title: ads.title,
        description: ads.description,
        price: ads.price,
        contactInfo: ads.contactInfo,
        mediaUrls: ads.mediaUrls,
        categoryId: ads.categoryId,
        userId: ads.userId,
        status: ads.status,
        rejectionReason: ads.rejectionReason,
        createdAt: ads.createdAt,
        updatedAt: ads.updatedAt,
        expiresAt: ads.expiresAt,
        isActive: ads.isActive,
        user: {
          id: users.id,
          username: users.username,
          email: users.email,
        },
        category: {
          id: categories.id,
          name: categories.name,
        },
      })
      .from(ads)
      .innerJoin(users, eq(ads.userId, users.id))
      .innerJoin(categories, eq(ads.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(ads.createdAt));
  }

  async updateAdStatus(id: number, status: string, rejectionReason?: string): Promise<void> {
    await db
      .update(ads)
      .set({ 
        status, 
        rejectionReason,
        updatedAt: new Date() 
      })
      .where(eq(ads.id, id));
  }

  async updateAd(id: number, updateData: Partial<InsertAd>): Promise<Ad | undefined> {
    const [ad] = await db
      .update(ads)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(ads.id, id))
      .returning();
    return ad || undefined;
  }

  async deleteAd(id: number): Promise<void> {
    await db.delete(ads).where(eq(ads.id, id));
  }

  async expireOldAds(): Promise<void> {
    await db
      .update(ads)
      .set({ 
        status: "expired", 
        isActive: false,
        updatedAt: new Date() 
      })
      .where(
        and(
          sql`${ads.expiresAt} < NOW()`,
          eq(ads.status, "approved"),
          eq(ads.isActive, true)
        )
      );
  }
}

export const storage = new DatabaseStorage();