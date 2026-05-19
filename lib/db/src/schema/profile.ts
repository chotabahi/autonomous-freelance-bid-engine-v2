import { pgTable, serial, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const developerProfile = pgTable("developer_profile", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  skills: text("skills").notNull().default(""),
  frameworks: text("frameworks").notNull().default(""),
  dataLayers: text("data_layers").notNull().default(""),
  aiExperience: text("ai_experience").notNull().default(""),
  minHourlyRate: real("min_hourly_rate").notNull().default(0),
  currency: text("currency").notNull().default("PKR"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProfileSchema = createInsertSchema(developerProfile).omit({
  id: true,
  updatedAt: true,
});
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type DeveloperProfile = typeof developerProfile.$inferSelect;
