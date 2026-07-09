import React, { useState } from 'react';
import {
  useGetPayCalculation,
  useListPaySettings,
  useGetDashboardSummary,
} from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, Settings, Calculator, Coins, CalendarCheck, CalendarX, Users, Wallet, Building2 } from 'lucide-react';

export function Pay() {
  const currentDate = new Date();
  const [year, setYear] = useState(currentDate.getFullYear());
  const [month, setMonth] = useState(currentDate.getMonth() + 1);

  const { data: calculation, isLoading } = useGetPayCalculation({ year, month });
  const { data: settings } = useListPaySettings();
  const { data: summary } = useGetDashboardSummary();

  const years = Array.from({ length: 5 }).map((_, i) => currentDate.getFullYear() - i);
  const months = Array.from({ length: 12 }).map((_, i) => i + 1);

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden bg-muted/10">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">급여 정산</h1>
            <p className="text-sm text-muted-foreground mt-1">완료된 세션을 기준으로 예상 급여를 계산합니다.</p>
          </div>
          <Button variant="outline" className="gap-2">
            <Settings className="w-4 h-4" />
            정산 설정
          </Button>
        </header>

        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-5xl mx-auto space-y-8">

            {/* 이번 달 요약 통계 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="shadow-sm border-border/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">이번 달 완료 세션</CardTitle>
                  <CalendarCheck className="w-4 h-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary?.completedThisMonth ?? '-'}회</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    총 {summary?.sessionsThisMonth ?? '-'}회 예정
                  </p>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-border/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">이번 달 노쇼/취소</CardTitle>
                  <CalendarX className="w-4 h-4 text-destructive" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary?.noShowThisMonth ?? '-'}회</div>
                  <p className="text-xs text-muted-foreground mt-1">회원 관리에 유의하세요</p>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-border/50">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">총 회원 수</CardTitle>
                  <Users className="w-4 h-4 text-chart-2" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{summary?.totalMembers ?? '-'}명</div>
                </CardContent>
              </Card>

              <Card className="shadow-sm border-border/50 bg-primary text-primary-foreground">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-primary-foreground/80">이번 달 예상 급여</CardTitle>
                  <Wallet className="w-4 h-4 text-primary-foreground/80" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {summary?.netIncome != null ? summary.netIncome.toLocaleString() : '-'}원
                  </div>
                  <p className="text-xs text-primary-foreground/80 mt-1">(세후, 예상치)</p>
                </CardContent>
              </Card>
            </div>

            {/* 필터 영역 */}
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-card p-4 rounded-xl border shadow-sm">
              <div className="flex gap-2">
                <Select value={year.toString()} onValueChange={(v) => setYear(parseInt(v))}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue placeholder="연도" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.map(y => (
                      <SelectItem key={y} value={y.toString()}>{y}년</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={month.toString()} onValueChange={(v) => setMonth(parseInt(v))}>
                  <SelectTrigger className="w-[100px]">
                    <SelectValue placeholder="월" />
                  </SelectTrigger>
                  <SelectContent>
                    {months.map(m => (
                      <SelectItem key={m} value={m.toString()}>{m}월</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button className="gap-2" variant="secondary">
                <Download className="w-4 h-4" />
                명세서 다운로드
              </Button>
            </div>

            {isLoading ? (
              <div className="text-center py-20">계산 중...</div>
            ) : calculation ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* 메인 요약 */}
                <Card className="bg-primary text-primary-foreground border-0 shadow-md">
                  <CardContent className="p-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center md:text-left divide-y md:divide-y-0 md:divide-x divide-primary-foreground/20">
                      <div className="md:pr-8">
                        <p className="text-primary-foreground/80 font-medium mb-2">실 지급액 (세후)</p>
                        <h2 className="text-4xl font-bold">{calculation.netIncome.toLocaleString()}원</h2>
                      </div>
                      <div className="md:px-8 flex flex-col justify-center">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-primary-foreground/80">총 세션 수익</span>
                          <span className="font-semibold">{calculation.grossIncome.toLocaleString()}원</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-primary-foreground/70">세금 공제 (3.3%)</span>
                          <span className="text-primary-foreground/90">-{calculation.taxAmount.toLocaleString()}원</span>
                        </div>
                      </div>
                      <div className="md:pl-8 flex flex-col justify-center">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-primary-foreground/20 flex items-center justify-center">
                            <Calculator className="w-6 h-6 text-primary-foreground" />
                          </div>
                          <div>
                            <p className="text-sm text-primary-foreground/80">총 진행 세션</p>
                            <p className="text-xl font-bold">{calculation.privateCount + calculation.groupCount}회</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* 상세 내역 */}
                <Card className="shadow-sm">
                  <CardHeader className="border-b bg-muted/20">
                    <CardTitle className="text-lg">세션별 정산 내역</CardTitle>
                    <CardDescription>이번 달 완료된 세션의 상세 내역입니다.</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground bg-muted/30 border-b">
                          <tr>
                            <th className="px-6 py-4 font-medium">세션 종류</th>
                            <th className="px-6 py-4 font-medium text-right">진행 횟수</th>
                            <th className="px-6 py-4 font-medium text-right">건당 단가</th>
                            <th className="px-6 py-4 font-medium text-right">합계 금액</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y border-b">
                          {calculation.breakdown?.map((item, idx) => (
                            <tr key={idx} className="hover:bg-muted/10 transition-colors">
                              <td className="px-6 py-4 font-medium">{item.label}</td>
                              <td className="px-6 py-4 text-right">{item.count}회</td>
                              <td className="px-6 py-4 text-right text-muted-foreground">{item.ratePerSession.toLocaleString()}원</td>
                              <td className="px-6 py-4 text-right font-semibold">{item.subtotal.toLocaleString()}원</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-muted/5 font-semibold">
                          <tr>
                            <td className="px-6 py-4 text-right" colSpan={3}>총 세션 수익</td>
                            <td className="px-6 py-4 text-right text-primary">{calculation.grossIncome.toLocaleString()}원</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* 센터별 정산 */}
                {calculation.byCenter && calculation.byCenter.length > 0 && (
                  <Card className="shadow-sm">
                    <CardHeader className="border-b bg-muted/20">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-primary" />
                        센터별 정산 내역
                      </CardTitle>
                      <CardDescription>
                        각 수업에 지정한 센터를 우선하고, 지정하지 않은 수업은 회원의 소속 센터를 기준으로 나눠서 보여줍니다.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0 divide-y">
                      {calculation.byCenter.map((cb) => (
                        <div key={cb.center} className="p-6">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-base">{cb.center}</span>
                              <span className="text-xs text-muted-foreground">
                                (총 {cb.privateCount + cb.groupCount}회)
                              </span>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-bold text-primary">{cb.netIncome.toLocaleString()}원</p>
                              <p className="text-xs text-muted-foreground">
                                총 {cb.grossIncome.toLocaleString()}원 - 세금 {cb.taxAmount.toLocaleString()}원
                              </p>
                            </div>
                          </div>
                          <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-sm text-left">
                              <thead className="text-xs text-muted-foreground bg-muted/30 border-b">
                                <tr>
                                  <th className="px-4 py-2.5 font-medium">세션 종류</th>
                                  <th className="px-4 py-2.5 font-medium text-right">진행 횟수</th>
                                  <th className="px-4 py-2.5 font-medium text-right">건당 단가</th>
                                  <th className="px-4 py-2.5 font-medium text-right">합계 금액</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y">
                                {cb.breakdown.map((item, idx) => (
                                  <tr key={idx}>
                                    <td className="px-4 py-2.5">{item.label}</td>
                                    <td className="px-4 py-2.5 text-right">{item.count}회</td>
                                    <td className="px-4 py-2.5 text-right text-muted-foreground">{item.ratePerSession.toLocaleString()}원</td>
                                    <td className="px-4 py-2.5 text-right font-medium">{item.subtotal.toLocaleString()}원</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

              </div>
            ) : (
              <div className="text-center py-20 bg-card rounded-lg border border-dashed">
                <Coins className="w-12 h-12 mx-auto text-muted-foreground opacity-20 mb-4" />
                <h3 className="font-medium text-lg">정산 내역이 없습니다</h3>
                <p className="text-sm text-muted-foreground mt-1">해당 월에 완료된 세션이 없습니다.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
