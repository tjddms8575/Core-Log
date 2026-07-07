import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const soapNotesTable = pgTable("soap_notes", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  sessionDate: text("session_date").notNull(),
  subjective: text("subjective"),
  objective: text("objective"),
  assessment: text("assessment"),
  plan: text("plan"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSoapNoteSchema = createInsertSchema(soapNotesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSoapNote = z.infer<typeof insertSoapNoteSchema>;
export type SoapNote = typeof soapNotesTable.$inferSelect;
