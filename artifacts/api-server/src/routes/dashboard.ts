import { Router } from "express";
import { db } from "@workspace/db";
import { membersTable, sessionsTable, paySettingsTable } from "@workspace/db";
import type { Session } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";
import { format, startOfMonth, endOfMonth, parseISO } from "date-fns";
import { requirePremium } from "../middleware/requirePremium.js";

const router = Router();

// Dashboard summary
router.get("/dashboard/summary", async (req, res) => {
  const now = new Date();
  const monthStart = format(startOfMonth(now), "yyyy-MM-dd");
  const monthEnd = format(endOfMonth(now), "yyyy-MM-dd") + "T23:59:59";
  const todayStr = format(now, "yyyy-MM-dd");
  const todayEnd = todayStr + "T23:59:59";

  const [members, allSessions, paySettings] = await Promise.all([
    db.select().from(membersTable),
    db
      .select()
      .from(sessionsTable)
      .where(and(gte(sessionsTable.startTime, monthStart), lte(sessionsTable.startTime, monthEnd))),
    db.select().from(paySettingsTable),
  ]);

  const totalMembers = members.length;
  const sessionsThisMonth = allSessions.length;
  const completedThisMonth = allSessions.filter((s) => s.status === "completed").length;
  const noShowThisMonth = allSessions.filter((s) => s.status === "noshow").length;

  // Calculate estimated income
  const privateRate = paySettings.find((p) => p.type === "private")?.ratePerSession ?? 0;
  const groupRate = paySettings.find((p) => p.type === "group")?.ratePerSession ?? 0;
  const taxRate = paySettings[0]?.taxRate ?? 3.3;

  const privateCompleted = allSessions.filter((s) => s.status === "completed" && s.type === "private").length;
  const groupCompleted = allSessions.filter((s) => s.status === "completed" && s.type === "group").length;
  const grossIncome = privateCompleted * privateRate + groupCompleted * groupRate;
  const netIncome = grossIncome * (1 - taxRate / 100);

  // Today's upcoming sessions
  const upcomingToday = await db
    .select()
    .from(sessionsTable)
    .where(
      and(
        gte(sessionsTable.startTime, todayStr),
        lte(sessionsTable.startTime, todayEnd),
        eq(sessionsTable.status, "scheduled")
      )
    )
    .orderBy(sessionsTable.startTime);

  const membersMap: Record<number, typeof membersTable.$inferSelect> = {};
  for (const m of members) membersMap[m.id] = m;

  const upcomingFormatted = upcomingToday.map((s) => ({
    id: s.id,
    memberId: s.memberId,
    memberName: s.memberId ? membersMap[s.memberId]?.name ?? null : null,
    memberConditions: s.memberId ? membersMap[s.memberId]?.conditions ?? [] : [],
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

  // Members with 3 or fewer remaining sessions
  const lowSessionMembers = members
    .filter((m) => m.remainingSessions <= 3 && m.remainingSessions >= 0)
    .sort((a, b) => a.remainingSessions - b.remainingSessions)
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      name: m.name,
      phone: m.phone,
      email: m.email,
      birthdate: m.birthdate,
      joinedAt: m.joinedAt,
      totalSessions: m.totalSessions,
      remainingSessions: m.remainingSessions,
      notes: m.notes,
      conditions: m.conditions ?? [],
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    }));

  res.json({
    totalMembers,
    sessionsThisMonth,
    completedThisMonth,
    noShowThisMonth,
    estimatedIncome: Math.round(grossIncome),
    netIncome: Math.round(netIncome),
    upcomingToday: upcomingFormatted,
    lowSessionMembers,
  });
});

// Pay calculator
router.get("/dashboard/pay-calculator", requirePremium, async (req, res) => {
  const year = parseInt(req.query.year as string);
  const month = parseInt(req.query.month as string);
  if (!year || !month) {
    res.status(400).json({ error: "year and month are required" });
    return;
  }

  const monthStr = `${year}-${String(month).padStart(2, "0")}`;
  const monthStart = `${monthStr}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const monthEnd = `${monthStr}-${lastDay}T23:59:59`;

  const [sessions, paySettings, members] = await Promise.all([
    db
      .select()
      .from(sessionsTable)
      .where(
        and(
          gte(sessionsTable.startTime, monthStart),
          lte(sessionsTable.startTime, monthEnd),
          eq(sessionsTable.status, "completed")
        )
      ),
    db.select().from(paySettingsTable),
    db.select().from(membersTable),
  ]);

  const taxRate = paySettings[0]?.taxRate ?? 3.3;

  const buildBreakdown = (sessionsForGroup: Session[]) => {
    const breakdown = paySettings.map((ps) => {
      const count = sessionsForGroup.filter((s) => s.type === ps.type).length;
      return {
        label: ps.label,
        type: ps.type,
        count,
        ratePerSession: ps.ratePerSession,
        subtotal: count * ps.ratePerSession,
      };
    });
    if (breakdown.length === 0) {
      breakdown.push(
        { label: "개인 레슨", type: "private", count: sessionsForGroup.filter((s) => s.type === "private").length, ratePerSession: 0, subtotal: 0 },
        { label: "그룹 레슨", type: "group", count: sessionsForGroup.filter((s) => s.type === "group").length, ratePerSession: 0, subtotal: 0 }
      );
    }
    // Keep full precision here; rounding happens once at the response boundary
    // so per-center sums reconcile exactly with the overall total.
    const grossIncome = breakdown.reduce((sum, b) => sum + b.subtotal, 0);
    const taxAmount = grossIncome * (taxRate / 100);
    const netIncome = grossIncome - taxAmount;
    return {
      privateCount: sessionsForGroup.filter((s) => s.type === "private").length,
      groupCount: sessionsForGroup.filter((s) => s.type === "group").length,
      grossIncome,
      taxAmount,
      netIncome,
      breakdown,
    };
  };

  const roundMoney = <T extends { grossIncome: number; taxAmount: number; netIncome: number }>(v: T) => ({
    ...v,
    grossIncome: Math.round(v.grossIncome),
    taxAmount: Math.round(v.taxAmount),
    netIncome: Math.round(v.netIncome),
  });

  const membersMap: Record<number, typeof membersTable.$inferSelect> = {};
  for (const m of members) membersMap[m.id] = m;

  const overall = buildBreakdown(sessions);

  // 센터별 그룹화: 세션에 직접 지정된 센터가 우선, 없으면 회원의 소속 센터, 둘 다 없으면 "미지정"
  const centerGroups: Record<string, Session[]> = {};
  for (const s of sessions) {
    const center = s.center || (s.memberId ? membersMap[s.memberId]?.center : null) || "미지정";
    if (!centerGroups[center]) centerGroups[center] = [];
    centerGroups[center].push(s);
  }
  const byCenter = Object.entries(centerGroups)
    .map(([center, sessionsForCenter]) => roundMoney({ center, ...buildBreakdown(sessionsForCenter) }))
    .sort((a, b) => b.grossIncome - a.grossIncome);

  res.json({
    year,
    month,
    ...roundMoney(overall),
    taxRate,
    byCenter,
  });
});

export default router;
