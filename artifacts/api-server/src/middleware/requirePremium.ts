import { type Request, type Response, type NextFunction } from "express";
import { db } from "@workspace/db";
import { instructorProfileTable } from "@workspace/db";

/**
 * Express middleware that blocks requests with HTTP 403
 * if the instructor profile does not have premium_unlocked = true.
 * Apply to any route that serves premium-only data (sequences, workshops, resume).
 */
export async function requirePremium(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rows = await db
      .select({ premiumUnlocked: instructorProfileTable.premiumUnlocked })
      .from(instructorProfileTable)
      .limit(1);

    const unlocked = rows[0]?.premiumUnlocked ?? false;
    if (!unlocked) {
      res.status(403).json({ error: "프리미엄 전용 기능입니다." });
      return;
    }
    next();
  } catch (err) {
    console.error("requirePremium middleware error:", err);
    res.status(500).json({ error: "인증 확인 실패" });
  }
}
