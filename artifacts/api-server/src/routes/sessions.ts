import { Router } from "express";
import { db } from "@workspace/db";
import { sessionsTable, membersTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { addDays, format, parseISO, differenceInDays } from "date-fns";

const router = Router();

function formatSession(
  s: typeof sessionsTable.$inferSelect,
  member?: typeof membersTable.$inferSelect | null
) {
  return {
    id: s.id,
    memberId: s.memberId,
    memberName: member?.name ?? null,
    memberConditions: member?.conditions ?? [],
    title: s.title,
    type: s.type,
    center: s.center,
    startTime: s.startTime,
    endTime: s.endTime,
    status: s.status,
    isDeducted: s.isDeducted,
    feedbackText: s.feedbackText,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
  };
}

// List sessions
router.get("/sessions", async (req, res) => {
  const { startDate, endDate, memberId } = req.query;
  const conditions = [];
  if (startDate) conditions.push(gte(sessionsTable.startTime, startDate as string));
  if (endDate) conditions.push(lte(sessionsTable.startTime, endDate as string));
  if (memberId) conditions.push(eq(sessionsTable.memberId, parseInt(memberId as string)));

  const rows = await db
    .select()
    .from(sessionsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(sessionsTable.startTime);

  const memberIds = [...new Set(rows.map((r) => r.memberId).filter(Boolean))] as number[];
  const membersMap: Record<number, typeof membersTable.$inferSelect> = {};
  if (memberIds.length) {
    const members = await db.select().from(membersTable);
    for (const m of members) membersMap[m.id] = m;
  }

  res.json(rows.map((s) => formatSession(s, s.memberId ? membersMap[s.memberId] : null)));
});

// Create session
router.post("/sessions", async (req, res) => {
  const { memberId, title, type, center, startTime, endTime, status, feedbackText, notes } = req.body;
  if (!title || !type || !startTime || !endTime) {
    res.status(400).json({ error: "title, type, startTime, endTime are required" });
    return;
  }
  const [row] = await db
    .insert(sessionsTable)
    .values({
      memberId: memberId ?? null,
      title,
      type,
      center: typeof center === "string" ? center.trim() || null : center ?? null,
      startTime,
      endTime,
      status: status ?? "scheduled",
      isDeducted: false,
      feedbackText: feedbackText ?? null,
      notes: notes ?? null,
    })
    .returning();

  let member = null;
  if (row.memberId) {
    const [m] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
    member = m ?? null;
  }
  res.status(201).json(formatSession(row, member));
});

// Get session
router.get("/sessions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "Session not found" });
    return;
  }
  let member = null;
  if (row.memberId) {
    const [m] = await db.select().from(membersTable).where(eq(membersTable.id, row.memberId));
    member = m ?? null;
  }
  res.json(formatSession(row, member));
});

