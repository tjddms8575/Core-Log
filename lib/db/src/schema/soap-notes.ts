import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const soapNotesTable = pgTable("soap_notes", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").notNull(),
  sessionDate: text("session_date").notNull(),
  sessionTime: text("session_time"), // 운동 시작 시간 (예: "14:30"), 선택 입력
  subjective: text("subjective"),
  objective: text("objective"),
  assessment: text("assessment"),
  plan: text("plan"),
  memo: text("memo"), // 자유 형식 메모 — 강사가 평가/회원 특이사항을 자유롭게 기록
  // 클래식 시퀀스(매트/리포머/캐딜락/체어/바렐)에서 실제로 진행한 운동 체크리스트
  exercisesDone: jsonb("exercises_done").notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSoapNoteSchema = createInsertSchema(soapNotesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSoapNote = z.infer<typeof insertSoapNoteSchema>;
export type SoapNote = typeof soapNotesTable.$inferSelect;
