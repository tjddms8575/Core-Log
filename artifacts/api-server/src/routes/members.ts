import { Router } from "express";
import { db } from "@workspace/db";
import { membersTable, sessionsTable } from "@workspace/db";
import { eq, ilike, or, sql } from "drizzle-orm";

const router = Router();

// List members
router.get("/members", async (req, res) => {
  const search = req.query.search as string | undefined;
  let rows;
  if (search) {
    rows = await db
      .select()
      .from(membersTable)
      .where(or(ilike(membersTable.name, `%${search}%`), ilike(membersTable.center, `%${search}%`)))
      .orderBy(membersTable.name);
  } else {
    rows = await db.select().from(membersTable).orderBy(membersTable.name);
  }
  const members = rows.map((m) => ({
    id: m.id,
    name: m.name,
    phone: m.phone,
    email: m.email,
    birthdate: m.birthdate,
    gender: m.gender,
    center: m.center,
    joinedAt: m.joinedAt,
    totalSessions: m.totalSessions,
    remainingSessions: m.remainingSessions,
    notes: m.notes,
    conditions: m.conditions ?? [],
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  }));
  res.json(members);
});

// Create member
router.post("/members", async (req, res) => {
  const { name, phone, email, birthdate, gender, center, totalSessions, remainingSessions, notes, conditions } = req.body;
  if (!name) {
    res.status(400).json({ error: "name is required" });
    return;
  }
  const [row] = await db
    .insert(membersTable)
    .values({
      name,
      phone: phone ?? null,
      email: email ?? null,
      birthdate: birthdate ?? null,
      gender: gender ?? null,
      center: center ?? null,
      joinedAt: new Date().toISOString().split("T")[0],
      totalSessions: totalSessions ?? 0,
      remainingSessions: remainingSessions ?? 0,
      notes: notes ?? null,
      conditions: conditions ?? [],
    })
    .returning();
  res.status(201).json({
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    birthdate: row.birthdate,
    gender: row.gender,
    center: row.center,
    joinedAt: row.joinedAt,
    totalSessions: row.totalSessions,
    remainingSessions: row.remainingSessions,
    notes: row.notes,
    conditions: row.conditions ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// Get member
router.get("/members/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const [row] = await db.select().from(membersTable).where(eq(membersTable.id, id));
  if (!row) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  res.json({
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    birthdate: row.birthdate,
    gender: row.gender,
    center: row.center,
    joinedAt: row.joinedAt,
    totalSessions: row.totalSessions,
    remainingSessions: row.remainingSessions,
    notes: row.notes,
    conditions: row.conditions ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// Update member
router.patch("/members/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { name, phone, email, birthdate, gender, center, totalSessions, remainingSessions, notes, conditions } = req.body;
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (email !== undefined) updates.email = email;
  if (birthdate !== undefined) updates.birthdate = birthdate;
  if (gender !== undefined) updates.gender = gender;
  if (center !== undefined) updates.center = center;
  if (totalSessions !== undefined) updates.totalSessions = totalSessions;
  if (remainingSessions !== undefined) updates.remainingSessions = remainingSessions;
  if (notes !== undefined) updates.notes = notes;
  if (conditions !== undefined) updates.conditions = conditions;

  const [row] = await db
    .update(membersTable)
    .set(updates)
    .where(eq(membersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  res.json({
    id: row.id,
    name: row.name,
    phone: row.phone,
    email: row.email,
    birthdate: row.birthdate,
    gender: row.gender,
    center: row.center,
    joinedAt: row.joinedAt,
    totalSessions: row.totalSessions,
    remainingSessions: row.remainingSessions,
    notes: row.notes,
    conditions: row.conditions ?? [],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
});

// Delete member
router.delete("/members/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(membersTable).where(eq(membersTable.id, id));
  res.status(204).send();
});

// Member session summary
router.get("/members/:id/session-summary", async (req, res) => {
  const memberId = parseInt(req.params.id);
  const [member] = await db.select().from(membersTable).where(eq(membersTable.id, memberId));
  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  const sessions = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.memberId, memberId))
    .orderBy(sql`${sessionsTable.startTime} DESC`);

  const totalCompleted = sessions.filter((s) => s.status === "completed").length;
  const noShowCount = sessions.filter((s) => s.status === "noshow").length;
  const cancelledCount = sessions.filter((s) => s.status === "cancelled").length;
  const recentSessions = sessions.slice(0, 5).map((s) => ({
    id: s.id,
    memberId: s.memberId,
    memberName: member.name,
    memberConditions: member.conditions ?? [],
    title: s.title,
    type: s.type,
    center: s.center,
    startTime: s.startTime,
    endTime: s.endTime,
    status: s.status,
    isDeducted: s.isDeducted,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
  }));

  res.json({
    memberId,
    totalCompleted,
    noShowCount,
    cancelledCount,
    remainingSessions: member.remainingSessions,
    recentSessions,
  });
});

export default router;
