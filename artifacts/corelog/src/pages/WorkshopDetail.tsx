import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useGetWorkshop, useUpdateWorkshop } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  Save,
  Printer,
  Pen,
  Eraser,
  Trash2,
  ImagePlus,
  X,
  Minus,
  Plus,
} from 'lucide-react';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';

type DrawTool = 'pen' | 'eraser';

const SPRING_COLORS_PALETTE = [
  '#ef4444', // 빨강
  '#3b82f6', // 파랑
  '#eab308', // 노랑
  '#22c55e', // 초록
  '#a855f7', // 보라
  '#f97316', // 주황
  '#ffffff', // 흰색 (eraser-like on dark)
  '#000000', // 검정
];

// ─── Mini Drawing Canvas ──────────────────────────────────────────────────────

interface DrawingCanvasProps {
  initialData: string | null;
  onChange: (dataUrl: string) => void;
}

function DrawingCanvas({ initialData, onChange }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState('#1a1a2e');
  const [lineWidth, setLineWidth] = useState(3);

  // Load initial data
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (initialData) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = initialData;
    }
  }, [initialData]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if ('touches' in e) {
      const touch = e.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    }
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const { x, y } = getPos(e);
    isDrawing.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    if (!isDrawing.current) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const { x, y } = getPos(e);
    ctx.lineWidth = tool === 'eraser' ? lineWidth * 4 : lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#fafafa' : color;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    onChange(canvasRef.current!.toDataURL());
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    onChange(canvas.toDataURL());
  };

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex rounded-lg border overflow-hidden">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`px-3 py-2 flex items-center gap-1.5 text-sm transition-colors ${
              tool === 'pen' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            }`}
          >
            <Pen className="w-3.5 h-3.5" />
            펜
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`px-3 py-2 flex items-center gap-1.5 text-sm transition-colors border-l ${
              tool === 'eraser' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            지우개
          </button>
        </div>

        {/* Color swatches */}
        <div className="flex gap-1 items-center border rounded-lg p-1">
          {SPRING_COLORS_PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => { setColor(c); setTool('pen'); }}
              style={{ backgroundColor: c }}
              className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                color === c && tool === 'pen' ? 'border-primary scale-110' : 'border-border'
              }`}
            />
          ))}
        </div>

        {/* Line width */}
        <div className="flex items-center gap-1 border rounded-lg px-2 py-1">
          <button type="button" onClick={() => setLineWidth(Math.max(1, lineWidth - 1))} className="text-muted-foreground hover:text-foreground">
            <Minus className="w-3 h-3" />
          </button>
          <span className="text-xs w-4 text-center">{lineWidth}</span>
          <button type="button" onClick={() => setLineWidth(Math.min(20, lineWidth + 1))} className="text-muted-foreground hover:text-foreground">
            <Plus className="w-3 h-3" />
          </button>
        </div>

        <Button variant="outline" size="sm" onClick={clearCanvas} className="gap-1.5 ml-auto">
          <Trash2 className="w-3.5 h-3.5" />
          지우기
        </Button>
      </div>

      {/* Canvas */}
      <div className="border-2 border-dashed rounded-xl overflow-hidden bg-[#fafafa]">
        <canvas
          ref={canvasRef}
          width={1200}
          height={600}
          className="w-full touch-none cursor-crosshair"
          style={{ display: 'block' }}
          onMouseDown={startDraw}
          onMouseMove={draw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={draw}
          onTouchEnd={endDraw}
        />
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function WorkshopDetail({ params }: { params: { id: string } }) {
  const workshopId = Number(params.id);
  const { data: workshop, isLoading } = useGetWorkshop(workshopId);
  const updateWorkshop = useUpdateWorkshop();
  const { toast } = useToast();

  const [title, setTitle] = useState('');
  const [heldAt, setHeldAt] = useState('');
  const [location, setLocation] = useState('');
  const [durationHours, setDurationHours] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [canvasData, setCanvasData] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (workshop) {
      setTitle(workshop.title || '');
      setHeldAt(workshop.heldAt || '');
      setLocation(workshop.location || '');
      setDurationHours(workshop.durationHours != null ? String(workshop.durationHours) : '');
      setNotes(workshop.notes || '');
      setPhotoUrls(workshop.photoUrls ?? []);
      setCanvasData(workshop.canvasData ?? null);
    }
  }, [workshop]);

  const markDirty = () => setIsDirty(true);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        setPhotoUrls((prev) => [...prev, dataUrl]);
        markDirty();
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotoUrls((prev) => prev.filter((_, i) => i !== idx));
    markDirty();
  };

  const handleCanvasChange = useCallback((dataUrl: string) => {
    setCanvasData(dataUrl);
    markDirty();
  }, []);

  const handleSave = () => {
    updateWorkshop.mutate(
      {
        id: workshopId,
        data: {
          title,
          heldAt,
          location: location || undefined,
          durationHours: durationHours ? Number(durationHours) : undefined,
          notes: notes || undefined,
          photoUrls,
          canvasData: canvasData ?? undefined,
        },
      },
      {
        onSuccess: () => {
          setIsDirty(false);
          toast({ title: '저장되었습니다', duration: 2000 });
        },
      }
    );
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) return <Shell><div className="p-8">로딩 중...</div></Shell>;
  if (!workshop) return <Shell><div className="p-8">워크샵을 찾을 수 없습니다.</div></Shell>;

  return (
    <Shell>
      {/* Print-specific styles injected inline */}
      <style>{`
        @media print {
          aside, header .print\\:hidden { display: none !important; }
          .print-area { padding: 0 !important; }
          body { font-size: 12pt; }
          canvas { max-width: 100%; }
        }
      `}</style>

      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden bg-muted/10">
        {/* Header */}
        <header className="px-6 py-4 border-b flex items-center justify-between bg-card flex-shrink-0 print:hidden">
          <div className="flex items-center gap-4">
            <Link href="/workshops" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold tracking-tight">워크샵 편집</h1>
            {isDirty && (
              <span className="text-xs text-amber-500 font-medium">• 저장되지 않은 변경사항</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint} className="gap-2">
              <Printer className="w-4 h-4" />
              인쇄
            </Button>
            <Button onClick={handleSave} disabled={updateWorkshop.isPending} className="gap-2">
              <Save className="w-4 h-4" />
              {updateWorkshop.isPending ? '저장 중...' : '저장하기'}
            </Button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6 lg:p-8 print-area">
          <div className="max-w-4xl mx-auto space-y-6">

            {/* Basic info */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">워크샵 기본 정보</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="text-sm font-semibold mb-1.5 block">제목</label>
                  <Input
                    value={title}
                    onChange={(e) => { setTitle(e.target.value); markDirty(); }}
                    className="text-lg font-medium"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold mb-1.5 block">날짜</label>
                  <Input
                    type="date"
                    value={heldAt}
                    onChange={(e) => { setHeldAt(e.target.value); markDirty(); }}
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">시간 (선택)</label>
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      value={durationHours}
                      onChange={(e) => { setDurationHours(e.target.value); markDirty(); }}
                      placeholder="0"
                      className="pr-10"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">시간</span>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">장소 (선택)</label>
                  <Input
                    value={location}
                    onChange={(e) => { setLocation(e.target.value); markDirty(); }}
                    placeholder="예) 서울 강남구 스튜디오"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">학습 내용 & 메모</h2>
              <Textarea
                value={notes}
                onChange={(e) => { setNotes(e.target.value); markDirty(); }}
                rows={10}
                placeholder="워크샵에서 배운 내용, 핵심 포인트, 인상 깊었던 내용 등을 자유롭게 기록하세요..."
                className="resize-none text-sm leading-relaxed"
              />
            </div>

            {/* Photos */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  사진 ({photoUrls.length}장)
                </h2>
                <label className="cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePhotoUpload}
                  />
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm hover:bg-muted transition-colors">
                    <ImagePlus className="w-4 h-4" />
                    사진 추가
                  </div>
                </label>
              </div>

              {photoUrls.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {photoUrls.map((url, idx) => (
                    <div key={idx} className="relative group aspect-square rounded-lg overflow-hidden border bg-muted">
                      <img src={url} alt={`사진 ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <label className="cursor-pointer aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-1 hover:bg-muted/50 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={handlePhotoUpload}
                    />
                    <ImagePlus className="w-6 h-6 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">추가</span>
                  </label>
                </div>
              ) : (
                <label className="cursor-pointer flex flex-col items-center justify-center gap-2 py-10 border-2 border-dashed rounded-xl hover:bg-muted/30 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handlePhotoUpload}
                  />
                  <ImagePlus className="w-8 h-8 text-muted-foreground opacity-40" />
                  <span className="text-sm text-muted-foreground">클릭하여 사진을 추가하세요</span>
                  <span className="text-xs text-muted-foreground">JPG, PNG, GIF 지원</span>
                </label>
              )}
            </div>

            {/* Drawing canvas */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">드로잉 / 스케치</h2>
              <DrawingCanvas
                initialData={canvasData}
                onChange={handleCanvasChange}
              />
            </div>

          </div>
        </div>
      </div>
    </Shell>
  );
}
