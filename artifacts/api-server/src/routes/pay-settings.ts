import { Router } from "express";
import { db } from "@workspace/db";
import { paySettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requirePremium } from "../middleware/requirePremium.js";

const router = Router();

// 급여 정산 기능은 프리미엄 전용
router.use("/pay-settings", requirePremium);

function formatPaySetting(p: typeof paySettingsTable.$inferSelect) {
  return {
    id: p.id,
    label: p.label,
    type: p.type,
    ratePerSession: p.ratePerSession,
    taxRate: p.taxRate,
    createdAt: p.createdAt.toISOString(),
  };
}

// List pay settings
router.get("/pay-settings", async (req, res) => {
  const rows = await db.select().from(paySettingsTable).orderBy(paySettingsTable.createdAt);
  res.json(rows.map(formatPaySetting));
});

// Create pay setting
router.post("/pay-settings", async (req, res) => {
  const { label, type, ratePerSession, taxRate } = req.body;
  if (!label || !type || ratePerSession === undefined) {
    res.status(400).json({ error: "label, type, ratePerSession are required" });
    return;
  }
  const [row] = await db
    .insert(paySettingsTable)
    .values({
      label,
      type,
      ratePerSession,
      taxRate: taxRate ?? 3.3,
    })
    .returning();
  res.status(201).json(formatPaySetting(row));
});

// Update pay setting
router.patch("/pay-settings/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const { label, type, ratePerSession, taxRate } = req.body;
  const updates: Record<string, unknown> = {};
  if (label !== undefined) updates.label = label;
  if (type !== undefined) updates.type = type;
  if (ratePerSession !== undefined) updates.ratePerSession = ratePerSession;
  if (taxRate !== undefined) updates.taxRate = taxRate;

  const [row] = await db.update(paySettingsTable).set(updates).where(eq(paySettingsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Pay setting not found" });
    return;
  }
  res.json(formatPaySetting(row));
});

// Delete pay setting
router.delete("/pay-settings/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(paySettingsTable).where(eq(paySettingsTable.id, id));
  res.status(204).send();
});

export default router;
