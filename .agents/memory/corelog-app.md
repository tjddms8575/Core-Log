---
name: CoreLog (코어로그)
description: Pilates instructor management app — stack, schema, and key decisions
---

**Stack**: React+Vite frontend (artifacts/corelog), Express API (artifacts/api-server), PostgreSQL via Drizzle ORM (lib/db)

**DB Tables**: members, sessions, sequences, soap_notes, body_assessments, pay_settings

**Key design decisions:**
- All UI text is Korean; Pretendard font; sage green / warm teal palette
- Session type: "private" | "group" (text column, no DB enum)
- Session status: "scheduled" | "completed" | "noshow" | "cancelled" (text column)
- exercises stored as JSONB in sequences table
- conditions stored as text[] on members table
- Pay calculation done at query time in dashboard route, not stored
- 3.3% freelancer tax auto-deducted in pay calculator

**Why:** Korean-only Pilates instructor tool; no auth (single instructor); quick setup over strict DB constraints
