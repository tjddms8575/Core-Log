import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useCreateMember, useUpdateMember, getListMembersQueryKey, getGetMemberQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import type { Member } from '@workspace/api-client-react';
import { Loader2, X } from 'lucide-react';

interface MemberFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 전달 시 수정 모드, 없으면 등록 모드 */
  member?: Member;
}

interface FormState {
  name: string;
  phone: string;
  age: string;          // UI용 나이 — birthdate로 변환
  gender: string;
  center: string;
  totalSessions: string;
  notes: string;
  conditionInput: string;
  conditions: string[];
}

interface FieldErrors {
  name?: string;
  age?: string;
  totalSessions?: string;
}

const EMPTY: FormState = {
  name: '',
  phone: '',
  age: '',
  gender: '',
  center: '',
  totalSessions: '',
  notes: '',
  conditionInput: '',
  conditions: [],
};

/** birthdate(YYYY-MM-DD or YYYY) → 나이 */
function birthdateToAge(birthdate?: string | null): string {
  if (!birthdate) return '';
  const year = parseInt(birthdate.slice(0, 4), 10);
  if (isNaN(year)) return '';
  return String(new Date().getFullYear() - year);
}

/** 나이(숫자) → birthdate(YYYY-01-01) */
function ageToBirthdate(age: string): string | undefined {
  const n = parseInt(age, 10);
  if (isNaN(n) || n <= 0) return undefined;
  return `${new Date().getFullYear() - n}-01-01`;
}

