import React, { useState } from 'react';
import { useListSessions, useCopyWeekSessions } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Copy, Plus } from 'lucide-react';
import { startOfWeek, addDays, format, subWeeks, addWeeks, isSameDay } from 'date-fns';
import { ko } from 'date-fns/locale';

export function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Start week on Monday
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));
  
  const startDateStr = weekStart.toISOString();
  const endDateStr = addDays(weekStart, 6).toISOString();
  
  const { data: sessions, isLoading } = useListSessions({ 
    startDate: startDateStr, 
    endDate: endDateStr 
  });

  const copyWeek = useCopyWeekSessions();

  const handleCopyPrevWeek = () => {
    const prevWeekStart = subWeeks(weekStart, 1);
    copyWeek.mutate({
      data: {
        sourceWeekStart: prevWeekStart.toISOString(),
        targetWeekStart: weekStart.toISOString()
      }
    });
  };

  const getSessionsForDay = (day: Date) => {
    if (!sessions) return [];
    return sessions.filter(s => isSameDay(new Date(s.startTime), day))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <header className="px-6 py-4 border-b flex items-center justify-between bg-card flex-shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight">스케줄</h1>
            <div className="flex items-center bg-muted rounded-md p-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCurrentDate(subWeeks(currentDate, 1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="px-3 text-sm font-medium">
                {format(weekStart, 'yyyy년 M월')}
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCurrentDate(addWeeks(currentDate, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>오늘</Button>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2" onClick={handleCopyPrevWeek} disabled={copyWeek.isPending}>
              <Copy className="w-4 h-4" />
              지난주 복사
            </Button>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              일정 추가
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-auto bg-muted/20">
          <div className="grid grid-cols-7 min-w-[800px] h-full divide-x divide-border">
            {weekDays.map(day => {
              const daySessions = getSessionsForDay(day);
              const isToday = isSameDay(day, new Date());
              
              return (
                <div key={day.toISOString()} className="flex flex-col h-full bg-card/50">
                  <div className={`p-3 border-b text-center flex-shrink-0 ${isToday ? 'bg-primary/5 border-primary/20' : ''}`}>
                    <p className={`text-xs font-medium ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>
                      {format(day, 'E', { locale: ko })}
                    </p>
                    <p className={`text-xl font-bold mt-1 ${isToday ? 'text-primary' : ''}`}>
                      {format(day, 'd')}
                    </p>
                  </div>
                  
                  <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                    {daySessions.map(session => (
                      <div 
                        key={session.id} 
                        className={`p-2.5 rounded border text-sm cursor-pointer hover:shadow-sm transition-all
                          ${session.type === 'private' 
                            ? 'bg-blue-50/50 border-blue-200 hover:border-blue-300 dark:bg-blue-950/20 dark:border-blue-800' 
                            : 'bg-primary/5 border-primary/20 hover:border-primary/40'
                          }
                          ${session.status === 'completed' ? 'opacity-60' : ''}
                          ${session.status === 'noshow' || session.status === 'cancelled' ? 'opacity-40 line-through' : ''}
                        `}
                      >
                        <div className="font-semibold mb-1 truncate">{session.title}</div>
                        <div className="text-xs text-muted-foreground flex justify-between">
                          <span>{format(new Date(session.startTime), 'HH:mm')}</span>
                          <span className="capitalize opacity-80">{session.type === 'private' ? '개인' : '그룹'}</span>
                        </div>
                      </div>
                    ))}
                    
                    <div className="h-10 border border-dashed border-transparent hover:border-border rounded flex items-center justify-center cursor-pointer text-muted-foreground/0 hover:text-muted-foreground transition-all">
                      <Plus className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Shell>
  );
}
