import React, { useState, useEffect } from 'react';
import { useGetSequence, useUpdateSequence } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, GripVertical, Plus, Trash2, AlertTriangle, X, Users, User, Package, Sparkles } from 'lucide-react';
import { AiRecommendModal, type AiRecommendResult } from '@/components/ai/AiRecommendModal';
import { Link } from 'wouter';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type SequenceCategory = 'classic' | 'modern' | 'rehab';
type SessionType = 'individual' | 'group';

const CATEGORY_LABELS: Record<SequenceCategory, string> = {
  classic: '클래식',
  modern: '모던',
  rehab: '재활',
};

// Modern pilates spring colors (Balanced Body standard palette)
const SPRING_COLORS = [
  { value: 'red', label: '빨강', hex: '#ef4444', weight: '무거움' },
  { value: 'blue', label: '파랑', hex: '#3b82f6', weight: '보통' },
  { value: 'yellow', label: '노랑', hex: '#eab308', weight: '가벼움' },
  { value: 'green', label: '초록', hex: '#22c55e', weight: '중간-가벼움' },
  { value: 'purple', label: '보라', hex: '#a855f7', weight: '아주 무거움' },
  { value: 'orange', label: '주황', hex: '#f97316', weight: '중간-무거움' },
];

const SPRING_INTENSITIES = [
  { value: 'light', label: '약함 (Light)' },
  { value: 'medium', label: '중간 (Medium)' },
  { value: 'heavy', label: '강함 (Heavy)' },
];

const APPARATUS_EQUIPMENT = ['리포머', '캐딜락', '바렐', '체어', '트라피즈'];

// ─── Tag Input ────────────────────────────────────────────────────────────────
function TagInput({
  values,
  onChange,
  placeholder,
  badgeClassName,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  badgeClassName?: string;
}) {
  const [input, setInput] = useState('');

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/^#/, '');
    if (tag && !values.includes(tag)) onChange([...values, tag]);
    setInput('');
  };

  return (
    <div className="flex flex-wrap gap-1.5 border rounded-lg p-2 min-h-[42px] bg-background focus-within:ring-2 focus-within:ring-ring">
      {values.map((v) => (
        <Badge key={v} variant="secondary" className={`gap-1 pr-1 text-xs ${badgeClassName ?? ''}`}>
          {v}
          <button type="button" onClick={() => onChange(values.filter((x) => x !== v))} className="hover:text-destructive ml-0.5">
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(input); }
          if (e.key === 'Backspace' && !input && values.length > 0) onChange(values.slice(0, -1));
        }}
        onBlur={() => input && addTag(input)}
        placeholder={values.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent outline-none text-sm placeholder:text-muted-foreground"
      />
    </div>
  );
}

