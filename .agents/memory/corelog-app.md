---
name: CoreLog (코어로그)
description: Pilates instructor management app — stack, schema, and key decisions
---

**Stack**: React+Vite frontend (artifacts/corelog), Express API (artifacts/api-server), PostgreSQL via Drizzle ORM (lib/db)

**DB Tables**: members, sessions, sequences, soap_notes, body_assessments, pay_settings, instructor_profile, career_history, workshops

**Key design decisions:**
- All UI text is Korean; Pretendard font; sage green / warm beige palette
- Session type: "private" | "group" (text column, no DB enum)
- Session status: "scheduled" | "completed" | "noshow" | "cancelled" (text column)
- exercises stored as JSONB in sequences table
- conditions stored as text[] on members table
- sequences have category (classic/modern/rehab), tags[], contraindications[]
- sessions have feedbackText (for STT) and isDeducted (server-managed only, not client-writable)
- Pay calculation done at query time in dashboard route, not stored
- 3.3% freelancer tax auto-deducted in pay calculator

**Auto-deduction rule**: PATCH /sessions/:id wraps status change in a DB transaction; when status→completed and !isDeducted, decrements member remainingSessions and sets isDeducted=true. Revert from completed restores count. isDeducted is NEVER accepted from client payload (removed from destructuring).

**Why:** Korean-only Pilates instructor tool; no auth (single instructor); safety alert uses member.conditions vs sequence.contraindications displayed informally in UI

**Portfolio/Resume**: singleton profile via singletonKey unique constraint + INSERT ON CONFLICT DO UPDATE; career_history and workshops tables for timeline
