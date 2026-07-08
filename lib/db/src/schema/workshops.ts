import { pgTable, serial, varchar, text, integer, numeric, timestamp, date } from "drizzle-orm/pg-core";

export const workshopsTable = pgTable("workshops", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  heldAt: date("held_at").notNull(),
  location: varchar("location", { length: 200 }),
  durationHours: numeric("duration_hours", { precision: 4, scale: 1 }),
  capacity: integer("capacity"),
  participantCount: integer("participant_count"),
  status: varchar("status", { length: 20 }).notNull().default("completed"),
  notes: text("notes"),
  photoUrls: text("photo_urls").array().notNull().default([]),
  canvasData: text("canvas_data"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
