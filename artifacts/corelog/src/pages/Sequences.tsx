import React, { useState } from 'react';
import { useListSequences } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Filter, Clock } from 'lucide-react';
import { Link } from 'wouter';

export function Sequences() {
  const [equipmentFilter, setEquipmentFilter] = useState<string>('');
  
  const { data: sequences, isLoading } = useListSequences({
    equipment: equipmentFilter || undefined
  });

  const equipments = ['리포머', '캐딜락', '바렐', '체어', '매트'];

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">시퀀스 라이브러리</h1>
              <p className="text-sm text-muted-foreground mt-1">자주 사용하는 운동 시퀀스를 저장하고 불러오세요.</p>
            </div>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              새 시퀀스 만들기
            </Button>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="시퀀스 검색..." className="pl-9" />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide">
              <Button 
                variant={equipmentFilter === '' ? 'default' : 'outline'} 
                size="sm" 
                onClick={() => setEquipmentFilter('')}
                className="rounded-full"
              >
                전체
              </Button>
              {equipments.map(eq => (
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
              {[1, 2, 3, 4].map(i => (
                <Card key={i} className="h-48 animate-pulse bg-muted/50 border-0" />
              ))}
            </div>
          ) : sequences && sequences.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {sequences.map(seq => (
                <Link key={seq.id} href={`/sequences/${seq.id}`}>
                  <Card className="h-full flex flex-col hover:border-primary/50 transition-all cursor-pointer group hover:shadow-md">
                    <CardContent className="p-5 flex-1">
                      <div className="flex justify-between items-start mb-3">
                        <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2">{seq.title}</h3>
                      </div>
                      
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                        {seq.description || '설명 없음'}
                      </p>
                      
                      <div className="space-y-2 mt-auto">
                        {seq.equipment && seq.equipment.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {seq.equipment.map(eq => (
                              <Badge key={eq} variant="secondary" className="text-[10px] bg-primary/10 text-primary font-medium hover:bg-primary/20">
                                {eq}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {seq.targetMuscles && seq.targetMuscles.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {seq.targetMuscles.map(m => (
                              <Badge key={m} variant="outline" className="text-[10px] text-muted-foreground">
                                {m}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </CardContent>
                    <CardFooter className="px-5 py-3 border-t bg-muted/10 flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {seq.durationMinutes ? `${seq.durationMinutes}분` : '-'}
                      </div>
                      <div>
                        운동 {seq.exercises?.length || 0}개
                      </div>
                    </CardFooter>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-xl border border-dashed">
              <Filter className="w-12 h-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="text-lg font-medium">검색된 시퀀스가 없습니다</h3>
              <p className="text-muted-foreground mt-2 mb-6 text-sm">조건에 맞는 시퀀스를 찾을 수 없습니다.</p>
              <Button variant="outline" onClick={() => setEquipmentFilter('')}>
                필터 초기화
              </Button>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
