import { Router } from "express";
import { db } from "@workspace/db";
import { sequencesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requirePremium } from "../middleware/requirePremium.js";

const router = Router();

// All sequence endpoints are premium-only
router.use("/sequences", requirePremium);

function formatSequence(s: typeof sequencesTable.$inferSelect) {
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    category: s.category ?? "classic",
    sessionType: s.sessionType ?? "individual",
    tags: s.tags ?? [],
    contraindications: s.contraindications ?? [],
    equipment: s.equipment ?? [],
    smallEquipment: s.smallEquipment ?? [],
    targetMuscles: s.targetMuscles ?? [],
    durationMinutes: s.durationMinutes,
    exercises: (s.exercises as unknown[]) ?? [],
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  };
}

// List sequences
router.get("/sequences", async (req, res) => {
  const { equipment, targetMuscle, category, sessionType } = req.query;
  let rows = await db.select().from(sequencesTable).orderBy(sequencesTable.createdAt);

  if (equipment) rows = rows.filter((r) => r.equipment?.includes(equipment as string));
  if (targetMuscle) rows = rows.filter((r) => r.targetMuscles?.includes(targetMuscle as string));
  if (category) rows = rows.filter((r) => r.category === category);
  // Treat null/undefined sessionType as 'individual' to match formatSequence default
  if (sessionType) rows = rows.filter((r) => (r.sessionType ?? 'individual') === sessionType);

  res.json(rows.map(formatSequence));
});

// Create sequence
router.post("/sequences", async (req, res) => {
  const { title, description, category, sessionType, tags, contraindications, equipment, smallEquipment, targetMuscles, durationMinutes, exercises } = req.body;
  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const [row] = await db
    .insert(sequencesTable)
    .values({
      title,
      description: description ?? null,
      category: category ?? "classic",
      sessionType: sessionType ?? "individual",
      tags: tags ?? [],
      contraindications: contraindications ?? [],
      equipment: equipment ?? [],
      smallEquipment: smallEquipment ?? [],
      targetMuscles: targetMuscles ?? [],
      durationMinutes: durationMinutes ?? null,
      exercises: exercises ?? [],
    })
    .returning();
  res.status(201).json(formatSequence(row));
});

// Get sequence
router.get("/sequences/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select().from(sequencesTable).where(eq(sequencesTable.id, id));
  if (!row) { res.status(404).json({ error: "Sequence not found" }); return; }
  res.json(formatSequence(row));
});

// Update sequence
router.patch("/sequences/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { title, description, category, sessionType, tags, contraindications, equipment, smallEquipment, targetMuscles, durationMinutes, exercises } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (category !== undefined) updates.category = category;
  if (sessionType !== undefined) updates.sessionType = sessionType;
  if (tags !== undefined) updates.tags = tags;
  if (contraindications !== undefined) updates.contraindications = contraindications;
  if (equipment !== undefined) updates.equipment = equipment;
  if (smallEquipment !== undefined) updates.smallEquipment = smallEquipment;
  if (targetMuscles !== undefined) updates.targetMuscles = targetMuscles;
  if (durationMinutes !== undefined) updates.durationMinutes = durationMinutes;
  if (exercises !== undefined) updates.exercises = exercises;

  const [row] = await db.update(sequencesTable).set(updates).where(eq(sequencesTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Sequence not found" }); return; }
  res.json(formatSequence(row));
});

// Delete sequence
router.delete("/sequences/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(sequencesTable).where(eq(sequencesTable.id, id));
  res.status(204).send();
});

export default router;
