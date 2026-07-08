import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

// ── Input constraints ─────────────────────────────────────────────────────────
const MAX_NOTES_LEN = 1000;
const MAX_NAME_LEN = 50;
const MAX_CONDITION_LEN = 50;
const MAX_CONDITIONS = 20;
const MAX_MUSCLES = 20;
const VALID_CATEGORIES = new Set(["classic", "modern", "rehab"]);
const VALID_SESSION_TYPES = new Set(["individual", "group"]);

function truncate(s: unknown, max: number): string {
  if (typeof s !== "string") return "";
  return s.slice(0, max);
}

// ── Output coercion ───────────────────────────────────────────────────────────
interface RawExercise {
  name?: unknown;
  reps?: unknown;
  sets?: unknown;
  duration?: unknown;
  isApparatus?: unknown;
  tip?: unknown;
}

function coerceExercise(raw: unknown): { name: string; reps: number | null; sets: number | null; duration: number | null; isApparatus: boolean; tip: string } | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as RawExercise;
  const name = truncate(e.name, 60);
  if (!name) return null;
  return {
    name,
    reps: typeof e.reps === "number" ? Math.min(Math.max(0, Math.round(e.reps)), 200) : null,
    sets: typeof e.sets === "number" ? Math.min(Math.max(0, Math.round(e.sets)), 20) : null,
    duration: typeof e.duration === "number" ? Math.min(Math.max(0, Math.round(e.duration)), 600) : null,
    isApparatus: e.isApparatus === true,
    tip: truncate(e.tip, 200),
  };
}

function coerceExerciseList(raw: unknown): ReturnType<typeof coerceExercise>[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 10)
    .map(coerceExercise)
    .filter((e): e is NonNullable<ReturnType<typeof coerceExercise>> => e !== null);
}

/**
 * POST /api/ai/recommend
 */
router.post("/ai/recommend", async (req, res) => {
  try {
    // ── Input validation & sanitisation ──────────────────────────────────────
    const body = req.body as Record<string, unknown>;

    const memberName = truncate(body.memberName, MAX_NAME_LEN) || "회원";

    const rawConditions = Array.isArray(body.conditions) ? body.conditions : [];
    const conditions = rawConditions
      .slice(0, MAX_CONDITIONS)
      .map((c) => truncate(c, MAX_CONDITION_LEN))
      .filter(Boolean);

    const bodyAssessmentNotes = truncate(body.bodyAssessmentNotes, MAX_NOTES_LEN);

    const rawCategory = typeof body.category === "string" ? body.category : "classic";
    const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "classic";

    const rawSessionType = typeof body.sessionType === "string" ? body.sessionType : "individual";
    const sessionType = VALID_SESSION_TYPES.has(rawSessionType) ? rawSessionType : "individual";

    const rawMuscles = Array.isArray(body.existingTargetMuscles) ? body.existingTargetMuscles : [];
    const existingTargetMuscles = rawMuscles
      .slice(0, MAX_MUSCLES)
      .map((m) => truncate(m, 30))
      .filter(Boolean);

    // ── Prompt ───────────────────────────────────────────────────────────────
    const categoryLabel: Record<string, string> = {
      classic: "클래식 필라테스",
      modern: "모던 필라테스",
      rehab: "재활 필라테스",
    };

    const systemPrompt = `당신은 10년 경력의 전문 필라테스 강사입니다.
회원의 체형 정보와 특이사항을 분석해 적합한 운동 시퀀스와 타겟 근육을 추천합니다.
초보 강사도 바로 활용할 수 있도록 구체적이고 실용적인 추천을 해주세요.
반드시 유효한 JSON 형식으로만 응답하세요. 다른 텍스트는 포함하지 마세요.`;

    const userPrompt = `다음 회원의 개인 레슨을 위한 운동 시퀀스를 추천해주세요.

회원 이름: ${memberName}
특이사항/질환: ${conditions.length > 0 ? conditions.join(", ") : "없음"}
체형 분석 메모: ${bodyAssessmentNotes || "없음"}
세션 유형: ${sessionType === "individual" ? "개인 레슨" : "그룹 레슨"}
운동 카테고리: ${categoryLabel[category] ?? category}
${existingTargetMuscles.length > 0 ? `현재 타겟 근육: ${existingTargetMuscles.join(", ")}` : ""}

응답 형식 (JSON만):
{
  "targetMuscles": ["근육명1", "근육명2"],
  "rationale": "추천 이유 2-3문장",
  "warmup": [{ "name": "운동명", "reps": 10, "sets": 2, "duration": 30, "isApparatus": false, "tip": "큐잉" }],
  "main": [{ "name": "운동명", "reps": 8, "sets": 3, "duration": 45, "isApparatus": true, "tip": "큐잉" }],
  "cooldown": [{ "name": "운동명", "reps": 5, "sets": 1, "duration": 60, "isApparatus": false, "tip": "큐잉" }]
}

규칙:
- targetMuscles: 한국어 3-6개
- warmup 3-4개, main 4-6개, cooldown 2-3개
- 특이사항/질환이 있으면 금기 동작 제외`;

    // ── OpenAI call ───────────────────────────────────────────────────────────
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4-mini",
      max_completion_tokens: 2048,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      console.error("AI response was not valid JSON:", raw.slice(0, 200));
      res.status(502).json({ error: "AI 응답 파싱 실패. 다시 시도해주세요." });
      return;
    }

    // ── Coerce & validate output ──────────────────────────────────────────────
    const rawMusclesOut = Array.isArray(parsed.targetMuscles) ? parsed.targetMuscles : [];
    const targetMuscles = rawMusclesOut
      .slice(0, 10)
      .map((m) => truncate(m, 30))
      .filter(Boolean);

    if (targetMuscles.length === 0) {
      res.status(502).json({ error: "AI가 타겟 근육을 반환하지 않았습니다. 다시 시도해주세요." });
      return;
    }

    res.json({
      targetMuscles,
      rationale: truncate(parsed.rationale, 500),
      warmup: coerceExerciseList(parsed.warmup),
      main: coerceExerciseList(parsed.main),
      cooldown: coerceExerciseList(parsed.cooldown),
    });
  } catch (err) {
    console.error("POST /api/ai/recommend error:", err);
    res.status(500).json({ error: "AI 추천 생성 실패. 잠시 후 다시 시도해주세요." });
  }
});

export default router;
