---
name: CoreLog app
description: Pilates instructor management app (코어로그) — architecture notes and durable decisions
---

CoreLog (코어로그) is a full-stack Pilates instructor management app. Frontend: artifacts/corelog (React/Vite). Backend: artifacts/api-server (Express). DB: Drizzle schema in lib/db/src/schema. API contract: lib/api-spec/openapi.yaml, codegen'd via orval into lib/api-zod and lib/api-client-react.

## Schema change workflow
To add a field end-to-end: edit lib/db/src/schema/*.ts → `pnpm --filter @workspace/db push`; edit lib/api-spec/openapi.yaml → `pnpm --filter @workspace/api-spec codegen`; then manually update the route handler in artifacts/api-server/src/routes/*.ts (routes do NOT use drizzle-zod insert schemas — they manually destructure req.body and build the response object field-by-field, so every schema field must be added in three places: request destructure, insert/update values, and the formatNote-style response mapper).

## Classic Pilates exercise taxonomy
**Why:** The "클래식" (Classic) method has fixed canonical exercise sequences per apparatus (매트/리포머/캐딜락/체어/바렐), unlike the freeform user-authored sequences in the 시퀀스 라이브러리. Since no admin UI for managing controlled vocabularies exists yet, the master exercise list per equipment was hardcoded in `artifacts/corelog/src/lib/classicExercises.ts` (transcribed from an instructor-provided training manual) rather than stored in DB.
**How to apply:** If asked to edit/add Classic exercises, edit that file directly. If the user later asks for admin-editable exercise lists, localization, or analytics on exercise frequency, that's the trigger to migrate this to a DB table instead.

## Premium gating pattern (Whop one-time unlock)
**Why:** 워크샵/시퀀스/급여정산/이력서 are gated behind a single one-time Whop payment, stored as `instructor_profile.premium_unlocked` (single-instructor app, no multi-tenant auth). A prior scaffolding pass left this half-wired (middleware stub always calling `next()`, hardcoded `true` in the access endpoint, non-atomic singleton row lookup) — every new premium route must be checked against actual DB state, not assumed to inherit protection.
**How to apply:** Server: use `requirePremium` middleware (`artifacts/api-server/src/middleware/requirePremium.ts`) on every route serving premium data — check it actually queries `singleton_key='default'`, don't add a bare `.limit(1)` select. Read/create the singleton row only via the atomic `insert...onConflictDoUpdate` upsert (never `select` then conditionally `insert`, that races once a unique constraint exists). Client: `/api/whop/checkout` validates `redirectUrl` hostname against the request's own host to prevent open-redirect abuse — keep that check if touching checkout. Frontend gating lives in `PremiumContext` (fetches `/api/whop/access`) + `<PremiumGate>` wrapping routes in `App.tsx` + `premium: true` flags in `Shell.tsx` nav items — all three must be updated together when adding a new premium feature/page.

## HEIC image handling
iPhone photo uploads (.HEIC) are not directly readable by the image viewer tool. Convert first: `magick input.HEIC output.jpg` (ImageMagick's `magick`/`convert` binaries are available in the sandbox), then read the .jpg.
