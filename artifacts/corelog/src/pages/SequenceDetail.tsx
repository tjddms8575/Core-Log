import React, { useState, useEffect } from 'react';
import { useGetSequence, useUpdateSequence } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Save, GripVertical, Plus, Trash2, Clock } from 'lucide-react';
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
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableExerciseItemProps {
  exercise: any;
  onUpdate: (id: string, field: string, value: any) => void;
  onRemove: (id: string) => void;
}

function SortableExerciseItem({ exercise, onUpdate, onRemove }: SortableExerciseItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: exercise.id || exercise.name });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      className={`flex items-start gap-3 p-3 bg-card border rounded-lg group ${isDragging ? 'shadow-lg border-primary/50 opacity-90' : 'shadow-sm'}`}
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
          <Button variant="ghost" size="icon" onClick={() => onRemove(exercise.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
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

export function SequenceDetail({ params }: { params: { id: string } }) {
  const sequenceId = Number(params.id);
  const { data: sequence, isLoading } = useGetSequence(sequenceId);
  const updateSequence = useUpdateSequence();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [exercises, setExercises] = useState<any[]>([]);

  useEffect(() => {
    if (sequence) {
      setTitle(sequence.title || '');
      setDescription(sequence.description || '');
      // Ensure all exercises have an ID for dnd-kit
      setExercises((sequence.exercises || []).map((e, i) => ({ ...e, id: e.id || `ex-${i}` })));
    }
  }, [sequence]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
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
    setExercises(items => items.map(ex => ex.id === id ? { ...ex, [field]: value } : ex));
  };

  const handleRemoveExercise = (id: string) => {
    setExercises(items => items.filter(ex => ex.id !== id));
  };

  const handleAddExercise = (phase: string) => {
    setExercises([...exercises, { 
      id: `new-${Date.now()}`, 
      name: '', 
      phase, 
      reps: null, 
      sets: null, 
      duration: null 
    }]);
  };

  const handleSave = () => {
    updateSequence.mutate({
      id: sequenceId,
      data: {
        title,
        description,
        exercises: exercises.map((e, i) => ({ ...e, order: i }))
      }
    });
  };

  if (isLoading) return <Shell><div className="p-8">로딩 중...</div></Shell>;
  if (!sequence) return <Shell><div className="p-8">시퀀스를 찾을 수 없습니다.</div></Shell>;

  const phases = [
    { id: 'warmup', label: '준비 운동 (Warm-up)' },
    { id: 'main', label: '본 운동 (Main)' },
    { id: 'cooldown', label: '마무리 (Cool-down)' }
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
          <div className="max-w-4xl mx-auto space-y-8">
            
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
                <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">설명 (선택)</label>
                <Textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)}
                  className="resize-none"
                  rows={2}
                />
              </div>
            </div>

            <DndContext 
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <div className="space-y-6">
                {phases.map(phase => {
                  const phaseExercises = exercises.filter(e => e.phase === phase.id);
                  
                  return (
                    <div key={phase.id} className="bg-card/50 rounded-xl border p-1 border-t-4 data-[phase=warmup]:border-t-chart-2 data-[phase=main]:border-t-primary data-[phase=cooldown]:border-t-chart-4" data-phase={phase.id}>
                      <div className="px-5 py-4 flex items-center justify-between">
                        <h3 className="font-bold text-lg">{phase.label}</h3>
                        <Button variant="ghost" size="sm" onClick={() => handleAddExercise(phase.id)} className="gap-1.5">
                          <Plus className="w-4 h-4" />
                          운동 추가
                        </Button>
                      </div>
                      
                      <div className="p-2 space-y-2">
                        <SortableContext 
                          items={phaseExercises.map(e => e.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          {phaseExercises.length > 0 ? (
                            phaseExercises.map(exercise => (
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
