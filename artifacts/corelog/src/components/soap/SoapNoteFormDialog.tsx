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
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';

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
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  memo: string;
}

const todayStr = () => format(new Date(), 'yyyy-MM-dd');

const EMPTY: FormState = {
  sessionDate: todayStr(),
  sessionTime: '',
  subjective: '',
  objective: '',
  assessment: '',
  plan: '',
  memo: '',
};

const SOAP_FIELDS: { key: keyof Omit<FormState, 'sessionDate' | 'sessionTime' | 'memo'>; label: string; letter: string; color: string }[] = [
  { key: 'subjective',  label: '주관적 증상 (Subjective)',  letter: 'S', color: 'text-primary' },
  { key: 'objective',   label: '객관적 평가 (Objective)',    letter: 'O', color: 'text-primary' },
  { key: 'assessment',  label: '분석 (Assessment)',          letter: 'A', color: 'text-chart-2' },
  { key: 'plan',        label: '계획 (Plan)',                 letter: 'P', color: 'text-chart-2' },
];

export function SoapNoteFormDialog({ open, onOpenChange, memberId, note }: SoapNoteFormDialogProps) {
  const isEdit = !!note;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState('');

  const createMutation = useCreateSoapNote();
  const updateMutation = useUpdateSoapNote();
  const isPending = createMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (open) {
      if (note) {
        setForm({
          sessionDate: note.sessionDate?.slice(0, 10) ?? todayStr(),
          sessionTime: note.sessionTime ?? '',
          subjective: note.subjective ?? '',
          objective: note.objective ?? '',
          assessment: note.assessment ?? '',
          plan: note.plan ?? '',
          memo: note.memo ?? '',
        });
      } else {
        setForm({ ...EMPTY, sessionDate: todayStr() });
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
      subjective: form.subjective.trim() || undefined,
      objective: form.objective.trim() || undefined,
      assessment: form.assessment.trim() || undefined,
      plan: form.plan.trim() || undefined,
      memo: form.memo.trim() || (isEdit ? null : undefined),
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

            {/* S · O · A · P */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SOAP_FIELDS.map(({ key, label, letter, color }) => (
                <div key={key} className="space-y-1.5">
                  <Label htmlFor={`sn-${key}`} className={`flex items-center gap-1.5 ${color}`}>
                    <span className="w-5 h-5 rounded bg-muted flex items-center justify-center text-xs font-bold">
                      {letter}
                    </span>
                    {label}
                  </Label>
                  <Textarea
                    id={`sn-${key}`}
                    rows={4}
                    placeholder={`${label} 입력...`}
                    value={form[key]}
                    onChange={set(key)}
                    className="resize-none text-sm"
                  />
                </div>
              ))}
            </div>

            {/* 자유 메모 — 강사마다 자유롭게 작성 */}
            <div className="space-y-1.5">
              <Label htmlFor="sn-memo">평가 및 회원 특이사항 (자유 메모)</Label>
              <Textarea
                id="sn-memo"
                rows={5}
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
