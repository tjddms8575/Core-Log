import { type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { instructorProfileTable } from "@workspace/db";
import { eq } from "drizzle-orm";

/**
 * Express middleware that blocks requests with HTTP 403
 * if the instructor profile does not have premium_unlocked = true.
 * Apply to any route that serves premium-only data (sequences, workshops, resume, pay-settings).
 *
 * This is a server-side, DB-verified check — premium_unlocked is only ever set by
 * POST /api/whop/verify after confirming a completed payment with Whop. Never trust
 * client-supplied flags for this check.
 */
export async function requirePremium(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const [profile] = await db
    .select()
    .from(instructorProfileTable)
    .where(eq(instructorProfileTable.singletonKey, "default"))
    .limit(1);

  if (!profile?.premiumUnlocked) {
    res.status(403).json({ error: "이 기능은 프리미엄 전용입니다. 잠금 해제 후 이용해주세요." });
    return;
  }

  next();
}
