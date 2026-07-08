import { Router } from "express";
import { db } from "@workspace/db";
import {
  instructorProfileTable,
  careerHistoryTable,
  workshopsTable,
  membersTable,
  sessionsTable,
  sequencesTable,
} from "@workspace/db";
import { eq, desc, count, sql } from "drizzle-orm";
import { requirePremium } from "../middleware/requirePremium.js";

const router = Router();

// Workshops and resume are premium-only features
router.use("/portfolio/workshops", requirePremium);
router.use("/portfolio/resume", requirePremium);

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseId(raw: string): number | null {
  const id = parseInt(raw, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ─── Profile (singleton, atomic upsert) ───────────────────────────────────────

function formatProfile(p: typeof instructorProfileTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    phone: p.phone,
    email: p.email,
    photoUrl: p.photoUrl,
    bio: p.bio,
    instagram: p.instagram,
    youtube: p.youtube,
    specialties: p.specialties ?? [],
    certifications: (p.certifications as Array<{ name: string; issuer: string; year: number }>) ?? [],
    updatedAt: p.updatedAt.toISOString(),
  };
}

async function upsertProfile(updates: Record<string, unknown> = {}) {
  const values = {
    singletonKey: "default",
    updatedAt: new Date(),
    ...updates,
  };
  // Atomic INSERT ... ON CONFLICT DO UPDATE guarantees exactly one row
  const [row] = await db
    .insert(instructorProfileTable)
    .values(values as typeof instructorProfileTable.$inferInsert)
    .onConflictDoUpdate({
      target: instructorProfileTable.singletonKey,
      set: { ...values },
    })
    .returning();
  return row;
}

router.get("/portfolio/profile", async (_req, res) => {
  const profile = await upsertProfile();
  res.json(formatProfile(profile));
});

router.patch("/portfolio/profile", async (req, res) => {
  const { name, phone, email, photoUrl, bio, instagram, youtube, specialties, certifications } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (email !== undefined) updates.email = email;
  if (photoUrl !== undefined) updates.photoUrl = photoUrl;
  if (bio !== undefined) updates.bio = bio;
  if (instagram !== undefined) updates.instagram = instagram;
  if (youtube !== undefined) updates.youtube = youtube;
  if (specialties !== undefined) updates.specialties = specialties;
  if (certifications !== undefined) updates.certifications = certifications;

  const profile = await upsertProfile(updates);
  res.json(formatProfile(profile));
});

// ─── Career ───────────────────────────────────────────────────────────────────

function formatCareer(c: typeof careerHistoryTable.$inferSelect) {
  return {
    id: c.id,
    studioName: c.studioName,
    role: c.role,
    startDate: c.startDate,
    endDate: c.endDate,
    isCurrent: c.isCurrent,
    description: c.description,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/portfolio/career", async (_req, res) => {
  const rows = await db
    .select()
    .from(careerHistoryTable)
    .orderBy(desc(careerHistoryTable.startDate));
  res.json(rows.map(formatCareer));
});

router.post("/portfolio/career", async (req, res) => {
  const { studioName, role, startDate, endDate, isCurrent, description } = req.body;
  if (!studioName || !role || !startDate) {
    res.status(400).json({ error: "studioName, role, startDate는 필수입니다" });
    return;
  }
  const [row] = await db
    .insert(careerHistoryTable)
    .values({
      studioName,
      role,
      startDate,
      endDate: endDate ?? null,
      isCurrent: isCurrent ?? false,
      description: description ?? null,
    })
    .returning();
  res.status(201).json(formatCareer(row));
});

router.patch("/portfolio/career/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "유효하지 않은 ID입니다" }); return; }

  const { studioName, role, startDate, endDate, isCurrent, description } = req.body;
  const updates: Record<string, unknown> = {};
  if (studioName !== undefined) updates.studioName = studioName;
  if (role !== undefined) updates.role = role;
  if (startDate !== undefined) updates.startDate = startDate;
  if (endDate !== undefined) updates.endDate = endDate;
  if (isCurrent !== undefined) updates.isCurrent = isCurrent;
  if (description !== undefined) updates.description = description;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "수정할 항목이 없습니다" });
    return;
  }

  const [row] = await db
    .update(careerHistoryTable)
    .set(updates)
    .where(eq(careerHistoryTable.id, id))
    .returning();
  if (!row) { res.status(404).json({ error: "경력을 찾을 수 없습니다" }); return; }
  res.json(formatCareer(row));
});

router.delete("/portfolio/career/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "유효하지 않은 ID입니다" }); return; }
  await db.delete(careerHistoryTable).where(eq(careerHistoryTable.id, id));
  res.status(204).send();
});

// ─── Workshops ────────────────────────────────────────────────────────────────

function formatWorkshop(w: typeof workshopsTable.$inferSelect) {
  return {
    id: w.id,
    title: w.title,
    description: w.description,
    heldAt: w.heldAt,
    location: w.location,
    durationHours: w.durationHours !== null ? parseFloat(w.durationHours) : null,
    capacity: w.capacity,
    participantCount: w.participantCount,
    status: w.status,
    notes: w.notes,
    photoUrls: w.photoUrls ?? [],
    canvasData: w.canvasData ?? null,
    createdAt: w.createdAt.toISOString(),
    updatedAt: w.updatedAt.toISOString(),
  };
}