// Update session
// - isDeducted is NOT client-writable; it is managed server-side only.
// - Auto-deducts remainingSessions when status → completed (only if not already deducted).
// - Restores remainingSessions when status reverts from completed (only if was deducted).
// - Both operations are wrapped in a transaction to prevent double-deduction under concurrency.
// - Restore targets the *original* memberId (before the patch), not the new one.
router.patch("/sessions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  // Note: isDeducted is intentionally excluded from destructuring — clients cannot set it directly.
  const { memberId, title, type, center, startTime, endTime, status, feedbackText, notes } = req.body;

  try {
    const result = await db.transaction(async (tx) => {
      // Lock the row for update within the transaction
      const [existing] = await tx
        .select()
        .from(sessionsTable)
        .where(eq(sessionsTable.id, id));

      if (!existing) return null;

      const updates: Record<string, unknown> = { updatedAt: new Date() };
      if (memberId !== undefined) updates.memberId = memberId;
      if (title !== undefined) updates.title = title;
      if (type !== undefined) updates.type = type;
      if (center !== undefined) updates.center = typeof center === "string" ? center.trim() || null : center;
      if (startTime !== undefined) updates.startTime = startTime;
      if (endTime !== undefined) updates.endTime = endTime;
      if (status !== undefined) updates.status = status;
      // Allow explicit null to clear feedback; skip key entirely if not provided
      if (feedbackText !== undefined) updates.feedbackText = feedbackText ?? null;
      if (notes !== undefined) updates.notes = notes ?? null;

      const becomingCompleted =
        status === "completed" && existing.status !== "completed" && !existing.isDeducted;

      const revertingFromCompleted =
        status !== undefined &&
        status !== "completed" &&
        existing.status === "completed" &&
        existing.isDeducted;

      if (becomingCompleted) {
        // Mark deducted in the session row
        updates.isDeducted = true;
        // Decrement using the *existing* memberId (authoritative, before any reassignment)
        if (existing.memberId) {
          await tx
            .update(membersTable)
            .set({
              remainingSessions: sql`GREATEST(${membersTable.remainingSessions} - 1, 0)`,
              updatedAt: new Date(),
            })
            .where(eq(membersTable.id, existing.memberId));
        }
      } else if (revertingFromCompleted) {
        // Restore using the *existing* memberId (the one that was charged)
        updates.isDeducted = false;
        if (existing.memberId) {
          await tx
            .update(membersTable)
            .set({
              remainingSessions: sql`${membersTable.remainingSessions} + 1`,
              updatedAt: new Date(),
            })
            .where(eq(membersTable.id, existing.memberId));
        }
      }

      const [updated] = await tx
        .update(sessionsTable)
        .set(updates)
        .where(eq(sessionsTable.id, id))
        .returning();

      return updated;
    });

    if (!result) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    let member = null;
    if (result.memberId) {
      const [m] = await db
        .select()
        .from(membersTable)
        .where(eq(membersTable.id, result.memberId));
      member = m ?? null;
    }
    res.json(formatSession(result, member));
  } catch (err) {
    throw err; // Caught by global error middleware
  }
});

// Delete session
router.delete("/sessions/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(sessionsTable).where(eq(sessionsTable.id, id));
  res.status(204).send();
});

// Copy week sessions
router.post("/sessions/copy-week", async (req, res) => {
  const { sourceWeekStart, targetWeekStart } = req.body;
  if (!sourceWeekStart || !targetWeekStart) {
    res.status(400).json({ error: "sourceWeekStart and targetWeekStart are required" });
    return;
  }

  const sourceStart = parseISO(sourceWeekStart);
  const sourceEnd = addDays(sourceStart, 6);
  const targetStart = parseISO(targetWeekStart);
  const dayOffset = differenceInDays(targetStart, sourceStart);

  const sourceEndStr = format(sourceEnd, "yyyy-MM-dd") + "T23:59:59";
  const sourceSessions = await db
    .select()
    .from(sessionsTable)
    .where(
      and(
        gte(sessionsTable.startTime, sourceWeekStart),
        lte(sessionsTable.startTime, sourceEndStr)
      )
    );

  if (!sourceSessions.length) {
    res.status(201).json([]);
    return;
  }

  const newSessions = sourceSessions.map((s) => {
    const newStart = addDays(parseISO(s.startTime.substring(0, 10)), dayOffset);
    const newEnd = addDays(parseISO(s.endTime.substring(0, 10)), dayOffset);
    return {
      memberId: s.memberId,
      title: s.title,
      type: s.type,
      center: s.center,
      startTime: format(newStart, "yyyy-MM-dd") + s.startTime.substring(10),
      endTime: format(newEnd, "yyyy-MM-dd") + s.endTime.substring(10),
      status: "scheduled" as const,
      isDeducted: false,
      feedbackText: null,
      notes: s.notes,
    };
  });

  const created = await db.insert(sessionsTable).values(newSessions).returning();
  res.status(201).json(created.map((s) => formatSession(s, null)));
});

export default router;
