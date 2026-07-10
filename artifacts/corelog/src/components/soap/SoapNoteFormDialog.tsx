import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
  useCreateSoapNote,
  useUpdateSoapNote,
  getListSoapNotesQueryKey,
} from '@workspace/api-client-react';
import type { SoapNote } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Dumbbell, X } from 'lucide-react';
import { format } from 'date-fns';
import {
  CLASSIC_EQUIPMENT_LIST,
  CLASSIC_EXERCISES,
  MODERN_METHOD_LABEL,
  type ClassicEquipment,
  type SoapNoteExercise,
} from '@/lib/classicExercises';

interface SoapNoteFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: number;
  /** 전달 시 수정 모드 */
  note?: SoapNote;
}

interface FormState {
  sessionDate: string;
  sessionTime: string;
  memo: string;
  exercisesDone: SoapNoteExercise[];
}

const todayStr = () => format(new Date(), 'yyyy-MM-dd');

const EMPTY: FormState = {
  sessionDate: todayStr(),
  sessionTime: '',
  memo: '',
  exercisesDone: [],
};

// ─── 클래식 운동 선택기: 매트/리포머/캐딜락/체어/바렐 탭 + 클릭으로 토글 ───────────
function ClassicExercisePicker({
  selected,
  onChange,
}: {
  selected: SoapNoteExercise[];
  onChange: (next: SoapNoteExercise[]) => void;
}) {
  const [activeEquipment, setActiveEquipment] = useState<ClassicEquipment>('매트');

  const isSelected = (equipment: string, name: string) =>
    selected.some((ex) => ex.equipment === equipment && ex.name === name);

  const toggle = (equipment: ClassicEquipment, name: string) => {
    if (isSelected(equipment, name)) {
      onChange(selected.filter((ex) => !(ex.equipment === equipment && ex.name === name)));
    } else {
      onChange([...selected, { equipment, name }]);
    }
  };

  const countFor = (equipment: ClassicEquipment) =>
    selected.filter((ex) => ex.equipment === equipment).length;

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5 flex-wrap">
        {CLASSIC_EQUIPMENT_LIST.map((eq) => {
          const count = countFor(eq);
          return (
            <button
              key={eq}
              type="button"
              onClick={() => setActiveEquipment(eq)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all
                ${activeEquipment === eq
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'border-border text-muted-foreground hover:border-primary/40'
                }`}
            >
              {eq}
              {count > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[10px]
                    ${activeEquipment === eq ? 'bg-primary-foreground/25 text-primary-foreground' : 'bg-primary/10 text-primary'}`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-3 bg-muted/30 rounded-lg border">
        {CLASSIC_EXERCISES[activeEquipment].map((name) => {
          const active = isSelected(activeEquipment, name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => toggle(activeEquipment, name)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-all text-left
                ${active
                  ? 'bg-primary/10 border-primary/50 text-primary'
                  : 'bg-background border-border text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <p className="text-xs text-muted-foreground">총 {selected.length}개 운동 선택됨</p>
      )}
    </div>
  );
}

// ─── 모던 운동 입력: 고정 목록이 없어 자유 입력으로 이름을 태그처럼 추가/삭제 ───────
function ModernExerciseInput({
  selected,
  onChange,
}: {
  selected: SoapNoteExercise[];
  onChange: (next: SoapNoteExercise[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const addExercise = () => {
    const name = draft.trim();
    if (!name) return;
    if (selected.some((ex) => ex.name === name)) {
      setDraft('');
      return;
    }
    onChange([...selected, { equipment: MODERN_METHOD_LABEL, name }]);
    setDraft('');
  };

  const remove = (name: string) => {
    onChange(selected.filter((ex) => ex.name !== name));
  };

  return (
    <div className="space-y-2">
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addExercise();
          }
        }}
        onBlur={addExercise}
        placeholder="운동 이름을 입력 후 Enter (예: 스쿼트, 런지, 힙 힌지...)"
        className="h-9"
      />
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-3 bg-muted/30 rounded-lg border">
          {selected.map((ex) => (
            <span
              key={ex.name}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-primary/10 border border-primary/50 text-primary"
            >
              {ex.name}
              <button
                type="button"
                onClick={() => remove(ex.name)}
                className="hover:text-destructive"
                aria-label={`${ex.name} 삭제`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {selected.length > 0 && (
        <p className="text-xs text-muted-foreground">총 {selected.length}개 운동 기록됨</p>
      )}
    </div>
  );
}

export function SoapNoteFormDialog({ open, onOpenChange, memberId, note }: SoapNoteFormDialogProps) {
  const isEdit = !!note;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState('');
  const [method, setMethod] = useState<'classic' | 'modern'>('classic');

  const createMutation = useCreateSoapNote();
  const updateMutation = useUpdateSoapNote();
  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      if (note) {
        const exercisesDone = note.exercisesDone ?? [];
        setForm({
          sessionDate: note.sessionDate?.slice(0, 10) ?? todayStr(),
          sessionTime: note.sessionTime ?? '',
          memo: note.memo ?? '',
          exercisesDone,
        });
        // 기존 기록이 모던 운동으로만 이루어져 있으면 모던 탭을 기본으로 보여줌
        const hasModern = exercisesDone.some((ex) => ex.equipment === MODERN_METHOD_LABEL);
        const hasClassic = exercisesDone.some((ex) => ex.equipment !== MODERN_METHOD_LABEL);
        setMethod(hasModern && !hasClassic ? 'modern' : 'classic');
      } else {
        setForm({ ...EMPTY, sessionDate: todayStr() });
        setMethod('classic');
      }
      setError('');
    }
  }, [open, note]);

  const set = (field: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sessionDate) { setError('운동 날짜를 선택해주세요.'); return; }
    setError('');

    const payload = {
      sessionDate: form.sessionDate,
      sessionTime: form.sessionTime.trim() || (isEdit ? null : undefined),
      memo: form.memo.trim() || (isEdit ? null : undefined),
      exercisesDone: form.exercisesDone,
    };

    try {
      if (isEdit && note) {
        await updateMutation.mutateAsync({ id: note.id, data: payload });
      } else {
        await createMutation.mutateAsync({ data: { memberId, ...payload } });
      }
      await queryClient.invalidateQueries({ queryKey: getListSoapNotesQueryKey({ memberId }) });
      onOpenChange(false);
    } catch {
      setError('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!isPending) onOpenChange(v); }}>
      <DialogContent className="max-w-2xl max-h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle>{isEdit ? '기록 수정' : '새 기록 작성'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
            {/* 운동 날짜 & 시간 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="sn-date">
                  운동 날짜 <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sn-date"
                  type="date"
                  value={form.sessionDate}
                  onChange={set('sessionDate')}
                  max={todayStr()}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sn-time">운동 시간</Label>
                <Input
                  id="sn-time"
                  type="time"
                  value={form.sessionTime}
                  onChange={set('sessionTime')}
                />
              </div>
            </div>

            {/* 진행한 운동 — 클래식은 표준 목록에서 클릭으로 선택, 모던은 자유 입력으로 이름 기록 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-muted-foreground" />
                  진행한 운동
                </Label>
                <div className="flex gap-1 p-0.5 bg-muted rounded-lg">
                  {(['classic', 'modern'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                        method === m ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground'
                      }`}
                    >
                      {m === 'classic' ? '클래식' : '모던'}
                    </button>
                  ))}
                </div>
              </div>
              {method === 'classic' ? (
                <ClassicExercisePicker
                  selected={form.exercisesDone.filter((ex) => ex.equipment !== MODERN_METHOD_LABEL)}
                  onChange={(nextClassic) =>
                    setForm((prev) => ({
                      ...prev,
                      exercisesDone: [
                        ...prev.exercisesDone.filter((ex) => ex.equipment === MODERN_METHOD_LABEL),
                        ...nextClassic,
                      ],
                    }))
                  }
                />
              ) : (
                <ModernExerciseInput
                  selected={form.exercisesDone.filter((ex) => ex.equipment === MODERN_METHOD_LABEL)}
                  onChange={(nextModern) =>
                    setForm((prev) => ({
                      ...prev,
                      exercisesDone: [
                        ...prev.exercisesDone.filter((ex) => ex.equipment !== MODERN_METHOD_LABEL),
                        ...nextModern,
                      ],
                    }))
                  }
                />
              )}
            </div>

            {/* 자유 메모 — 강사마다 자유롭게 작성 */}
            <div className="space-y-1.5">
              <Label htmlFor="sn-memo">평가 및 회원 특이사항 (자유 메모)</Label>
              <Textarea
                id="sn-memo"
                rows={8}
                placeholder="정해진 형식 없이, 회원 상태에 대한 평가나 특이사항을 자유롭게 기록하세요."
                value={form.memo}
                onChange={set('memo')}
                className="resize-none text-sm"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter className="px-6 py-4 border-t shrink-0 gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              취소
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[80px]">
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : isEdit ? '저장' : '등록'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
