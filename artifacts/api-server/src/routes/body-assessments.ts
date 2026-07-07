import { Router } from "express";
import { db } from "@workspace/db";
import { bodyAssessmentsTable, membersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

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

  res.json(
    rows.map((a) => ({
      id: a.id,
      memberId: a.memberId,
      memberName: membersMap[a.memberId] ?? null,
      assessmentDate: a.assessmentDate,
      beforePhotoUrl: a.beforePhotoUrl,
      afterPhotoUrl: a.afterPhotoUrl,
      notes: a.notes,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    }))
  );
});

// Create body assessment
router.post("/body-assessments", async (req, res) => {
  const { memberId, assessmentDate, beforePhotoUrl, afterPhotoUrl, notes } = req.body;
  if (!memberId || !assessmentDate) {
    res.status(400).json({ error: "memberId and assessmentDate are required" });
    return;
  }
  const [row] = await db
    .insert(bodyAssessmentsTable)
    .values({
      memberId,
      assessmentDate,
      beforePhotoUrl: beforePhotoUrl ?? null,
      afterPhotoUrl: afterPhotoUrl ?? null,
      notes: notes ?? null,
    })
    .returning();

  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
  res.status(201).json({
    id: row.id,
    memberId: row.memberId,
    memberName: member?.name ?? null,
    assessmentDate: row.assessmentDate,
    beforePhotoUrl: row.beforePhotoUrl,
    afterPhotoUrl: row.afterPhotoUrl,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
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
  res.json({
    id: row.id,
    memberId: row.memberId,
    memberName: member?.name ?? null,
    assessmentDate: row.assessmentDate,
    beforePhotoUrl: row.beforePhotoUrl,
    afterPhotoUrl: row.afterPhotoUrl,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// Update body assessment
router.patch("/body-assessments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { assessmentDate, beforePhotoUrl, afterPhotoUrl, notes } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (assessmentDate !== undefined) updates.assessmentDate = assessmentDate;
  if (beforePhotoUrl !== undefined) updates.beforePhotoUrl = beforePhotoUrl;
  if (afterPhotoUrl !== undefined) updates.afterPhotoUrl = afterPhotoUrl;
  if (notes !== undefined) updates.notes = notes;

  const [row] = await db.update(bodyAssessmentsTable).set(updates).where(eq(bodyAssessmentsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Body assessment not found" });
    return;
  }
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
  res.json({
    id: row.id,
    memberId: row.memberId,
    memberName: member?.name ?? null,
    assessmentDate: row.assessmentDate,
    beforePhotoUrl: row.beforePhotoUrl,
    afterPhotoUrl: row.afterPhotoUrl,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// Delete body assessment
router.delete("/body-assessments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(bodyAssessmentsTable).where(eq(bodyAssessmentsTable.id, id));
  res.status(204).send();
});

export default router;
