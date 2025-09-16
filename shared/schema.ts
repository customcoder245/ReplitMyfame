// Database schema for MyFame Ads System
// Reference: javascript_auth_all_persistance integration and javascript_database integration

import { pgTable, serial, text, varchar, timestamp, decimal, boolean, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Users table for advertiser registration
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 50 }).unique().notNull(),
  email: varchar("email", { length: 100 }).unique().notNull(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  isTrusted: boolean("is_trusted").default(false).notNull(), // For automatic approval
  isAdmin: boolean("is_admin").default(false).notNull(), // For admin access
});

// Categories table for organizing ads
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).unique().notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Ads table for storing all advertisements
export const ads = pgTable("ads", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  contactInfo: text("contact_info").notNull(),
  mediaUrls: text("media_urls"), // JSON array of uploaded media URLs
  categoryId: integer("category_id").notNull(),
  userId: integer("user_id").notNull(), // Advertiser who posted the ad
  status: varchar("status", { length: 20 }).default("pending").notNull(), // pending, approved, rejected, expired
  rejectionReason: text("rejection_reason"), // If rejected by admin
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(), // 30 days from creation by default
  isActive: boolean("is_active").default(true).notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ads: many(ads),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  ads: many(ads),
}));

export const adsRelations = relations(ads, ({ one }) => ({
  user: one(users, {
    fields: [ads.userId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [ads.categoryId],
    references: [categories.id],
  }),
}));

// Types for TypeScript
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export type Ad = typeof ads.$inferSelect;
export type InsertAd = typeof ads.$inferInsert;

// Utility types for API responses
export type AdWithDetails = Ad & {
  user: Pick<User, 'id' | 'username' | 'email'>;
  category: Pick<Category, 'id' | 'name'>;
};

export type UserWithAds = User & {
  ads: Ad[];
};