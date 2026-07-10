import { Router } from "express";
import { db } from "@workspace/db";
import { soapNotesTable, membersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function sanitizeExercisesDone(input: unknown): { equipment: string; name: string }[] {
  if (!Array.isArray(input)) return [];
  return input.filter(
    (ex): ex is { equipment: string; name: string } =>
      !!ex && typeof ex === "object" && typeof (ex as any).equipment === "string" && typeof (ex as any).name === "string"
  );
}

async function formatNote(n: typeof soapNotesTable.$inferSelect) {
  let memberName: string | null = null;
  if (n.memberId) {
    const [m] = await db.select().from(membersTable).where(eq(membersTable.id, n.memberId));
    memberName = m?.name ?? null;
  }
  return {
    id: n.id,
    memberId: n.memberId,
    memberName,
    sessionDate: n.sessionDate,
    sessionTime: n.sessionTime,
    subjective: n.subjective,
    objective: n.objective,
    assessment: n.assessment,
    plan: n.plan,
    memo: n.memo,
    exercisesDone: (n.exercisesDone as unknown[]) ?? [],
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}

// List SOAP notes
router.get("/soap-notes", async (req, res) => {
  const { memberId } = req.query;
  let rows;
  if (memberId) {
    rows = await db
      .select()
      .from(soapNotesTable)
      .where(eq(soapNotesTable.memberId, parseInt(memberId as string)))
      .orderBy(soapNotesTable.sessionDate);
  } else {
    rows = await db.select().from(soapNotesTable).orderBy(soapNotesTable.sessionDate);
  }

  // Fetch members in bulk for efficiency
  const memberIds = [...new Set(rows.map((r) => r.memberId))];
  const membersMap: Record<number, string> = {};
  if (memberIds.length) {
    const members = await db.select().from(membersTable);
    for (const m of members) membersMap[m.id] = m.name;
  }

  res.json(
    rows.map((n) => ({
      id: n.id,
      memberId: n.memberId,
      memberName: membersMap[n.memberId] ?? null,
      sessionDate: n.sessionDate,
      sessionTime: n.sessionTime,
      subjective: n.subjective,
      objective: n.objective,
      assessment: n.assessment,
      plan: n.plan,
      memo: n.memo,
      exercisesDone: (n.exercisesDone as unknown[]) ?? [],
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    }))
  );
});

// Create SOAP note
router.post("/soap-notes", async (req, res) => {
  const { memberId, sessionDate, sessionTime, subjective, objective, assessment, plan, memo, exercisesDone } = req.body;
  if (!memberId || !sessionDate) {
    res.status(400).json({ error: "memberId and sessionDate are required" });
    return;
  }
  const [row] = await db
    .insert(soapNotesTable)
    .values({
      memberId,
      sessionDate,
      sessionTime: typeof sessionTime === "string" ? sessionTime.trim() || null : sessionTime ?? null,
      subjective: subjective ?? null,
      objective: objective ?? null,
      assessment: assessment ?? null,
      plan: plan ?? null,
      memo: typeof memo === "string" ? memo.trim() || null : memo ?? null,
      exercisesDone: sanitizeExercisesDone(exercisesDone),
    })
    .returning();
  res.status(201).json(await formatNote(row));
});

// Get SOAP note
router.get("/soap-notes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select().from(soapNotesTable).where(eq(soapNotesTable.id, id));
  if (!row) {
    res.status(404).json({ error: "SOAP note not found" });
    return;
  }
  res.json(await formatNote(row));
});

// Update SOAP note
router.patch("/soap-notes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { sessionDate, sessionTime, subjective, objective, assessment, plan, memo, exercisesDone } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (sessionDate !== undefined) updates.sessionDate = sessionDate;
  if (sessionTime !== undefined) updates.sessionTime = typeof sessionTime === "string" ? sessionTime.trim() || null : sessionTime;
  if (subjective !== undefined) updates.subjective = subjective;
  if (objective !== undefined) updates.objective = objective;
  if (assessment !== undefined) updates.assessment = assessment;
  if (plan !== undefined) updates.plan = plan;
  if (memo !== undefined) updates.memo = typeof memo === "string" ? memo.trim() || null : memo;
  if (exercisesDone !== undefined) updates.exercisesDone = sanitizeExercisesDone(exercisesDone);

  const [row] = await db.update(soapNotesTable).set(updates).where(eq(soapNotesTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "SOAP note not found" });
    return;
  }
  res.json(await formatNote(row));
});

// Delete SOAP note
router.delete("/soap-notes/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(soapNotesTable).where(eq(soapNotesTable.id, id));
  res.status(204).send();
});

export default router;
