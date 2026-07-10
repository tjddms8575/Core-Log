import React, { useEffect, useRef, useState } from 'react';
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
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import {
  useCreateBodyAssessment,
  getListBodyAssessmentsQueryKey,
  getGetMemberQueryKey,
  getListMembersQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Upload, X, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import {
  ASSESSMENT_VIEWS,
  ASSESSMENT_VIEW_LABEL,
  ASSESSMENT_LEVELS,
  STATIC_ASSESSMENT_ITEMS,
  COMMON_CONDITION_SUGGESTIONS,
  type AssessmentView,
  type AssessmentLevel,
  type StaticAssessmentEntry,
} from '@/lib/staticAssessmentItems';

interface BodyAssessmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: number;
  memberConditions: string[];
}

interface PhotoState {
  file: File | null;
  preview: string | null;
  uploading: boolean;
  objectPath: string | null;
}

const emptyPhoto = (): PhotoState => ({
  file: null, preview: null, uploading: false, objectPath: null,
});

const todayStr = () => format(new Date(), 'yyyy-MM-dd');

const buildInitialAssessment = (): Record<AssessmentView, Record<string, { level: AssessmentLevel; memo: string }>> => {
  const result = {} as Record<AssessmentView, Record<string, { level: AssessmentLevel; memo: string }>>;
  for (const view of ASSESSMENT_VIEWS) {
    result[view] = {};
    for (const item of STATIC_ASSESSMENT_ITEMS[view]) {
      result[view][item.key] = { level: '정상', memo: '' };
    }
  }
  return result;
};

