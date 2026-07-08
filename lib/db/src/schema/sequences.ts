import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sequencesTable = pgTable("sequences", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  equipment: text("equipment").array().notNull().default([]),
  smallEquipment: text("small_equipment").array().notNull().default([]),
  targetMuscles: text("target_muscles").array().notNull().default([]),
  durationMinutes: integer("duration_minutes"),
  category: text("category").notNull().default("classic"), // classic | modern | rehab
  sessionType: text("session_type").notNull().default("individual"), // individual | group
  tags: text("tags").array().notNull().default([]),
  contraindications: text("contraindications").array().notNull().default([]),
  exercises: jsonb("exercises").notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSequenceSchema = createInsertSchema(sequencesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSequence = z.infer<typeof insertSequenceSchema>;
export type Sequence = typeof sequencesTable.$inferSelect;
