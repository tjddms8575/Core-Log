import React, { useState } from 'react';
import {
  useGetMember,
  useGetMemberSessionSummary,
  useListSoapNotes,
  useListBodyAssessments,
} from '@workspace/api-client-react';
import type { SoapNote } from '@workspace/api-client-react';
import { MemberFormDialog } from '@/components/members/MemberFormDialog';
import { SoapNoteFormDialog } from '@/components/soap/SoapNoteFormDialog';
import { BodyAssessmentFormDialog } from '@/components/body/BodyAssessmentFormDialog';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit2, Plus, Calendar, FileText, Image as ImageIcon, Sparkles, Building2 } from 'lucide-react';
import { AiRecommendModal } from '@/components/ai/AiRecommendModal';
import { Link } from 'wouter';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import {
  ASSESSMENT_VIEWS,
  ASSESSMENT_VIEW_LABEL,
  STATIC_ASSESSMENT_ITEMS,
  LEVEL_BADGE_CLASS,
  type AssessmentView,
  type StaticAssessmentEntry,
} from '@/lib/staticAssessmentItems';

export function MemberDetail({ params }: { params: { id: string } }) {
  const memberId = Number(params.id);
  const [activeTab, setActiveTab] = useState('soap');
  const [showAiModal, setShowAiModal] = useState(false);

  // 회원 정보 수정
  const [showEditMember, setShowEditMember] = useState(false);

  // SOAP 노트 폼
  const [showSoapForm, setShowSoapForm] = useState(false);
  const [editingNote, setEditingNote] = useState<SoapNote | undefined>(undefined);

  // 체형 분석 폼
  const [showBodyForm, setShowBodyForm] = useState(false);

  const { data: member, isLoading: isLoadingMember } = useGetMember(memberId);
  const { data: summary } = useGetMemberSessionSummary(memberId);
  const { data: soapNotes } = useListSoapNotes({ memberId });
  const { data: assessments } = useListBodyAssessments({ memberId });

  const openNewSoap = () => { setEditingNote(undefined); setShowSoapForm(true); };
  const openEditSoap = (note: SoapNote) => { setEditingNote(note); setShowSoapForm(true); };

  if (isLoadingMember) {
    return <Shell><div className="p-8">로딩 중...</div></Shell>;
  }

  if (!member) {
    return <Shell><div className="p-8">회원을 찾을 수 없습니다.</div></Shell>;
  }

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden bg-muted/20">
        <header className="px-6 py-4 bg-card border-b flex items-center justify-between sticky top-0 z-10 flex-shrink-0">
          <div className="flex items-center gap-4">
            <Link href="/members" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-bold">{member.name}</h1>
                {member.center && (
                  <Badge variant="outline" className="font-normal text-xs gap-1">
                    <Building2 className="w-3 h-3" />
                    {member.center}
                  </Badge>
                )}
                <div className="flex gap-1.5">
                  {member.conditions?.map((c) => (
                    <Badge key={c} variant="secondary" className="font-normal text-xs">
                      {c}
                    </Badge>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                {member.phone} • {member.email || '이메일 없음'} •{' '}
                {member.joinedAt
                  ? format(new Date(member.joinedAt), 'yyyy년 M월 d일 가입')
                  : ''}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => setShowEditMember(true)}>
            <Edit2 className="w-4 h-4" />
            회원 정보 수정
          </Button>
        </header>

        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Session summary widgets */}
            {summary && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="shadow-sm">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">잔여 세션</p>
                      <p className="text-2xl font-bold text-primary">
                        {summary.remainingSessions}회
                      </p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-primary" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">완료된 세션</p>
                      <p className="text-2xl font-bold">{summary.totalCompleted}회</p>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">노쇼</p>
                      <p className="text-2xl font-bold text-destructive">{summary.noShowCount}회</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">취소</p>
                      <p className="text-2xl font-bold">{summary.cancelledCount}회</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="soap" className="gap-2">
                  <FileText className="w-4 h-4" />
                  특이사항
                </TabsTrigger>
                <TabsTrigger value="body" className="gap-2">
                  <ImageIcon className="w-4 h-4" />
                  체형 분석
                </TabsTrigger>
              </TabsList>

              <div className="mt-6">
                {/* SOAP Notes tab */}
                <TabsContent
                  value="soap"
                  className="m-0 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">차트 기록</h3>
                    <Button size="sm" className="gap-2" onClick={openNewSoap}>
                      <Plus className="w-4 h-4" />
                      새 기록 작성
                    </Button>
                  </div>

                  {soapNotes && soapNotes.length > 0 ? (
                    <div className="space-y-4">
                      {soapNotes.map((note) => (
                        <Card key={note.id} className="shadow-sm">
                          <CardHeader className="py-4 border-b bg-muted/20 flex flex-row items-center justify-between">
                            <CardTitle className="text-base font-medium flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-muted-foreground" />
                              {format(
                                new Date(note.sessionDate),
                                'yyyy년 M월 d일 (E)',
                                { locale: ko }
                              )}
                              {note.sessionTime && (
                                <span className="text-sm font-normal text-muted-foreground">
                                  {note.sessionTime}
                                </span>
                              )}
                            </CardTitle>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8"
                              onClick={() => openEditSoap(note)}
                            >
                              수정
                            </Button>
                          </CardHeader>
                          <CardContent className="p-5 space-y-4">
                            {note.exercisesDone && note.exercisesDone.length > 0 && (
                              <div>
                                <h4 className="text-sm font-bold text-foreground/80 mb-2">
                                  진행한 운동
                                </h4>
                                <div className="space-y-2">
                                  {Object.entries(
                                    note.exercisesDone.reduce<Record<string, string[]>>((acc, ex) => {
                                      (acc[ex.equipment] ??= []).push(ex.name);
                                      return acc;
                                    }, {})
                                  ).map(([equipment, names]) => (
                                    <div key={equipment} className="flex gap-2 items-start">
                                      <Badge variant="outline" className="shrink-0 mt-0.5 font-medium">
                                        {equipment}
                                      </Badge>
                                      <div className="flex flex-wrap gap-1.5">
                                        {names.map((name) => (
                                          <Badge
                                            key={name}
                                            variant="secondary"
                                            className="text-xs font-normal bg-primary/10 text-primary"
                                          >
                                            {name}
                                          </Badge>
                                        ))}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            <div>
                              <h4 className="text-sm font-bold text-foreground/80 mb-1.5">
                                평가 및 회원 특이사항
                              </h4>
                              <p className="text-sm whitespace-pre-wrap">
                                {note.memo || '-'}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 bg-card rounded-lg border border-dashed shadow-sm">
                      <FileText className="w-10 h-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                      <h3 className="font-medium">작성된 기록이 없습니다</h3>
                      <p className="text-sm text-muted-foreground mt-1 mb-4">
                        회원의 상태와 진행 상황을 기록해보세요.
                      </p>
                      <Button variant="outline" size="sm" onClick={openNewSoap}>
                        첫 기록 작성하기
                      </Button>
                    </div>
                  )}
                </TabsContent>

                {/* Body Assessment tab */}
                <TabsContent
                  value="body"
                  className="m-0 space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300"
                >
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">체형평가 기록</h3>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-400"
                        onClick={() => setShowAiModal(true)}
                      >
                        <Sparkles className="w-4 h-4" />
                        AI 운동 추천
                      </Button>
                      <Button size="sm" className="gap-2" onClick={() => setShowBodyForm(true)}>
                        <Plus className="w-4 h-4" />
                        새 평가 추가
                      </Button>
                    </div>
                  </div>

                  {assessments && assessments.length > 0 ? (
                    <div className="space-y-5">
                      {[...assessments].reverse().map((assessment) => {
                        const abnormalItems = (assessment.staticAssessment ?? []).filter(
                          (item): item is StaticAssessmentEntry => item.level !== '정상'
                        );
                        return (
                          <Card key={assessment.id} className="overflow-hidden shadow-sm">
                            <CardHeader className="py-3 bg-muted/20 border-b">
                              <CardTitle className="text-sm font-medium flex items-center justify-between">
                                <span className="flex items-center gap-2">
                                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                                  {format(
                                    new Date(assessment.assessmentDate),
                                    'yyyy년 M월 d일',
                                    { locale: ko }
                                  )}
                                </span>
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="p-4 space-y-4">
                              {/* 정면/측면/후면 사진 3컷 */}
                              <div className="grid grid-cols-3 gap-3">
                                {ASSESSMENT_VIEWS.map((view) => {
                                  const url = (
                                    { front: assessment.frontPhotoUrl, side: assessment.sidePhotoUrl, back: assessment.backPhotoUrl } as Record<
                                      AssessmentView,
                                      string | null | undefined
                                    >
                                  )[view];
                                  return (
                                    <div key={view} className="relative aspect-[3/4] rounded-lg overflow-hidden bg-muted">
                                      {url ? (
                                        <img src={url} alt={ASSESSMENT_VIEW_LABEL[view]} className="w-full h-full object-cover" />
                                      ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/50 text-xs">
                                          사진 없음
                                        </div>
                                      )}
                                      <div className="absolute top-1.5 left-1.5 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded font-semibold">
                                        {ASSESSMENT_VIEW_LABEL[view]}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              {/* 정적평가 이상 소견 요약 */}
                              {abnormalItems.length > 0 && (
                                <div className="space-y-1.5">
                                  <p className="text-xs font-semibold text-muted-foreground">정적평가 소견</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {abnormalItems.map((item) => {
                                      const def = STATIC_ASSESSMENT_ITEMS[item.view as AssessmentView]?.find((i) => i.key === item.key);
                                      return (
                                        <Badge
                                          key={`${item.view}-${item.key}`}
                                          className={`font-normal text-xs border-0 ${LEVEL_BADGE_CLASS[item.level as keyof typeof LEVEL_BADGE_CLASS]}`}
                                        >
                                          {def?.label ?? item.key} · {item.level}
                                        </Badge>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* 금기 질환 태그 */}
                              {assessment.conditions && assessment.conditions.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {assessment.conditions.map((c) => (
                                    <Badge key={c} variant="secondary" className="font-normal text-xs">
                                      {c}
                                    </Badge>
                                  ))}
                                </div>
                              )}

                              {assessment.notes && (
                                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{assessment.notes}</p>
                              )}
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-16 bg-card rounded-lg border border-dashed shadow-sm">
                      <ImageIcon className="w-10 h-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                      <h3 className="font-medium">등록된 체형평가가 없습니다</h3>
                      <p className="text-sm text-muted-foreground mt-1 mb-4">
                        정면·측면·후면 사진과 정적평가를 기록해보세요.
                      </p>
                      <Button variant="outline" size="sm" onClick={() => setShowBodyForm(true)}>
                        첫 평가 등록하기
                      </Button>
                    </div>
                  )}
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <MemberFormDialog open={showEditMember} onOpenChange={setShowEditMember} member={member} />
      <SoapNoteFormDialog
        open={showSoapForm}
        onOpenChange={v => { setShowSoapForm(v); if (!v) setEditingNote(undefined); }}
        memberId={memberId}
        note={editingNote}
      />
      <BodyAssessmentFormDialog
        open={showBodyForm}
        onOpenChange={setShowBodyForm}
        memberId={memberId}
        memberConditions={member.conditions ?? []}
      />
      <AiRecommendModal
        open={showAiModal}
        onOpenChange={setShowAiModal}
        memberName={member.name}
        conditions={member.conditions ?? []}
        bodyAssessmentNotes={
          assessments && assessments.length > 0 ? assessments[assessments.length - 1]?.notes ?? '' : ''
        }
        sessionType="individual"
        onApply={() => setShowAiModal(false)}
      />
    </Shell>
  );
}
