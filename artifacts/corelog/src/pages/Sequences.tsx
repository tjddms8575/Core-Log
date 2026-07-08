import React, { useState } from 'react';
import { useListSequences, useCreateSequence } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Search, Plus, Filter, Clock, AlertTriangle, Users, User, Package } from 'lucide-react';
import { Link, useLocation } from 'wouter';

type Category = 'all' | 'classic' | 'modern' | 'rehab';
type SessionTypeFilter = 'all' | 'individual' | 'group';

const CATEGORY_CONFIG = {
  all: { label: '전체' },
  classic: { label: '클래식', description: '오리지널 오더 기반' },
  modern: { label: '모던', description: '소도구 활용 시퀀스' },
  rehab: { label: '재활', description: '원인-평가-솔루션 프로토콜' },
} as const;

const SESSION_TYPE_CONFIG: Record<SessionTypeFilter, { label: string }> = {
  all: { label: '전체' },
  individual: { label: '개인' },
  group: { label: '그룹' },
};

const APPARATUS_EQUIPMENT = ['리포머', '캐딜락', '바렐', '체어', '매트'];

export function Sequences() {
  const [, navigate] = useLocation();
  const [category, setCategory] = useState<Category>('all');
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionTypeFilter>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('');
  const [smallEquipmentFilter, setSmallEquipmentFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<'classic' | 'modern' | 'rehab'>('classic');
  const [newSessionType, setNewSessionType] = useState<'individual' | 'group'>('individual');

  const createSequence = useCreateSequence();

  const { data: sequences, isLoading } = useListSequences({
    equipment: equipmentFilter || undefined,
    category: category !== 'all' ? category : undefined,
    sessionType: sessionTypeFilter !== 'all' ? sessionTypeFilter : undefined,
  });

  // Collect all unique small equipment across loaded sequences for filter chips
  const allSmallEquipments = Array.from(
    new Set((sequences ?? []).flatMap((s) => s.smallEquipment ?? []))
  ).sort();

  // Client-side filters: search + small equipment
  const filtered = (sequences ?? []).filter((seq) => {
    if (smallEquipmentFilter && !seq.smallEquipment?.includes(smallEquipmentFilter)) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      seq.title.toLowerCase().includes(q) ||
      seq.description?.toLowerCase().includes(q) ||
      seq.tags?.some((t) => t.toLowerCase().includes(q)) ||
      seq.smallEquipment?.some((e) => e.toLowerCase().includes(q)) ||
      seq.targetMuscles?.some((m) => m.toLowerCase().includes(q))
    );
  });

  const categoryBorderColor: Record<string, string> = {
    classic: 'border-t-chart-2',
    modern: 'border-t-primary',
    rehab: 'border-t-amber-500',
  };

  const handleCreate = () => {
    if (!newTitle) return;
    createSequence.mutate(
      { data: { title: newTitle, category: newCategory as any, sessionType: newSessionType as any } },
      {
        onSuccess: (seq) => {
          setShowCreate(false);
          setNewTitle('');
          navigate(`/sequences/${seq.id}`);
        },
      }
    );
  };

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">시퀀스 라이브러리</h1>
              <p className="text-sm text-muted-foreground mt-1">
                자주 사용하는 운동 시퀀스를 저장하고 불러오세요.
              </p>
            </div>
            <Button className="gap-2" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4" />
              새 시퀀스 만들기
            </Button>
          </div>

          {/* Category tabs */}
          <Tabs value={category} onValueChange={(v) => setCategory(v as Category)}>
            <TabsList className="gap-1 bg-muted/50">
              {(Object.entries(CATEGORY_CONFIG) as [Category, { label: string }][]).map(([key, cfg]) => (
                <TabsTrigger key={key} value={key} className="text-sm px-4">
                  {cfg.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {/* Search + session type */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목, 태그, 소도구 검색..."
                className="pl-9"
              />
            </div>
            {/* Group/Individual filter */}
            <div className="flex gap-1 border rounded-lg p-1 bg-background shrink-0">
              {(Object.entries(SESSION_TYPE_CONFIG) as [SessionTypeFilter, { label: string }][]).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSessionTypeFilter(key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                    ${sessionTypeFilter === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {key === 'individual' && <User className="w-3.5 h-3.5" />}
                  {key === 'group' && <Users className="w-3.5 h-3.5" />}
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>

          {/* 대기구 chips */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">대기구</p>
            <div className="flex gap-2 overflow-x-auto pb-1 flex-wrap">
              <Button
                variant={equipmentFilter === '' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEquipmentFilter('')}
                className="rounded-full shrink-0"
              >
                전체
              </Button>
              {APPARATUS_EQUIPMENT.map((eq) => (
                <Button
                  key={eq}
                  variant={equipmentFilter === eq ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setEquipmentFilter(eq === equipmentFilter ? '' : eq)}
                  className="rounded-full whitespace-nowrap shrink-0"
                >
                  {eq}
                </Button>
              ))}
            </div>
          </div>

          {/* 소도구 chips — only shown if any sequences have small equipment */}
          {allSmallEquipments.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" />
                소도구
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 flex-wrap">
                <Button
                  variant={smallEquipmentFilter === '' ? 'secondary' : 'outline'}
                  size="sm"
                  onClick={() => setSmallEquipmentFilter('')}
                  className="rounded-full shrink-0 text-xs h-7"
                >
                  전체
                </Button>
                {allSmallEquipments.map((eq) => (
                  <Button
                    key={eq}
                    variant={smallEquipmentFilter === eq ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => setSmallEquipmentFilter(eq === smallEquipmentFilter ? '' : eq)}
                    className={`rounded-full whitespace-nowrap shrink-0 text-xs h-7 ${
                      smallEquipmentFilter === eq ? 'bg-violet-100 text-violet-700 border-violet-300' : ''
                    }`}
                  >
                    {eq}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-auto p-8">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="h-48 animate-pulse bg-muted/50 border-0" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((seq) => {
                const cat = seq.category ?? 'classic';
                const borderColor = categoryBorderColor[cat] ?? 'border-t-muted';
                const isGroup = seq.sessionType === 'group';
                return (
                  <Link key={seq.id} href={`/sequences/${seq.id}`}>
                    <Card
                      className={`h-full flex flex-col hover:border-primary/50 transition-all cursor-pointer group hover:shadow-md border-t-4 ${borderColor}`}
                    >
                      <CardContent className="p-5 flex-1">
                        <div className="flex justify-between items-start mb-2 gap-2">
                          <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2 flex-1">
                            {seq.title}
                          </h3>
                          <div className="flex flex-col gap-1 items-end shrink-0">
                            <Badge variant="outline" className="text-[10px]">
                              {CATEGORY_CONFIG[cat as Category]?.label ?? cat}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className={`text-[10px] gap-1 ${isGroup ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}
                            >
                              {isGroup
                                ? <><Users className="w-2.5 h-2.5" />그룹</>
                                : <><User className="w-2.5 h-2.5" />개인</>}
                            </Badge>
                          </div>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {seq.description || '설명 없음'}
                        </p>

                        <div className="space-y-1.5 mt-auto">
                          {/* Tags */}
                          {seq.tags && seq.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {seq.tags.map((tag) => (
                                <Badge key={tag} variant="secondary" className="text-[10px] font-normal">
                                  #{tag}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {/* 대기구 */}
                          {seq.equipment && seq.equipment.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {seq.equipment.map((eq) => (
                                <Badge
                                  key={eq}
                                  variant="secondary"
                                  className="text-[10px] bg-primary/10 text-primary font-medium"
                                >
                                  {eq}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {/* 소도구 */}
                          {seq.smallEquipment && seq.smallEquipment.length > 0 && (
                            <div className="flex flex-wrap gap-1 items-center">
                              <Package className="w-3 h-3 text-violet-500 shrink-0" />
                              {seq.smallEquipment.map((eq) => (
                                <Badge
                                  key={eq}
                                  variant="secondary"
                                  className="text-[10px] bg-violet-100 text-violet-700 font-medium"
                                >
                                  {eq}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {/* Contraindications warning */}
                          {seq.contraindications && seq.contraindications.length > 0 && (
                            <div className="flex items-start gap-1.5 bg-amber-50 dark:bg-amber-950/20 rounded p-1.5 mt-1">
                              <AlertTriangle className="w-3 h-3 text-amber-500 flex-shrink-0 mt-0.5" />
                              <span className="text-[10px] text-amber-700 dark:text-amber-400 leading-tight">
                                {seq.contraindications.join(', ')} 주의
                              </span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                      <CardFooter className="px-5 py-3 border-t bg-muted/10 flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {seq.durationMinutes ? `${seq.durationMinutes}분` : '-'}
                        </div>
                        <div>운동 {seq.exercises?.length || 0}개</div>
                      </CardFooter>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-xl border border-dashed">
              <Filter className="w-12 h-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="text-lg font-medium">검색된 시퀀스가 없습니다</h3>
              <p className="text-muted-foreground mt-2 mb-6 text-sm">
                조건에 맞는 시퀀스를 찾을 수 없습니다.
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setEquipmentFilter('');
                  setSmallEquipmentFilter('');
                  setCategory('all');
                  setSearchQuery('');
                  setSessionTypeFilter('all');
                }}
              >
                필터 초기화
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>새 시퀀스 만들기</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-semibold mb-1.5 block">시퀀스 제목 *</label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="예) 둔근 강화 리포머 시퀀스"
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-semibold mb-2 block">카테고리</label>
              <div className="flex gap-2">
                {(['classic', 'modern', 'rehab'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setNewCategory(cat)}
                    className={`px-4 py-2 rounded-lg border-2 text-sm font-medium transition-all
                      ${newCategory === cat ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'}`}
                  >
                    {CATEGORY_CONFIG[cat].label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-semibold mb-2 block">수업 유형</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNewSessionType('individual')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 text-sm font-medium transition-all
                    ${newSessionType === 'individual' ? 'border-green-500 bg-green-50 text-green-700' : 'border-border text-muted-foreground hover:border-green-300'}`}
                >
                  <User className="w-4 h-4" />개인 레슨
                </button>
                <button
                  type="button"
                  onClick={() => setNewSessionType('group')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 text-sm font-medium transition-all
                    ${newSessionType === 'group' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-border text-muted-foreground hover:border-blue-300'}`}
                >
                  <Users className="w-4 h-4" />그룹 레슨
                </button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>취소</Button>
            <Button onClick={handleCreate} disabled={!newTitle || createSequence.isPending}>만들기</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
