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

## HEIC image handling
iPhone photo uploads (.HEIC) are not directly readable by the image viewer tool. Convert first: `magick input.HEIC output.jpg` (ImageMagick's `magick`/`convert` binaries are available in the sandbox), then read the .jpg.
