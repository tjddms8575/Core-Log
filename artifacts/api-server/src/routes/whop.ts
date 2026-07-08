import { Router } from "express";
import { db } from "@workspace/db";
import { instructorProfileTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getWhopClient, WHOP_COMPANY_ID, WHOP_PLAN_ID } from "../whopClient.js";

const router = Router();

// Helper: get or create the singleton profile row
async function getProfile() {
  const rows = await db.select().from(instructorProfileTable).limit(1);
  if (rows.length > 0) return rows[0];
  const [row] = await db.insert(instructorProfileTable).values({ singletonKey: "default" }).returning();
  return row;
}

// ─── GET /api/whop/access ────────────────────────────────────────────────────
// Returns whether premium is currently unlocked (server-verified).
router.get("/whop/access", async (_req, res) => {
  try {
    const profile = await getProfile();
    res.json({
      premiumUnlocked: profile.premiumUnlocked ?? false,
      whopMembershipId: profile.whopMembershipId ?? null,
    });
  } catch (err) {
    console.error("GET /api/whop/access error:", err);
    res.status(500).json({ error: "액세스 확인 실패" });
  }
});

// ─── POST /api/whop/checkout ─────────────────────────────────────────────────
// Creates a Whop checkout configuration and returns the purchase URL.
router.post("/whop/checkout", async (req, res) => {
  try {
    const redirectUrl = req.body.redirectUrl as string;
    if (!redirectUrl) {
      res.status(400).json({ error: "redirectUrl is required" });
      return;
    }

    const client = await getWhopClient();

    // Create a per-session checkout configuration
    const config = await (client as any).checkoutConfigurations.create({
      plan_id: WHOP_PLAN_ID,
      redirect_url: redirectUrl,
    });

    res.json({ purchaseUrl: config.purchase_url, checkoutId: config.id });
  } catch (err) {
    console.error("POST /api/whop/checkout error:", err);
    res.status(500).json({ error: "결제 링크 생성 실패" });
  }
});

// ─── POST /api/whop/verify ───────────────────────────────────────────────────
// Called after Whop redirects back. Verifies the checkout and unlocks premium.
router.post("/whop/verify", async (req, res) => {
  try {
    const { checkoutId } = req.body as { checkoutId?: string };
    if (!checkoutId) {
      res.status(400).json({ error: "checkoutId is required" });
      return;
    }

    const client = await getWhopClient();

    // List payments for this checkout configuration — only consider completed ones
    const payments = await (client as any).payments.list({
      company_id: WHOP_COMPANY_ID,
      checkout_configuration_ids: [checkoutId],
    });

    const completedPayment = (payments?.data ?? []).find(
      (p: any) =>
        (p.status === "paid" || p.status === "succeeded") &&
        // Ensure the payment belongs to the expected plan
        (!p.plan_id || p.plan_id === WHOP_PLAN_ID)
    );

    if (!completedPayment) {
      res.status(402).json({ error: "결제가 확인되지 않았습니다. 잠시 후 다시 시도해주세요." });
      return;
    }

    // Unlock premium in DB (server-verified)
    const membershipId: string = completedPayment.membership_id ?? completedPayment.id ?? "";
    const updateResult = await db
      .update(instructorProfileTable)
      .set({ premiumUnlocked: true, whopMembershipId: membershipId })
      .where(eq(instructorProfileTable.singletonKey, "default"));

    // Ensure the row actually existed and was updated
    const rowsAffected = (updateResult as any).rowCount ?? (updateResult as any).rowsAffected ?? 1;
    if (rowsAffected === 0) {
      // Row was missing — create it with premium enabled
      await db.insert(instructorProfileTable)
        .values({ singletonKey: "default", premiumUnlocked: true, whopMembershipId: membershipId })
        .onConflictDoUpdate({
          target: instructorProfileTable.singletonKey,
          set: { premiumUnlocked: true, whopMembershipId: membershipId },
        });
    }

    res.json({ premiumUnlocked: true, membershipId });
  } catch (err) {
    console.error("POST /api/whop/verify error:", err);
    res.status(500).json({ error: "결제 인증 실패" });
  }
});

export default router;