/** 사진을 스토리지에 업로드하고 objectPath 반환 */
async function uploadPhoto(file: File, basePath: string): Promise<string> {
  const urlRes = await fetch(`${basePath}/storage/uploads/request-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type || 'image/jpeg' }),
  });
  if (!urlRes.ok) throw new Error('업로드 URL 요청 실패');
  const { uploadURL, objectPath } = await urlRes.json();

  const putRes = await fetch(uploadURL, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type || 'image/jpeg' },
  });
  if (!putRes.ok) throw new Error('사진 업로드 실패');
  return objectPath as string;
}

export function BodyAssessmentFormDialog({
  open, onOpenChange, memberId, memberConditions,
}: BodyAssessmentFormDialogProps) {
  const queryClient = useQueryClient();
  const createMutation = useCreateBodyAssessment();

  const [assessmentDate, setAssessmentDate] = useState(todayStr());
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<Record<AssessmentView, PhotoState>>({
    front: emptyPhoto(), side: emptyPhoto(), back: emptyPhoto(),
  });
  const [assessment, setAssessment] = useState(buildInitialAssessment());
  const [conditions, setConditions] = useState<string[]>([]);
  const [conditionInput, setConditionInput] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const inputRefs = {
    front: useRef<HTMLInputElement>(null),
    side: useRef<HTMLInputElement>(null),
    back: useRef<HTMLInputElement>(null),
  };

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '') + '/api';

  useEffect(() => {
    if (open) setConditions(memberConditions ?? []);
  }, [open, memberConditions]);

  const resetState = () => {
    Object.values(photos).forEach(p => { if (p.preview) URL.revokeObjectURL(p.preview); });
    setPhotos({ front: emptyPhoto(), side: emptyPhoto(), back: emptyPhoto() });
    setAssessmentDate(todayStr());
    setNotes('');
    setAssessment(buildInitialAssessment());
    setConditions(memberConditions ?? []);
    setConditionInput('');
    setError('');
  };

  const handleClose = () => {
    if (saving) return;
    resetState();
    onOpenChange(false);
  };

  const handleFileSelect = async (view: AssessmentView, file: File) => {
    const preview = URL.createObjectURL(file);
    setPhotos(prev => ({ ...prev, [view]: { file, preview, uploading: true, objectPath: null } }));
    try {
      const objectPath = await uploadPhoto(file, basePath);
      setPhotos(prev => ({ ...prev, [view]: { file, preview, uploading: false, objectPath } }));
    } catch {
      setPhotos(prev => ({ ...prev, [view]: emptyPhoto() }));
      setError('사진 업로드에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const handleInputChange = (view: AssessmentView) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(view, file);
    e.target.value = '';
  };

  const removePhoto = (view: AssessmentView) => {
    const p = photos[view];
    if (p.preview) URL.revokeObjectURL(p.preview);
    setPhotos(prev => ({ ...prev, [view]: emptyPhoto() }));
  };

  const setItemLevel = (view: AssessmentView, key: string, level: AssessmentLevel) => {
    setAssessment(prev => ({ ...prev, [view]: { ...prev[view], [key]: { ...prev[view][key], level } } }));
  };

  const setItemMemo = (view: AssessmentView, key: string, memo: string) => {
    setAssessment(prev => ({ ...prev, [view]: { ...prev[view], [key]: { ...prev[view][key], memo } } }));
  };

  const addCondition = (raw: string) => {
    const value = raw.trim();
    if (!value) return;
    setConditions(prev => (prev.includes(value) ? prev : [...prev, value]));
    setConditionInput('');
  };

  const removeCondition = (value: string) => {
    setConditions(prev => prev.filter(c => c !== value));
  };

  const handleConditionKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addCondition(conditionInput);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessmentDate) { setError('평가 날짜를 선택해주세요.'); return; }
    if (Object.values(photos).some(p => p.uploading)) {
      setError('사진 업로드 중입니다. 잠시 기다려주세요.');
      return;
    }
    setError('');
    setSaving(true);

    const servingBase = basePath + '/storage';
    const toUrl = (path: string | null) => (path ? `${servingBase}${path}` : undefined);

    const staticAssessment: StaticAssessmentEntry[] = [];
    for (const view of ASSESSMENT_VIEWS) {
      for (const item of STATIC_ASSESSMENT_ITEMS[view]) {
        const entry = assessment[view][item.key];
        staticAssessment.push({ view, key: item.key, level: entry.level, memo: entry.memo.trim() || undefined });
      }
    }

    try {
      await createMutation.mutateAsync({
        data: {
          memberId,
          assessmentDate,
          frontPhotoUrl: toUrl(photos.front.objectPath),
          sidePhotoUrl: toUrl(photos.side.objectPath),
          backPhotoUrl: toUrl(photos.back.objectPath),
          staticAssessment,
          conditions,
          notes: notes.trim() || undefined,
        },
      });

      // 금기 질환 태그를 회원 프로필에 병합하는 동기화는 서버(POST /body-assessments)가 원자적으로 처리하므로
      // 여기서는 회원/평가 목록 캐시만 갱신한다.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetMemberQueryKey(memberId) }),
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getListBodyAssessmentsQueryKey({ memberId }) }),
      ]);
      setSaving(false);
      resetState();
      onOpenChange(false);
    } catch {
      setError('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
      setSaving(false);
    }
  };

  const isUploading = Object.values(photos).some(p => p.uploading);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle>체형평가 추가</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
            {/* 날짜 */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-date">
                평가 날짜 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ba-date"
                type="date"
                value={assessmentDate}
                onChange={e => setAssessmentDate(e.target.value)}
                max={todayStr()}
                className="max-w-[180px]"
              />
            </div>

            {/* 사진 3컷 */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">사진 (정면·측면·후면)</Label>
              <div className="grid grid-cols-3 gap-3">
                {ASSESSMENT_VIEWS.map(view => {
                  const p = photos[view];
                  return (
                    <div key={view} className="space-y-1.5">
                      <p className="text-xs font-medium text-center">{ASSESSMENT_VIEW_LABEL[view]}</p>
                      {p.preview ? (
                        <div className="relative aspect-[3/4] rounded-xl overflow-hidden border bg-muted">
                          <img src={p.preview} alt={ASSESSMENT_VIEW_LABEL[view]} className="w-full h-full object-cover" />
                          {p.uploading && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <Loader2 className="w-6 h-6 text-white animate-spin" />
                            </div>
                          )}
                          {!p.uploading && (
                            <button
                              type="button"
                              onClick={() => removePhoto(view)}
                              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => inputRefs[view].current?.click()}
                          className="w-full aspect-[3/4] rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-1.5 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors bg-muted/20"
                        >
                          <div className="flex gap-2">
                            <Camera className="w-4 h-4" />
                            <Upload className="w-4 h-4" />
                          </div>
                          <span className="text-[11px]">사진 선택</span>
                        </button>
                      )}
                      <input
                        ref={inputRefs[view]}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleInputChange(view)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 정적평가 */}
            <div className="space-y-4">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">정적평가</Label>
              {ASSESSMENT_VIEWS.map(view => (
                <div key={view} className="rounded-lg border p-3.5 space-y-3">
                  <p className="text-sm font-semibold">{ASSESSMENT_VIEW_LABEL[view]}</p>
                  <div className="space-y-2.5">
                    {STATIC_ASSESSMENT_ITEMS[view].map(item => {
                      const entry = assessment[view][item.key];
                      return (
                        <div key={item.key} className="grid grid-cols-[1fr_110px] gap-2 items-start">
                          <div className="space-y-1">
                            <p className="text-sm">{item.label}</p>
                            {entry.level !== '정상' && (
                              <Input
                                value={entry.memo}
                                onChange={e => setItemMemo(view, item.key, e.target.value)}
                                placeholder="메모 (선택)"
                                className="h-7 text-xs"
                              />
                            )}
                          </div>
                          <Select value={entry.level} onValueChange={(v) => setItemLevel(view, item.key, v as AssessmentLevel)}>
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {ASSESSMENT_LEVELS.map(level => (
                                <SelectItem key={level} value={level} className="text-xs">{level}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* 금기 질환 태그 */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-conditions">금기 질환 태그</Label>
              <p className="text-xs text-muted-foreground">
                여기서 추가한 태그는 회원 프로필에 저장되어 시퀀스 편집 시 "금기 질환" 필터와 연동됩니다.
              </p>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {conditions.map(c => (
                  <Badge key={c} variant="secondary" className="gap-1 font-normal">
                    {c}
                    <button type="button" onClick={() => removeCondition(c)} className="hover:text-destructive">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
              <Input
                id="ba-conditions"
                value={conditionInput}
                onChange={e => setConditionInput(e.target.value)}
                onKeyDown={handleConditionKeyDown}
                onBlur={() => addCondition(conditionInput)}
                placeholder="입력 후 Enter로 추가 (예: 허리디스크)"
              />
              <div className="flex flex-wrap gap-1.5 pt-1">
                {COMMON_CONDITION_SUGGESTIONS.filter(s => !conditions.includes(s)).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => addCondition(s)}
                    className="text-xs px-2 py-0.5 rounded-full border border-dashed text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                  >
                    + {s}
                  </button>
                ))}
              </div>
            </div>

            {/* 메모 */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-notes">종합 메모</Label>
              <Textarea
                id="ba-notes"
                rows={3}
                placeholder="체형평가 종합 메모를 입력하세요..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className="resize-none text-sm"
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          <DialogFooter className="px-6 py-4 border-t shrink-0 gap-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={saving}>
              취소
            </Button>
            <Button type="submit" disabled={saving || isUploading} className="min-w-[80px]">
              {saving || isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : '저장'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
