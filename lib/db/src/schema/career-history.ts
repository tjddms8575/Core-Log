import { pgTable, serial, varchar, text, boolean, timestamp, date } from "drizzle-orm/pg-core";

export const careerHistoryTable = pgTable("career_history", {
  id: serial("id").primaryKey(),
  studioName: varchar("studio_name", { length: 200 }).notNull(),
  role: varchar("role", { length: 100 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  isCurrent: boolean("is_current").notNull().default(false),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
