import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Sparkles,
  Loader2,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  Brain,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AiExercise {
  name: string;
  reps: number;
  sets: number;
  duration: number;
  isApparatus: boolean;
  tip?: string;
}

export interface AiRecommendResult {
  targetMuscles: string[];
  rationale: string;
  warmup: AiExercise[];
  main: AiExercise[];
  cooldown: AiExercise[];
}

interface AiRecommendModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 회원 정보 (선택) */
  memberName?: string;
  conditions?: string[];
  bodyAssessmentNotes?: string;
  /** 현재 시퀀스 컨텍스트 */
  category?: string;
  sessionType?: string;
  existingTargetMuscles?: string[];
  /** 결과 적용 콜백 */
  onApply: (result: AiRecommendResult) => void;
}

const PHASE_LABELS: Record<string, string> = {
  warmup: '준비 운동',
  main: '본 운동',
  cooldown: '마무리',
};

const PHASE_COLORS: Record<string, string> = {
  warmup: 'text-emerald-600 dark:text-emerald-400',
  main: 'text-primary',
  cooldown: 'text-sky-600 dark:text-sky-400',
};

function ExerciseCard({ ex, tip }: { ex: AiExercise; tip?: string }) {
  return (
    <div className="flex items-start gap-3 p-3 bg-card border rounded-lg">
      <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
        <Dumbbell className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-sm">{ex.name}</p>
          {ex.isApparatus && (
            <Badge variant="outline" className="text-[10px] py-0 h-4">기구</Badge>
          )}
        </div>
        <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
          {ex.reps ? <span>{ex.reps}회</span> : null}
          {ex.sets ? <span>{ex.sets}세트</span> : null}
          {ex.duration ? <span>{ex.duration}초</span> : null}
        </div>
        {tip && (
          <p className="text-xs text-muted-foreground/80 mt-1 italic">💬 {tip}</p>
        )}
      </div>
    </div>
  );
}

export function AiRecommendModal({
  open,
  onOpenChange,
  memberName,
  conditions = [],
  bodyAssessmentNotes: initialNotes = '',
  category = 'classic',
  sessionType = 'individual',
  existingTargetMuscles = [],
  onApply,
}: AiRecommendModalProps) {
  const [step, setStep] = useState<'input' | 'loading' | 'result' | 'error'>('input');
  const [notes, setNotes] = useState(initialNotes);
  const [result, setResult] = useState<AiRecommendResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGenerate = async () => {
    setStep('loading');
    setErrorMsg('');
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/ai/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberName,
          conditions,
          bodyAssessmentNotes: notes,
          category,
          sessionType,
          existingTargetMuscles,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error((d as any).error || '추천 생성 실패');
      }
      const data: AiRecommendResult = await res.json();
      setResult(data);
      setStep('result');
    } catch (err: any) {
      setErrorMsg(err.message);
      setStep('error');
    }
  };

  const handleApply = () => {
    if (result) {
      onApply(result);
      onOpenChange(false);
      reset();
    }
  };

  const reset = () => {
    setStep('input');
    setResult(null);
    setErrorMsg('');
    setNotes(initialNotes);
  };

  const handleClose = (v: boolean) => {
    if (!v) reset();
    onOpenChange(v);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-br from-violet-600 to-primary px-6 py-5 text-white rounded-t-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white text-lg">
              <Sparkles className="w-5 h-5" />
              AI 운동 추천
            </DialogTitle>
          </DialogHeader>
          {memberName && (
            <p className="text-white/70 text-sm mt-1">
              {memberName}님 맞춤 시퀀스 생성
            </p>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* ── INPUT STEP ── */}
          {step === 'input' && (
            <>
              {/* Member info chips */}
              {(memberName || conditions.length > 0) && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">회원 정보</p>
                  <div className="flex flex-wrap gap-1.5">
                    {memberName && (
                      <Badge variant="secondary">{memberName}</Badge>
                    )}
                    {conditions.map((c) => (
                      <Badge key={c} variant="outline" className="text-amber-600 border-amber-300 bg-amber-50 dark:bg-amber-950/20">{c}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Body assessment notes */}
              <div className="space-y-2">
                <label className="text-sm font-semibold flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-primary" />
                  체형 분석 메모
                  <span className="font-normal text-muted-foreground text-xs">(선택)</span>
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="예) 골반 좌측 전방경사, 흉추 후만 심함, 어깨 우측이 높음, 햄스트링 경직..."
                  className="min-h-[100px] text-sm resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  체형 특징을 자유롭게 입력하면 더 정확한 운동을 추천합니다.
                </p>
              </div>

              {/* Context badges */}
              <div className="flex gap-2 flex-wrap text-xs">
                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">
                  {category === 'classic' ? '클래식' : category === 'modern' ? '모던' : '재활'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground font-medium">
                  {sessionType === 'individual' ? '개인 레슨' : '그룹'}
                </span>
              </div>

              <Button className="w-full gap-2 h-11" onClick={handleGenerate}>
                <Sparkles className="w-4 h-4" />
                AI 추천 받기
              </Button>
            </>
          )}

          {/* ── LOADING ── */}
          {step === 'loading' && (
            <div className="py-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <div>
                <p className="font-semibold">AI가 분석 중입니다...</p>
                <p className="text-sm text-muted-foreground mt-1">
                  체형 정보를 바탕으로 맞춤 운동을 구성하고 있어요
                </p>
              </div>
            </div>
          )}

          {/* ── RESULT ── */}
          {step === 'result' && result && (
            <>
              {/* Target muscles */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">추천 타겟 근육</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.targetMuscles.map((m) => (
                    <Badge key={m} className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Rationale */}
              {result.rationale && (
                <div className="p-4 rounded-xl bg-violet-50 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800">
                  <p className="text-xs font-semibold text-violet-700 dark:text-violet-400 mb-1 flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5" />
                    AI 분석
                  </p>
                  <p className="text-sm text-violet-900 dark:text-violet-200 leading-relaxed">{result.rationale}</p>
                </div>
              )}

              {/* Exercise phases */}
              {(['warmup', 'main', 'cooldown'] as const).map((phase) => {
                const exList = result[phase];
                if (!exList?.length) return null;
                return (
                  <div key={phase} className="space-y-2">
                    <p className={cn('text-xs font-bold uppercase tracking-wide', PHASE_COLORS[phase])}>
                      {PHASE_LABELS[phase]} ({exList.length}개)
                    </p>
                    <div className="space-y-1.5">
                      {exList.map((ex, i) => (
                        <ExerciseCard key={i} ex={ex} tip={ex.tip} />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Action buttons */}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1 gap-1.5" onClick={reset}>
                  <RotateCcw className="w-3.5 h-3.5" />
                  다시 생성
                </Button>
                <Button className="flex-1 gap-1.5" onClick={handleApply}>
                  <CheckCircle2 className="w-4 h-4" />
                  시퀀스에 적용
                </Button>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                기존 운동에 추가됩니다. 저장 전에 수정할 수 있어요.
              </p>
            </>
          )}

          {/* ── ERROR ── */}
          {step === 'error' && (
            <div className="py-8 text-center space-y-4">
              <p className="text-sm text-destructive">{errorMsg}</p>
              <Button variant="outline" onClick={reset} className="gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" />
                다시 시도
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
