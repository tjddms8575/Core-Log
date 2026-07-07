import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bodyAssessmentsTable = pgTable("body_assessments", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  assessmentDate: text("assessment_date").notNull(),
  beforePhotoUrl: text("before_photo_url"),
  afterPhotoUrl: text("after_photo_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBodyAssessmentSchema = createInsertSchema(bodyAssessmentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBodyAssessment = z.infer<typeof insertBodyAssessmentSchema>;
export type BodyAssessment = typeof bodyAssessmentsTable.$inferSelect;
