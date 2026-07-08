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
- sequences have category (classic/modern/rehab), sessionType (individual/group), tags[], contraindications[]
- sessions have feedbackText (for STT) and isDeducted (server-managed only, not client-writable)
- workshops have photoUrls text[] (base64), canvasData text (canvas PNG data URL), updatedAt
- Pay calculation done at query time in dashboard route, not stored
- 3.3% freelancer tax auto-deducted in pay calculator

**Auto-deduction rule**: PATCH /sessions/:id wraps status change in a DB transaction; when status→completed and !isDeducted, decrements member remainingSessions and sets isDeducted=true. Revert from completed restores count. isDeducted is NEVER accepted from client payload.

**Spring settings**: Each exercise in JSONB has isApparatus bool; springCount int; for modern category also springIntensity (light/medium/heavy) and springColor (red/blue/yellow/green/purple/orange). All stored in the exercises JSONB array — no schema change needed.

**Workshop photos/canvas**: stored as base64 data URLs in DB. Server enforces: max 20 photos, 5MB/photo, 3MB canvas data. Large base64 is a known tradeoff for self-contained single-instructor app; future migration to object storage is documented.

**Query invalidation**: Workshop mutations (create/delete in Workshops.tsx, update in WorkshopDetail.tsx) must invalidate getListWorkshopsQueryKey() via useQueryClient. The update hook handles this via queryClient.invalidateQueries.

**SessionType filter**: sequences.ts treats null DB value as 'individual' at filter time with `?? 'individual'` to match formatSequence defaults.

**Portfolio/Resume**: singleton profile via singletonKey unique constraint + INSERT ON CONFLICT DO UPDATE; career_history and workshops tables for timeline.

**Workshop page**: /workshops (list) and /workshops/:id (detail with DrawingCanvas HTML5 canvas, photo upload, notes, print). Uses /portfolio/workshops API routes.

**AI 운동 추천 기능**:
- POST /api/ai/recommend — OpenAI gpt-5.4-mini, response_format json_object
- 입력: memberName, conditions, bodyAssessmentNotes, category, sessionType, existingTargetMuscles
- 출력: { targetMuscles, rationale, warmup[], main[], cooldown[] }
- 입력 길이 제한(MAX_NOTES_LEN=1000, MAX_NAME_LEN=50) + 출력 coerceExercise 검증 적용
- 프론트: AiRecommendModal (artifacts/corelog/src/components/ai/AiRecommendModal.tsx)
- 진입점: SequenceDetail 헤더 "AI 추천" 버튼, MemberDetail 체형분석 탭 "AI 운동 추천" 버튼
- 적용 시 targetMuscles 병합 + 운동 3단계(warmup/main/cooldown) 기존 목록에 추가
- integrations-openai-ai-server lib 추가 (lib/integrations-openai-ai-server)

**Premium paywall (Whop)**:
- Free: 대시보드, 스케줄, 회원관리, 급여정산, 포트폴리오
- Premium ($33.33 one-time): 시퀀스, 워크샵노트, 이력서
- Whop company: biz_wXU3YbCZJhFrFm | plan: plan_Is7XVpry0rLNr | product: prod_1TccMNW3p3raR
- whopClient.ts in artifacts/api-server/src/ fetches API key via Replit connector proxy
- premiumUnlocked boolean + whopMembershipId stored in instructor_profile table
- Routes: GET /api/whop/access, POST /api/whop/checkout (creates checkout config), POST /api/whop/verify (server-verifies payment via Whop payments list)
- PremiumProvider wraps whole app; PremiumGate wraps each premium page; Shell shows lock icon on locked nav items
- /payment-success page: retries verify up to 5x with 2s delay (Whop webhook latency)
