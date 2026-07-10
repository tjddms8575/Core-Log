import { Router } from "express";
import { db } from "@workspace/db";
import { instructorProfileTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { getWhopClient, WHOP_COMPANY_ID, WHOP_PLAN_ID } from "../whopClient.js";

const router = Router();

// Helper: get or create the singleton profile row.
// Uses an atomic upsert (relies on the singleton_key unique constraint) so
// concurrent first-hit requests never race into a duplicate-key error.
async function getProfile() {
  const [row] = await db
    .insert(instructorProfileTable)
    .values({ singletonKey: "default" })
    .onConflictDoUpdate({
      target: instructorProfileTable.singletonKey,
      set: { singletonKey: "default" },
    })
    .returning();
  return row;
}

// ─── GET /api/whop/access ────────────────────────────────────────────────────
// Returns whether premium is currently unlocked (server-verified, DB-backed).
router.get("/whop/access", async (_req, res) => {
  const profile = await getProfile();
  res.json({ premiumUnlocked: profile.premiumUnlocked });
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

    // Only allow redirecting back to this same app's origin (open-redirect guard) —
    // the Whop checkout page will send the browser to this URL after payment.
    let parsed: URL;
    try {
      parsed = new URL(redirectUrl);
    } catch {
      res.status(400).json({ error: "Invalid redirectUrl" });
      return;
    }
    // Compare hostname only (not scheme/port) since the app runs behind a
    // TLS-terminating proxy that Express doesn't always report accurately.
    const requestHost = (req.get("x-forwarded-host") || req.get("host") || "").split(":")[0];
    if (!requestHost || parsed.hostname !== requestHost) {
      res.status(400).json({ error: "Invalid redirectUrl" });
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