router.get("/portfolio/workshops", async (_req, res) => {
  const rows = await db
    .select()
    .from(workshopsTable)
    .orderBy(desc(workshopsTable.heldAt));
  res.json(rows.map(formatWorkshop));
});

router.get("/portfolio/workshops/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "유효하지 않은 ID입니다" }); return; }
  const [row] = await db.select().from(workshopsTable).where(eq(workshopsTable.id, id));
  if (!row) { res.status(404).json({ error: "워크샵을 찾을 수 없습니다" }); return; }
  res.json(formatWorkshop(row));
});

router.post("/portfolio/workshops", async (req, res) => {
  const { title, description, heldAt, location, durationHours, capacity, participantCount, status, notes, photoUrls, canvasData } = req.body;
  if (!title || !heldAt) {
    res.status(400).json({ error: "title, heldAt은 필수입니다" });
    return;
  }
  const [row] = await db
    .insert(workshopsTable)
    .values({
      title,
      description: description ?? null,
      heldAt,
      location: location ?? null,
      durationHours: durationHours != null ? String(durationHours) : null,
      capacity: capacity ?? null,
      participantCount: participantCount ?? null,
      status: status ?? "completed",
      notes: notes ?? null,
      photoUrls: photoUrls ?? [],
      canvasData: canvasData ?? null,
    })
    .returning();
  res.status(201).json(formatWorkshop(row));
});

router.patch("/portfolio/workshops/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "유효하지 않은 ID입니다" }); return; }

  const { title, description, heldAt, location, durationHours, capacity, participantCount, status, notes, photoUrls, canvasData } = req.body;

  // Guard against oversized payloads stored in DB
  const MAX_PHOTOS = 20;
  const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB per photo
  const MAX_CANVAS_BYTES = 3 * 1024 * 1024; // 3 MB for canvas data URL
  if (photoUrls !== undefined) {
    if (!Array.isArray(photoUrls) || photoUrls.length > MAX_PHOTOS) {
      res.status(400).json({ error: `사진은 최대 ${MAX_PHOTOS}장까지 저장할 수 있습니다` });
      return;
    }
    for (const url of photoUrls) {
      if (typeof url !== 'string' || Buffer.byteLength(url, 'utf8') > MAX_PHOTO_BYTES) {
        res.status(400).json({ error: '사진 크기가 너무 큽니다 (장당 최대 5MB)' });
        return;
      }
    }
  }
  if (canvasData !== undefined && canvasData !== null) {
    if (typeof canvasData !== 'string' || Buffer.byteLength(canvasData, 'utf8') > MAX_CANVAS_BYTES) {
      res.status(400).json({ error: '드로잉 데이터가 너무 큽니다 (최대 3MB)' });
      return;
    }
  }
  const updates: Record<string, unknown> = { updatedAt: new Date() };
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (heldAt !== undefined) updates.heldAt = heldAt;
  if (location !== undefined) updates.location = location;
  if (durationHours !== undefined) updates.durationHours = durationHours != null ? String(durationHours) : null;
  if (capacity !== undefined) updates.capacity = capacity;
  if (participantCount !== undefined) updates.participantCount = participantCount;
  if (status !== undefined) updates.status = status;
  if (notes !== undefined) updates.notes = notes;
  if (photoUrls !== undefined) updates.photoUrls = photoUrls;
  if (canvasData !== undefined) updates.canvasData = canvasData;

  const [row] = await db
    .update(workshopsTable)
    .set(updates)
    .where(eq(workshopsTable.id, id))
    .returning();
  if (!row) { res.status(404).json({ error: "워크샵을 찾을 수 없습니다" }); return; }
  res.json(formatWorkshop(row));
});

router.delete("/portfolio/workshops/:id", async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) { res.status(400).json({ error: "유효하지 않은 ID입니다" }); return; }
  await db.delete(workshopsTable).where(eq(workshopsTable.id, id));
  res.status(204).send();
});

// ─── Resume aggregation ───────────────────────────────────────────────────────

router.get("/portfolio/resume", async (_req, res) => {
  const [profile, career, workshops, memberCount, sessionCount, sequenceCount] = await Promise.all([
    upsertProfile(),
    db.select().from(careerHistoryTable).orderBy(desc(careerHistoryTable.startDate)),
    db.select().from(workshopsTable).orderBy(desc(workshopsTable.heldAt)),
    db.select({ count: count() }).from(membersTable).then(r => r[0]),
    db.select({ count: count() }).from(sessionsTable).where(eq(sessionsTable.status, "completed")).then(r => r[0]),
    db.select({ count: count() }).from(sequencesTable).then(r => r[0]),
  ]);

  res.json({
    profile: formatProfile(profile),
    career: career.map(formatCareer),
    workshops: workshops.map(formatWorkshop),
    stats: {
      totalMembers: Number(memberCount.count),
      totalCompletedSessions: Number(sessionCount.count),
      totalWorkshops: workshops.length,
      totalSequences: Number(sequenceCount.count),
    },
  });
});

export default router;
