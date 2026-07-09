import React from 'react';
import { useGetDashboardSummary } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, CalendarCheck, CalendarX, Wallet, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';

export function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary();

  if (isLoading) {
    return (
      <Shell>
        <div className="p-8 flex items-center justify-center h-full">
          <p className="text-muted-foreground">데이터를 불러오는 중입니다...</p>
        </div>
      </Shell>
    );
  }

  if (!summary) return null;

  return (
    <Shell>
      <div className="flex-1 overflow-auto">
        <div className="p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <header>
            <h1 className="text-3xl font-bold tracking-tight">어제보다 한 걸음 더 나아갈 오늘을 응원합니다.</h1>
            <p className="text-muted-foreground mt-2">기록이 모여 만들어낼 새로운 인사이트를 확인해 보세요.</p>
          </header>

          {/* 오늘의 일정 — 최상단 */}
          <Card className="shadow-sm border-border/50">
            <CardHeader>
              <CardTitle>오늘의 일정</CardTitle>
              <CardDescription>오늘 예정된 세션입니다.</CardDescription>
            </CardHeader>
            <CardContent>
              {summary.upcomingToday && summary.upcomingToday.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {summary.upcomingToday.map(session => (
                    <div key={session.id} className="flex items-center gap-3 p-3 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors">
                      <div className="w-1.5 h-full min-h-[40px] rounded-full bg-primary flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate text-sm">{session.title}</p>
                        <div className="flex gap-2 items-center text-xs text-muted-foreground mt-0.5">
                          <span>{new Date(session.startTime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} ~ {new Date(session.endTime).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span>•</span>
                          <span>{session.type === 'private' ? '개인' : '그룹'}</span>
                        </div>
                      </div>
                      {session.memberId && (
                        <Link href={`/members/${session.memberId}`} className="text-xs text-primary font-medium px-2.5 py-1 rounded bg-primary/10 hover:bg-primary/20 transition-colors shrink-0">
                          차트
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-28 text-center text-muted-foreground">
                  <CalendarCheck className="w-8 h-8 mb-3 opacity-20" />
                  <p>오늘 예정된 일정이 없습니다.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="shadow-sm border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">이번 달 완료 세션</CardTitle>
                <CalendarCheck className="w-4 h-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.completedThisMonth}회</div>
                <p className="text-xs text-muted-foreground mt-1">
                  총 {summary.sessionsThisMonth}회 예정
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">이번 달 노쇼/취소</CardTitle>
                <CalendarX className="w-4 h-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.noShowThisMonth}회</div>
                <p className="text-xs text-muted-foreground mt-1">
                  회원 관리에 유의하세요
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-border/50">
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">총 회원 수</CardTitle>
                <Users className="w-4 h-4 text-chart-2" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary.totalMembers}명</div>
              </CardContent>
            </Card>

            <Link href="/pay" className="block">
              <Card className="shadow-sm border-border/50 bg-primary text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer h-full">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-primary-foreground/80">이번 달 예상 급여</CardTitle>
                  <Wallet className="w-4 h-4 text-primary-foreground/80" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary.netIncome.toLocaleString()}원</div>
                  <p className="text-xs text-primary-foreground/80 mt-1">
                    (세후, 예상치)
                  </p>
                </CardContent>
              </Card>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
            <Card className="shadow-sm border-border/50 flex flex-col">
              <CardHeader>
                <CardTitle>세션 임박 회원</CardTitle>
                <CardDescription>잔여 세션이 3회 이하인 회원입니다.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                {summary.lowSessionMembers && summary.lowSessionMembers.length > 0 ? (
                  <div className="space-y-4">
                    {summary.lowSessionMembers.map(member => (
                      <div key={member.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-semibold text-sm">
                            {member.name.substring(0, 1)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{member.name}</p>
                            <p className="text-xs text-muted-foreground">{member.phone || '연락처 없음'}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-semibold text-destructive">{member.remainingSessions}회 남음</p>
                            <p className="text-xs text-muted-foreground">총 {member.totalSessions}회</p>
                          </div>
                          <Link href={`/members/${member.id}`} className="text-muted-foreground hover:text-foreground">
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-center text-muted-foreground">
                    <Users className="w-8 h-8 mb-3 opacity-20" />
                    <p>세션이 임박한 회원이 없습니다.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Shell>
  );
}
