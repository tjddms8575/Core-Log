import { pgTable, serial, text, doublePrecision, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const paySettingsTable = pgTable("pay_settings", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  type: text("type").notNull().default("private"), // private | group
  ratePerSession: doublePrecision("rate_per_session").notNull(),
  taxRate: doublePrecision("tax_rate").notNull().default(3.3),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertPaySettingSchema = createInsertSchema(paySettingsTable).omit({ id: true, createdAt: true });
export type InsertPaySetting = z.infer<typeof insertPaySettingSchema>;
export type PaySetting = typeof paySettingsTable.$inferSelect;
