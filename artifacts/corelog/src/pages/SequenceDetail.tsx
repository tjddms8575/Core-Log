import React, { useState, useEffect } from 'react';
import { useGetSequence, useUpdateSequence } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, GripVertical, Plus, Trash2, Clock, AlertTriangle, X } from 'lucide-react';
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

const CATEGORY_LABELS: Record<SequenceCategory, string> = {
  classic: '클래식',
  modern: '모던',
  rehab: '재활',
};

interface SortableExerciseItemProps {
  exercise: any;
  onUpdate: (id: string, field: string, value: any) => void;
  onRemove: (id: string) => void;
}

function SortableExerciseItem({ exercise, onUpdate, onRemove }: SortableExerciseItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: exercise.id || exercise.name,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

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
      </div>
    </div>
  );
}

// Tag input component
function TagInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [input, setInput] = useState('');

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/^#/, '');
    if (tag && !values.includes(tag)) {
      onChange([...values, tag]);
    }
    setInput('');
  };

  return (
    <div className="flex flex-wrap gap-1.5 border rounded-lg p-2 min-h-[42px] bg-background focus-within:ring-2 focus-within:ring-ring">
      {values.map((v) => (
        <Badge key={v} variant="secondary" className="gap-1 pr-1 text-xs">
          {v}
          <button
            type="button"
            onClick={() => onChange(values.filter((x) => x !== v))}
            className="hover:text-destructive ml-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </Badge>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag(input);
          }
          if (e.key === 'Backspace' && !input && values.length > 0) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={() => input && addTag(input)}
        placeholder={values.length === 0 ? placeholder : ''}
        className="flex-1 min-w-[120px] bg-transparent outline-none text-sm placeholder:text-muted-foreground"
      />
    </div>
  );
}

export function SequenceDetail({ params }: { params: { id: string } }) {
  const sequenceId = Number(params.id);
  const { data: sequence, isLoading } = useGetSequence(sequenceId);
  const updateSequence = useUpdateSequence();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SequenceCategory>('classic');
  const [tags, setTags] = useState<string[]>([]);
  const [contraindications, setContraindications] = useState<string[]>([]);
  const [exercises, setExercises] = useState<any[]>([]);

  useEffect(() => {
    if (sequence) {
      setTitle(sequence.title || '');
      setDescription(sequence.description || '');
      setCategory((sequence.category as SequenceCategory) || 'classic');
      setTags(sequence.tags ?? []);
      setContraindications(sequence.contraindications ?? []);
      setExercises(
        (sequence.exercises || []).map((e: any, i: number) => ({
          ...e,
          id: e.id || `ex-${i}`,
        }))
      );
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
    setExercises((items) =>
      items.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex))
    );
  };

  const handleRemoveExercise = (id: string) => {
    setExercises((items) => items.filter((ex) => ex.id !== id));
  };

  const handleAddExercise = (phase: string) => {
    setExercises([
      ...exercises,
      { id: `new-${Date.now()}`, name: '', phase, reps: null, sets: null, duration: null },
    ]);
  };

  const handleSave = () => {
    updateSequence.mutate({
      id: sequenceId,
      data: {
        title,
        description,
        category,
        tags,
        contraindications,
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
          <Button onClick={handleSave} disabled={updateSequence.isPending} className="gap-2">
            <Save className="w-4 h-4" />
            {updateSequence.isPending ? '저장 중...' : '저장하기'}
          </Button>
        </header>

        <div className="flex-1 overflow-auto p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Basic info */}
            <div className="bg-card p-6 rounded-xl border shadow-sm space-y-4">
              <div>
                <label className="text-sm font-semibold mb-1.5 block">시퀀스 제목</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="text-lg font-medium"
                />
              </div>
              <div>
                <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">
                  설명 (선택)
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="resize-none"
                  rows={2}
                />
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
                        ${
                          category === key
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-border hover:border-primary/40 text-muted-foreground'
                        }
                      `}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">
                  태그 <span className="font-normal text-xs">(Enter 또는 쉼표로 추가)</span>
                </label>
                <TagInput
                  values={tags}
                  onChange={setTags}
                  placeholder="#둔근 #코어 #캐딜락..."
                />
              </div>

              {/* Contraindications */}
              <div>
                <label className="text-sm font-semibold mb-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  금기 질환
                  <span className="font-normal text-xs text-muted-foreground">(Enter 또는 쉼표로 추가)</span>
                </label>
                <TagInput
                  values={contraindications}
                  onChange={setContraindications}
                  placeholder="허리디스크 척추측만 무릎관절염..."
                />
                {contraindications.length > 0 && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    이 시퀀스는 위 질환을 가진 회원에게 주의가 필요합니다.
                  </p>
                )}
              </div>
            </div>

            {/* Exercises DnD */}
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleAddExercise(phase.id)}
                          className="gap-1.5"
                        >
                          <Plus className="w-4 h-4" />
                          운동 추가
                        </Button>
                      </div>

                      <div className="p-2 space-y-2">
                        <SortableContext
                          items={phaseExercises.map((e) => e.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {phaseExercises.length > 0 ? (
                            phaseExercises.map((exercise) => (
                              <SortableExerciseItem
                                key={exercise.id}
                                exercise={exercise}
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
    </Shell>
  );
}
