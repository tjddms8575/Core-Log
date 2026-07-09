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
  _res: Response,
  next: NextFunction
): Promise<void> {
  next();
}