export function MemberFormDialog({ open, onOpenChange, member }: MemberFormDialogProps) {
  const isEdit = !!member;
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormState>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');

  const createMutation = useCreateMember();
  const updateMutation = useUpdateMember();
  const isPending = createMutation.isPending || updateMutation.isPending;

  // 수정 모드일 때 기존 값 채우기
  useEffect(() => {
    if (open) {
      if (member) {
        setForm({
          name: member.name ?? '',
          phone: member.phone ?? '',
          age: birthdateToAge(member.birthdate),
          gender: member.gender ?? '',
          center: member.center ?? '',
          totalSessions: member.totalSessions != null ? String(member.totalSessions) : '',
          notes: member.notes ?? '',
          conditionInput: '',
          conditions: member.conditions ?? [],
        });
      } else {
        setForm(EMPTY);
      }
      setError('');
      setFieldErrors({});
    }
  }, [open, member]);

  const set = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const addCondition = () => {
    const val = form.conditionInput.trim();
    if (!val || form.conditions.includes(val)) return;
    setForm(prev => ({ ...prev, conditions: [...prev.conditions, val], conditionInput: '' }));
  };

  const removeCondition = (tag: string) =>
    setForm(prev => ({ ...prev, conditions: prev.conditions.filter(c => c !== tag) }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // 필드별 유효성 검사
    const errs: FieldErrors = {};
    if (!form.name.trim()) errs.name = '이름을 입력해주세요.';
    if (form.age) {
      const a = parseInt(form.age, 10);
      if (isNaN(a) || a < 1 || a > 120) errs.age = '1~120 사이의 나이를 입력하세요.';
    }
    if (form.totalSessions) {
      const s = parseInt(form.totalSessions, 10);
      if (isNaN(s) || s < 0) errs.totalSessions = '0 이상의 숫자를 입력하세요.';
    }
    if (Object.keys(errs).length > 0) { setFieldErrors(errs); return; }
    setFieldErrors({});

    const totalSessions = form.totalSessions ? parseInt(form.totalSessions, 10) : 0;
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim() || undefined,
      birthdate: ageToBirthdate(form.age),
      gender: form.gender || undefined,
      center: isEdit ? (form.center.trim() || null) : (form.center.trim() || undefined),
      totalSessions,
      remainingSessions: isEdit ? undefined : totalSessions, // 등록 시 잔여=전체
      notes: form.notes.trim() || undefined,
      conditions: form.conditions,
    };

    try {
      if (isEdit && member) {
        await updateMutation.mutateAsync({ id: member.id, data: payload });
        await queryClient.invalidateQueries({ queryKey: getGetMemberQueryKey(member.id) });
      } else {
        await createMutation.mutateAsync({ data: { ...payload, name: payload.name } });
      }
      await queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
      onOpenChange(false);
    } catch {
      setError('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={v => { if (!isPending) onOpenChange(v); }}>
      <DialogContent className="max-w-lg max-h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle>{isEdit ? '회원 정보 수정' : '새 회원 등록'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
            {/* 이름 */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-name">
                이름 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="mf-name"
                placeholder="예) 김필라"
                value={form.name}
                onChange={set('name')}
                autoFocus
                className={fieldErrors.name ? 'border-destructive' : ''}
              />
              {fieldErrors.name && (
                <p className="text-xs text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            {/* 나이 + 성별 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="mf-age">나이</Label>
                <div className="relative">
                  <Input
                    id="mf-age"
                    type="number"
                    min={1}
                    max={120}
                    placeholder="예) 35"
                    value={form.age}
                    onChange={set('age')}
                    className={`pr-7 ${fieldErrors.age ? 'border-destructive' : ''}`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                    세
                  </span>
                </div>
                {fieldErrors.age && (
                  <p className="text-xs text-destructive">{fieldErrors.age}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>성별</Label>
                <Select value={form.gender} onValueChange={v => setForm(p => ({ ...p, gender: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="여성">여성</SelectItem>
                    <SelectItem value="남성">남성</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 연락처 */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-phone">연락처</Label>
              <Input
                id="mf-phone"
                type="tel"
                placeholder="예) 010-1234-5678"
                value={form.phone}
                onChange={set('phone')}
              />
            </div>

            {/* 소속 센터 */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-center">소속 센터</Label>
              <Input
                id="mf-center"
                placeholder="예) 강남센터, 홍대점..."
                value={form.center}
                onChange={set('center')}
              />
              <p className="text-xs text-muted-foreground">
                여러 센터에서 활동 중이라면 회원이 다니는 센터를 기록해두세요.
              </p>
            </div>

            {/* 운동세션 */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-sessions">운동세션 (등록 횟수)</Label>
              <div className="relative">
                <Input
                  id="mf-sessions"
                  type="number"
                  min={0}
                  placeholder="예) 10"
                  value={form.totalSessions}
                  onChange={set('totalSessions')}
                  className="pr-7"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                  회
                </span>
              </div>
              {fieldErrors.totalSessions && (
                <p className="text-xs text-destructive">{fieldErrors.totalSessions}</p>
              )}
              {!isEdit && !fieldErrors.totalSessions && (
                <p className="text-xs text-muted-foreground">등록 시 잔여 세션도 동일하게 설정됩니다.</p>
              )}
            </div>

            {/* 특이사항 태그 */}
            <div className="space-y-1.5">
              <Label>특이사항 태그</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="예) 허리디스크, 임산부, 오십견..."
                  value={form.conditionInput}
                  onChange={set('conditionInput')}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCondition(); } }}
                />
                <Button type="button" variant="outline" onClick={addCondition} className="shrink-0">
                  추가
                </Button>
              </div>
              {form.conditions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {form.conditions.map(tag => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeCondition(tag)}
                        className="hover:text-destructive transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 메모 */}
            <div className="space-y-1.5">
              <Label htmlFor="mf-notes">메모 (자유 입력)</Label>
              <Textarea
                id="mf-notes"
                placeholder="회원에 대한 추가 메모를 자유롭게 입력하세요."
                rows={3}
                value={form.notes}
                onChange={set('notes')}
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter className="px-6 py-4 border-t shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              취소
            </Button>
            <Button type="submit" disabled={isPending} className="min-w-[80px]">
              {isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isEdit ? '저장' : '등록'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
