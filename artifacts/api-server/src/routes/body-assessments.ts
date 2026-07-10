import { Router } from "express";
import { db } from "@workspace/db";
import { bodyAssessmentsTable, membersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

interface StaticAssessmentItem {
  view: "front" | "side" | "back";
  key: string;
  level: "정상" | "경도" | "중등도" | "심함";
  memo?: string | null;
}

const VIEWS = new Set(["front", "side", "back"]);
const LEVELS = new Set(["정상", "경도", "중등도", "심함"]);

function sanitizeStaticAssessment(input: unknown): StaticAssessmentItem[] {
  if (!Array.isArray(input)) return [];
  return input.filter((item): item is StaticAssessmentItem => {
    if (!item || typeof item !== "object") return false;
    const it = item as any;
    return (
      typeof it.key === "string" &&
      VIEWS.has(it.view) &&
      LEVELS.has(it.level) &&
      (it.memo === undefined || it.memo === null || typeof it.memo === "string")
    );
  });
}

function sanitizeConditions(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  return Array.from(new Set(input.filter((c): c is string => typeof c === "string" && c.trim().length > 0)));
}

/**
 * 평가에서 체크한 금기 질환을 회원 프로필의 conditions에 병합(중복 제거)해 시퀀스 금기 필터와 연동합니다.
 * 서버가 유일한 동기화 지점이며, SQL의 배열 합집합 연산으로 원자적으로 병합해 동시 요청에서의 lost update를 방지합니다.
 */
async function syncConditionsToMember(memberId: number, conditions: string[]) {
  if (conditions.length === 0) return;
  const conditionsArray = sql`array[${sql.join(conditions.map((c) => sql`${c}`), sql`, `)}]::text[]`;
  await db.execute(sql`
    update ${membersTable}
    set conditions = (
      select array_agg(distinct c) from unnest(${membersTable.conditions} || ${conditionsArray}) as c
    ),
    updated_at = now()
    where ${membersTable.id} = ${memberId}
  `);
}

function formatRow(row: typeof bodyAssessmentsTable.$inferSelect, memberName: string | null) {
  return {
    id: row.id,
    memberId: row.memberId,
    memberName,
    assessmentDate: row.assessmentDate,
    frontPhotoUrl: row.frontPhotoUrl,
    sidePhotoUrl: row.sidePhotoUrl,
    backPhotoUrl: row.backPhotoUrl,
    staticAssessment: row.staticAssessment,
    conditions: row.conditions,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// List body assessments
router.get("/body-assessments", async (req, res) => {
  const { memberId } = req.query;
  let rows;
  if (memberId) {
    rows = await db
      .select()
      .from(bodyAssessmentsTable)
      .where(eq(bodyAssessmentsTable.memberId, parseInt(memberId as string)))
      .orderBy(bodyAssessmentsTable.assessmentDate);
  } else {
    rows = await db.select().from(bodyAssessmentsTable).orderBy(bodyAssessmentsTable.assessmentDate);
  }

  const memberIds = [...new Set(rows.map((r) => r.memberId))];
  const membersMap: Record<number, string> = {};
  if (memberIds.length) {
    const members = await db.select().from(membersTable);
    for (const m of members) membersMap[m.id] = m.name;
  }

  res.json(rows.map((a) => formatRow(a, membersMap[a.memberId] ?? null)));
});

// Create body assessment
router.post("/body-assessments", async (req, res) => {
  const { memberId, assessmentDate, frontPhotoUrl, sidePhotoUrl, backPhotoUrl, staticAssessment, conditions, notes } = req.body;
  if (!memberId || !assessmentDate) {
    res.status(400).json({ error: "memberId and assessmentDate are required" });
    return;
  }
  const sanitizedConditions = sanitizeConditions(conditions);
  const [row] = await db
    .insert(bodyAssessmentsTable)
    .values({
      memberId,
      assessmentDate,
      frontPhotoUrl: frontPhotoUrl ?? null,
      sidePhotoUrl: sidePhotoUrl ?? null,
      backPhotoUrl: backPhotoUrl ?? null,
      staticAssessment: sanitizeStaticAssessment(staticAssessment),
      conditions: sanitizedConditions,
      notes: notes ?? null,
    })
    .returning();

  await syncConditionsToMember(row.memberId, sanitizedConditions);

  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
  res.status(201).json(formatRow(row, member?.name ?? null));
});

// Get body assessment
router.get("/body-assessments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select().from(bodyAssessmentsTable).where(eq(bodyAssessmentsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "Body assessment not found" });
    return;
  }
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
  res.json(formatRow(row, member?.name ?? null));
});

// Update body assessment
router.patch("/body-assessments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { assessmentDate, frontPhotoUrl, sidePhotoUrl, backPhotoUrl, staticAssessment, conditions, notes } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (assessmentDate !== undefined) updates.assessmentDate = assessmentDate;
  if (frontPhotoUrl !== undefined) updates.frontPhotoUrl = frontPhotoUrl;
  if (sidePhotoUrl !== undefined) updates.sidePhotoUrl = sidePhotoUrl;
  if (backPhotoUrl !== undefined) updates.backPhotoUrl = backPhotoUrl;
  if (staticAssessment !== undefined) updates.staticAssessment = sanitizeStaticAssessment(staticAssessment);
  if (notes !== undefined) updates.notes = notes;

  let sanitizedConditions: string[] | undefined;
  if (conditions !== undefined) {
    sanitizedConditions = sanitizeConditions(conditions);
    updates.conditions = sanitizedConditions;
  }

  const [row] = await db.update(bodyAssessmentsTable).set(updates).where(eq(bodyAssessmentsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Body assessment not found" });
    return;
  }
  if (sanitizedConditions) await syncConditionsToMember(row.memberId, sanitizedConditions);

  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
  res.json(formatRow(row, member?.name ?? null));
});

// Delete body assessment
router.delete("/body-assessments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(bodyAssessmentsTable).where(eq(bodyAssessmentsTable.id, id));
  res.status(204).send();
});

export default router;
