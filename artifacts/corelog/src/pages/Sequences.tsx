import React, { useState } from 'react';
import { useListSequences } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Plus, Filter, Clock, AlertTriangle } from 'lucide-react';
import { Link } from 'wouter';

type Category = 'all' | 'classic' | 'modern' | 'rehab';

const CATEGORY_CONFIG = {
  all: { label: '전체' },
  classic: { label: '클래식', description: '오리지널 오더 기반' },
  modern: { label: '모던', description: '소도구 활용 시퀀스' },
  rehab: { label: '재활', description: '원인-평가-솔루션 프로토콜' },
} as const;

export function Sequences() {
  const [category, setCategory] = useState<Category>('all');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: sequences, isLoading } = useListSequences({
    equipment: equipmentFilter || undefined,
    category: category !== 'all' ? category : undefined,
  });

  const equipments = ['리포머', '캐딜락', '바렐', '체어', '매트'];

  // Client-side search filter
  const filtered = sequences?.filter((seq) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      seq.title.toLowerCase().includes(q) ||
      seq.description?.toLowerCase().includes(q) ||
      seq.tags?.some((t) => t.toLowerCase().includes(q)) ||
      seq.targetMuscles?.some((m) => m.toLowerCase().includes(q))
    );
  });

  const categoryBorderColor: Record<string, string> = {
    classic: 'border-t-chart-2',
    modern: 'border-t-primary',
    rehab: 'border-t-amber-500',
  };

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">시퀀스 라이브러리</h1>
              <p className="text-sm text-muted-foreground mt-1">
                자주 사용하는 운동 시퀀스를 저장하고 불러오세요.
              </p>
            </div>
            <Button className="gap-2">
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

          {/* Search + equipment filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="시퀀스 검색... (#태그, 근육, 제목)"
                className="pl-9"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
              <Button
                variant={equipmentFilter === '' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setEquipmentFilter('')}
                className="rounded-full"
              >
                전체 기구
              </Button>
              {equipments.map((eq) => (
                <Button
                  key={eq}
                  variant={equipmentFilter === eq ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setEquipmentFilter(eq === equipmentFilter ? '' : eq)}
                  className="rounded-full whitespace-nowrap"
                >
                  {eq}
                </Button>
              ))}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="h-48 animate-pulse bg-muted/50 border-0" />
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filtered.map((seq) => {
                const cat = seq.category ?? 'classic';
                const borderColor = categoryBorderColor[cat] ?? 'border-t-muted';
                return (
                  <Link key={seq.id} href={`/sequences/${seq.id}`}>
                    <Card
                      className={`h-full flex flex-col hover:border-primary/50 transition-all cursor-pointer group hover:shadow-md border-t-4 ${borderColor}`}
                    >
                      <CardContent className="p-5 flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2">
                            {seq.title}
                          </h3>
                          <Badge
                            variant="outline"
                            className="text-[10px] shrink-0 ml-2"
                          >
                            {CATEGORY_CONFIG[cat as Category]?.label ?? cat}
                          </Badge>
                        </div>

                        <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                          {seq.description || '설명 없음'}
                        </p>

                        <div className="space-y-2 mt-auto">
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
                          {/* Equipment */}
                          {seq.equipment && seq.equipment.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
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
                  setCategory('all');
                  setSearchQuery('');
                }}
              >
                필터 초기화
              </Button>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
