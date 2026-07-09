import React, { useRef, useState } from 'react';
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
  useCreateBodyAssessment,
  getListBodyAssessmentsQueryKey,
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Upload, X, Loader2, ImageIcon } from 'lucide-react';
import { format } from 'date-fns';

interface BodyAssessmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: number;
}

type PhotoSlot = 'before' | 'after';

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

/** 사진을 스토리지에 업로드하고 objectPath 반환 */
async function uploadPhoto(file: File, basePath: string): Promise<string> {
  // 1단계: presigned URL 요청
  const urlRes = await fetch(`${basePath}/storage/uploads/request-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type || 'image/jpeg' }),
  });
  if (!urlRes.ok) throw new Error('업로드 URL 요청 실패');
  const { uploadURL, objectPath } = await urlRes.json();

  // 2단계: GCS에 직접 업로드
  const putRes = await fetch(uploadURL, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type || 'image/jpeg' },
  });
  if (!putRes.ok) throw new Error('사진 업로드 실패');
  return objectPath as string;
}

export function BodyAssessmentFormDialog({
  open, onOpenChange, memberId,
}: BodyAssessmentFormDialogProps) {
  const queryClient = useQueryClient();
  const createMutation = useCreateBodyAssessment();

  const [assessmentDate, setAssessmentDate] = useState(todayStr());
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<Record<PhotoSlot, PhotoState>>({
    before: emptyPhoto(),
    after: emptyPhoto(),
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);

  const basePath = import.meta.env.BASE_URL.replace(/\/$/, '') + '/api';

  const handleClose = () => {
    if (saving) return;
    // revoke preview URLs
    Object.values(photos).forEach(p => { if (p.preview) URL.revokeObjectURL(p.preview); });
    setPhotos({ before: emptyPhoto(), after: emptyPhoto() });
    setAssessmentDate(todayStr());
    setNotes('');
    setError('');
    onOpenChange(false);
  };

  const handleFileSelect = async (slot: PhotoSlot, file: File) => {
    const preview = URL.createObjectURL(file);
    setPhotos(prev => ({ ...prev, [slot]: { file, preview, uploading: true, objectPath: null } }));
    try {
      const objectPath = await uploadPhoto(file, basePath);
      setPhotos(prev => ({ ...prev, [slot]: { file, preview, uploading: false, objectPath } }));
    } catch {
      setPhotos(prev => ({ ...prev, [slot]: emptyPhoto() }));
      setError('사진 업로드에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const handleInputChange = (slot: PhotoSlot) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(slot, file);
    // reset input so same file can be selected again
    e.target.value = '';
  };

  const removePhoto = (slot: PhotoSlot) => {
    const p = photos[slot];
    if (p.preview) URL.revokeObjectURL(p.preview);
    setPhotos(prev => ({ ...prev, [slot]: emptyPhoto() }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessmentDate) { setError('분석 날짜를 선택해주세요.'); return; }
    if (photos.before.uploading || photos.after.uploading) {
      setError('사진 업로드 중입니다. 잠시 기다려주세요.');
      return;
    }
    setError('');
    setSaving(true);

    const servingBase = basePath + '/storage';
    const toUrl = (path: string | null) =>
      path ? `${servingBase}${path}` : undefined;

    try {
      await createMutation.mutateAsync({
        data: {
          memberId,
          assessmentDate,
          beforePhotoUrl: toUrl(photos.before.objectPath),
          afterPhotoUrl: toUrl(photos.after.objectPath),
          notes: notes.trim() || undefined,
        },
      });
      await queryClient.invalidateQueries({ queryKey: getListBodyAssessmentsQueryKey({ memberId }) });
      setSaving(false);
      // reset state before closing so handleClose guard doesn't block
      Object.values(photos).forEach(p => { if (p.preview) URL.revokeObjectURL(p.preview); });
      setPhotos({ before: emptyPhoto(), after: emptyPhoto() });
      setAssessmentDate(todayStr());
      setNotes('');
      setError('');
      onOpenChange(false);
    } catch {
      setError('저장 중 오류가 발생했습니다. 다시 시도해주세요.');
      setSaving(false);
    }
  };

  const isUploading = photos.before.uploading || photos.after.uploading;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90dvh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle>체형 분석 추가</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
            {/* 날짜 */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-date">
                분석 날짜 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ba-date"
                type="date"
                value={assessmentDate}
                onChange={e => setAssessmentDate(e.target.value)}
                max={todayStr()}
              />
            </div>

            {/* 사진 2장 */}
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-4">
              {(['before', 'after'] as PhotoSlot[]).map(slot => {
                const p = photos[slot];
                const label = slot === 'before' ? 'Before' : 'After';
                const inputRef = slot === 'before' ? beforeInputRef : afterInputRef;
                return (
                  <div key={slot} className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide">{label}</Label>
                    {p.preview ? (
                      <div className="relative aspect-[3/4] rounded-xl overflow-hidden border bg-muted">
                        <img
                          src={p.preview}
                          alt={label}
                          className="w-full h-full object-cover"
                        />
                        {p.uploading && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Loader2 className="w-6 h-6 text-white animate-spin" />
                          </div>
                        )}
                        {!p.uploading && (
                          <button
                            type="button"
                            onClick={() => removePhoto(slot)}
                            className="absolute top-2 right-2 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        className="w-full aspect-[3/4] rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors bg-muted/20"
                      >
                        <div className="flex gap-3">
                          <Camera className="w-5 h-5" />
                          <Upload className="w-5 h-5" />
                        </div>
                        <span className="text-xs">사진 선택 / 카메라</span>
                      </button>
                    )}
                    {/* 카메라 + 갤러리 모두 허용 */}
                    <input
                      ref={inputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleInputChange(slot)}
                    />
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground -mt-2">
              버튼을 누르면 카메라 촬영 또는 갤러리에서 사진을 선택할 수 있습니다.
            </p>

            {/* 메모 */}
            <div className="space-y-1.5">
              <Label htmlFor="ba-notes">메모</Label>
              <Textarea
                id="ba-notes"
                rows={3}
                placeholder="체형 분석 메모를 입력하세요..."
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
