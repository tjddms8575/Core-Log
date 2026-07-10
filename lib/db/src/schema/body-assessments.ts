import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bodyAssessmentsTable = pgTable("body_assessments", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  assessmentDate: text("assessment_date").notNull(),
  // 정면/측면/후면 3컷 — 같은 각도로 평가일마다 촬영해 시점 간 변화를 비교
  frontPhotoUrl: text("front_photo_url"),
  sidePhotoUrl: text("side_photo_url"),
  backPhotoUrl: text("back_photo_url"),
  // 정적평가 항목별 결과: { view: 'front'|'side'|'back', key: string, level: '정상'|'경도'|'중등도'|'심함', memo?: string }[]
  staticAssessment: jsonb("static_assessment").notNull().default([]),
  // 평가에서 체크한 금기 질환 태그 — 회원 프로필의 conditions와 동기화됨
  conditions: text("conditions").array().notNull().default([]),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertBodyAssessmentSchema = createInsertSchema(bodyAssessmentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBodyAssessment = z.infer<typeof insertBodyAssessmentSchema>;
export type BodyAssessment = typeof bodyAssessmentsTable.$inferSelect;