// ─── Spring Info Panel (shown for apparatus exercises) ────────────────────────
function SpringInfo({
  exercise,
  isModern,
  onUpdate,
}: {
  exercise: any;
  isModern: boolean;
  onUpdate: (id: string, field: string, value: any) => void;
}) {
  return (
    <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 space-y-3">
      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">🔩 스프링 설정</p>

      {/* Spring count */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-muted-foreground w-20 shrink-0">스프링 수</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdate(exercise.id, 'springCount', Math.max(0, (exercise.springCount || 0) - 1))}
            className="w-6 h-6 rounded-full border flex items-center justify-center text-sm hover:bg-muted transition-colors"
          >
            –
          </button>
          <span className="w-8 text-center font-semibold text-sm">{exercise.springCount ?? 0}</span>
          <button
            type="button"
            onClick={() => onUpdate(exercise.id, 'springCount', (exercise.springCount || 0) + 1)}
            className="w-6 h-6 rounded-full border flex items-center justify-center text-sm hover:bg-muted transition-colors"
          >
            +
          </button>
        </div>
      </div>

      {/* Modern only: intensity + color */}
      {isModern && (
        <>
          <div className="flex items-start gap-3">
            <span className="text-xs text-muted-foreground w-20 shrink-0 mt-1">강도</span>
            <div className="flex gap-1.5 flex-wrap">
              {SPRING_INTENSITIES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => onUpdate(exercise.id, 'springIntensity', s.value)}
                  className={`px-2.5 py-1 text-xs rounded-full border font-medium transition-all
                    ${exercise.springIntensity === s.value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-border text-muted-foreground hover:border-blue-400'
                    }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="text-xs text-muted-foreground w-20 shrink-0 mt-1">스프링 색</span>
            <div className="flex gap-2 flex-wrap">
              {SPRING_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => onUpdate(exercise.id, 'springColor', c.value)}
                  title={`${c.label} (${c.weight})`}
                  className={`w-7 h-7 rounded-full border-3 transition-all hover:scale-110 flex items-center justify-center
                    ${exercise.springColor === c.value ? 'ring-2 ring-offset-2 ring-foreground/50 scale-110' : 'border-border'}`}
                  style={{ backgroundColor: c.hex, borderWidth: 2, borderColor: exercise.springColor === c.value ? '#000' : '#ccc' }}
                >
                  {exercise.springColor === c.value && (
                    <span className="text-white text-[10px] font-bold drop-shadow">✓</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Selected spring summary */}
          {exercise.springColor && (
            <div className="text-xs text-blue-600 dark:text-blue-400">
              {(() => {
                const col = SPRING_COLORS.find((c) => c.value === exercise.springColor);
                return col ? `${col.label} 스프링 — ${col.weight}` : '';
              })()}
              {exercise.springIntensity && ` · ${SPRING_INTENSITIES.find((s) => s.value === exercise.springIntensity)?.label}`}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Sortable Exercise Item ───────────────────────────────────────────────────
interface SortableExerciseItemProps {
  exercise: any;
  category: SequenceCategory;
  onUpdate: (id: string, field: string, value: any) => void;
  onRemove: (id: string) => void;
}

function SortableExerciseItem({ exercise, category, onUpdate, onRemove }: SortableExerciseItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exercise.id || exercise.name,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  const isApparatus = exercise.isApparatus ?? false;
  const isModern = category === 'modern';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-start gap-3 p-3 bg-card border rounded-lg group ${
        isDragging ? 'shadow-lg border-primary/50 opacity-90' : 'shadow-sm'
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="mt-2.5 text-muted-foreground/50 hover:text-foreground cursor-grab active:cursor-grabbing"
      >
        <GripVertical className="w-5 h-5" />
      </div>
      <div className="flex-1 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Input
            value={exercise.name}
            onChange={(e) => onUpdate(exercise.id, 'name', e.target.value)}
            placeholder="운동 이름"
            className="font-medium h-9"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onRemove(exercise.id)}
            className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Reps / Sets / Duration */}
        <div className="flex gap-2">
          <div className="flex-1 flex items-center gap-2 bg-muted/50 rounded px-2">
            <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">횟수</span>
            <Input
              type="number"
              value={exercise.reps || ''}
              onChange={(e) => onUpdate(exercise.id, 'reps', parseInt(e.target.value))}
              className="h-7 bg-transparent border-0 px-1 text-sm focus-visible:ring-0"
              placeholder="10"
            />
          </div>
          <div className="flex-1 flex items-center gap-2 bg-muted/50 rounded px-2">
            <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">세트</span>
            <Input
              type="number"
              value={exercise.sets || ''}
              onChange={(e) => onUpdate(exercise.id, 'sets', parseInt(e.target.value))}
              className="h-7 bg-transparent border-0 px-1 text-sm focus-visible:ring-0"
              placeholder="3"
            />
          </div>
          <div className="flex-1 flex items-center gap-2 bg-muted/50 rounded px-2">
            <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">시간(초)</span>
            <Input
              type="number"
              value={exercise.duration || ''}
              onChange={(e) => onUpdate(exercise.id, 'duration', parseInt(e.target.value))}
              className="h-7 bg-transparent border-0 px-1 text-sm focus-visible:ring-0"
              placeholder="60"
            />
          </div>
        </div>

        {/* Apparatus toggle */}
        <button
          type="button"
          onClick={() => onUpdate(exercise.id, 'isApparatus', !isApparatus)}
          className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border font-medium transition-all
            ${isApparatus
              ? 'bg-primary/10 border-primary/40 text-primary'
              : 'border-border text-muted-foreground hover:border-primary/30'
            }`}
        >
          <span>🔩</span>
          {isApparatus ? '기구 운동 (스프링 설정 중)' : '기구 운동으로 설정'}
        </button>

        {/* Spring info panel */}
        {isApparatus && (
          <SpringInfo exercise={exercise} isModern={isModern} onUpdate={onUpdate} />
        )}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export function SequenceDetail({ params }: { params: { id: string } }) {
  const sequenceId = Number(params.id);
  const { data: sequence, isLoading } = useGetSequence(sequenceId);
  const updateSequence = useUpdateSequence();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SequenceCategory>('classic');
  const [sessionType, setSessionType] = useState<SessionType>('individual');
  const [tags, setTags] = useState<string[]>([]);
  const [smallEquipment, setSmallEquipment] = useState<string[]>([]);
  const [contraindications, setContraindications] = useState<string[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);
  const [showAiModal, setShowAiModal] = useState(false);
  const [targetMuscles, setTargetMuscles] = useState<string[]>([]);

  useEffect(() => {
    if (sequence) {
      setTitle(sequence.title || '');
      setDescription(sequence.description || '');
      setCategory((sequence.category as SequenceCategory) || 'classic');
      setSessionType((sequence.sessionType as SessionType) || 'individual');
      setTags(sequence.tags ?? []);
      setSmallEquipment((sequence as any).smallEquipment ?? []);
      setContraindications(sequence.contraindications ?? []);
      setExercises(
        (sequence.exercises || []).map((e: any, i: number) => ({
          ...e,
          id: e.id || `ex-${i}`,
        }))
      );
      setTargetMuscles(sequence.targetMuscles ?? []);
    }
  }, [sequence]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setExercises((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  };

  const handleUpdateExercise = (id: string, field: string, value: any) => {
    setExercises((items) => items.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex)));
  };

  const handleRemoveExercise = (id: string) => {
    setExercises((items) => items.filter((ex) => ex.id !== id));
  };

  const handleAddExercise = (phase: string) => {
    setExercises([
      ...exercises,
      {
        id: `new-${Date.now()}`,
        name: '',
        phase,
        reps: null,
        sets: null,
        duration: null,
        isApparatus: false,
        springCount: null,
        springIntensity: null,
        springColor: null,
      },
    ]);
  };

  const handleApplyAiRecommendation = (result: AiRecommendResult) => {
    // Merge target muscles (dedupe) using functional update to avoid stale closure
    setTargetMuscles((prev) => Array.from(new Set([...prev, ...result.targetMuscles])));

    // Convert AI exercises to sequence exercise format and append
    const toExercise = (ex: any, phase: string) => ({
      id: `ai-${phase}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: ex.name,
      phase,
      reps: ex.reps ?? null,
      sets: ex.sets ?? null,
      duration: ex.duration ?? null,
      isApparatus: ex.isApparatus ?? false,
      springCount: null,
      springIntensity: null,
      springColor: null,
    });

    const newExercises = [
      ...result.warmup.map((e) => toExercise(e, 'warmup')),
      ...result.main.map((e) => toExercise(e, 'main')),
      ...result.cooldown.map((e) => toExercise(e, 'cooldown')),
    ];

    setExercises((prev) => [...prev, ...newExercises]);
  };

  const handleSave = () => {
    updateSequence.mutate({
      id: sequenceId,
      data: {
        title,
        description,
        category,
        sessionType,
        tags,
        smallEquipment: smallEquipment as any,
        contraindications,
        targetMuscles,
      exercises: exercises.map((e, i) => ({ ...e, order: i })),
      },
    });
  };

  if (isLoading) return <Shell><div className="p-8">로딩 중...</div></Shell>;
  if (!sequence) return <Shell><div className="p-8">시퀀스를 찾을 수 없습니다.</div></Shell>;

  const phases = [
    { id: 'warmup', label: '준비 운동 (Warm-up)' },
    { id: 'main', label: '본 운동 (Main)' },
    { id: 'cooldown', label: '마무리 (Cool-down)' },
  ];

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden bg-muted/10">
        <header className="px-6 py-4 border-b flex items-center justify-between bg-card flex-shrink-0">
          <div className="flex items-center gap-4">
            <Link href="/sequences" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-xl font-bold tracking-tight">시퀀스 편집</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setShowAiModal(true)}
              className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-400 dark:hover:bg-violet-950/30"
            >
              <Sparkles className="w-4 h-4" />
              AI 추천
            </Button>
            <Button onClick={handleSave} disabled={updateSequence.isPending} className="gap-2">
              <Save className="w-4 h-4" />
              {updateSequence.isPending ? '저장 중...' : '저장하기'}
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-6">

            {/* Basic info */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <div>
                <label className="text-sm font-semibold mb-1.5 block">시퀀스 제목</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} className="text-lg font-medium" />
              </div>
              <div>
                <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">설명 (선택)</label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="resize-none" rows={2} />
              </div>

              {/* Category */}
              <div>
                <label className="text-sm font-semibold mb-2 block">카테고리</label>
                <div className="flex gap-2">
                  {(Object.entries(CATEGORY_LABELS) as [SequenceCategory, string][]).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCategory(key)}
                      className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all
                        ${category === key
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-border hover:border-primary/40 text-muted-foreground'
                        }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Session Type */}
              <div>
                <label className="text-sm font-semibold mb-2 block">수업 유형</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSessionType('individual')}
                    className={`flex-1 max-w-[160px] flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 text-sm font-medium transition-all
                      ${sessionType === 'individual'
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-border hover:border-green-300 text-muted-foreground'
                      }`}
                  >
                    <User className="w-4 h-4" />
                    개인 레슨
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionType('group')}
                    className={`flex-1 max-w-[160px] flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 text-sm font-medium transition-all
                      ${sessionType === 'group'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-border hover:border-blue-300 text-muted-foreground'
                      }`}
                  >
                    <Users className="w-4 h-4" />
                    그룹 레슨
                  </button>
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">
                  태그 <span className="font-normal text-xs">(Enter 또는 쉼표로 추가)</span>
                </label>
                <TagInput values={tags} onChange={setTags} placeholder="#둔근 #코어 #캐딜락..." />
              </div>

              {/* Small Equipment */}
              <div>
                <label className="text-sm font-semibold mb-1.5 flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-violet-500" />
                  소도구
                  <span className="font-normal text-xs text-muted-foreground">(Enter 또는 쉼표로 추가)</span>
                </label>
                <TagInput
                  values={smallEquipment}
                  onChange={setSmallEquipment}
                  placeholder="짐볼 밴드 폼롤러 링 미니볼..."
                  badgeClassName="bg-violet-100 text-violet-700"
                />
                {smallEquipment.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1.5">
                    이 시퀀스는 소도구 {smallEquipment.length}가지를 사용합니다.
                  </p>
                )}
              </div>

              {/* Contraindications */}
              <div>
                <label className="text-sm font-semibold mb-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  금기 질환
                  <span className="font-normal text-xs text-muted-foreground">(Enter 또는 쉼표로 추가)</span>
                </label>
                <TagInput values={contraindications} onChange={setContraindications} placeholder="허리디스크 척추측만 무릎관절염..." />
                {contraindications.length > 0 && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    이 시퀀스는 위 질환을 가진 회원에게 주의가 필요합니다.
                  </p>
                )}
              </div>

              {/* Modern spring note */}
              {category === 'modern' && (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-400">
                  💡 모던 카테고리에서는 각 운동마다 스프링 색상과 강도를 설정할 수 있습니다.
                </div>
              )}
            </div>

            {/* Exercises DnD */}
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <div className="space-y-6">
                {phases.map((phase) => {
                  const phaseExercises = exercises.filter((e) => e.phase === phase.id);
                  return (
                    <div
                      key={phase.id}
                      className={`bg-card/50 rounded-xl border p-1 border-t-4 ${
                        phase.id === 'warmup'
                          ? 'border-t-chart-2'
                          : phase.id === 'main'
                          ? 'border-t-primary'
                          : 'border-t-chart-4'
                      }`}
                    >
                      <div className="px-5 py-4 flex items-center justify-between">
                        <h3 className="font-bold text-lg">{phase.label}</h3>
                        <Button variant="ghost" size="sm" onClick={() => handleAddExercise(phase.id)} className="gap-1.5">
                          <Plus className="w-4 h-4" />
                          운동 추가
                        </Button>
                      </div>
                      <div className="p-2 space-y-2">
                        <SortableContext items={phaseExercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
                          {phaseExercises.length > 0 ? (
                            phaseExercises.map((exercise) => (
                              <SortableExerciseItem
                                key={exercise.id}
                                exercise={exercise}
                                category={category}
                                onUpdate={handleUpdateExercise}
                                onRemove={handleRemoveExercise}
                              />
                            ))
                          ) : (
                            <div className="py-8 text-center border-2 border-dashed rounded-lg text-muted-foreground text-sm bg-card">
                              운동이 없습니다. 우측 상단의 추가 버튼을 눌러주세요.
                            </div>
                          )}
                        </SortableContext>
                      </div>
                    </div>
                  );
                })}
              </div>
            </DndContext>
          </div>
        </div>
      </div>
      <AiRecommendModal
        open={showAiModal}
        onOpenChange={setShowAiModal}
        category={category}
        sessionType={sessionType}
        existingTargetMuscles={targetMuscles}
        onApply={handleApplyAiRecommendation}
      />
    </Shell>
  );
}
