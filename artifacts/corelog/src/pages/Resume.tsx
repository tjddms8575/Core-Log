import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { customFetch } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import { Printer, ExternalLink, Users, CalendarDays, BookOpen, Award } from 'lucide-react';


interface Certification { name: string; issuer: string; year: number; }
interface InstructorProfile {
  id: number; name: string; phone: string | null; email: string | null;
  photoUrl: string | null; bio: string | null; instagram: string | null; youtube: string | null;
  specialties: string[]; certifications: Certification[];
}
interface Workshop {
  id: number; title: string; heldAt: string; location: string | null;
  durationHours: number | null; participantCount: number | null; status: string;
}
interface CareerEntry {
  id: number; studioName: string; role: string; startDate: string;
  endDate: string | null; isCurrent: boolean; description: string | null;
}
interface ResumeData {
  profile: InstructorProfile; career: CareerEntry[]; workshops: Workshop[];
  stats: { totalMembers: number; totalCompletedSessions: number; totalWorkshops: number; totalSequences: number; };
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function Resume() {
  const { data, isLoading } = useQuery<ResumeData>({
    queryKey: ['portfolio-resume'],
    queryFn: () => customFetch('/api/portfolio/resume'),
  });

  const handlePrint = () => window.print();

  if (isLoading) {
    return (
      <Shell>
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground text-sm">불러오는 중...</p>
        </div>
      </Shell>
    );
  }

  const { profile, career, workshops, stats } = data ?? {
    profile: { name: '', specialties: [], certifications: [], bio: null, phone: null, email: null, instagram: null, youtube: null, id: 0 },
    career: [], workshops: [], stats: { totalMembers: 0, totalCompletedSessions: 0, totalWorkshops: 0, totalSequences: 0 },
  };

  const hasContent = profile.name || career.length > 0 || workshops.length > 0;

  return (
    <Shell>
      <>
        <style>{`
          @media print {
            aside, .resume-action-panel, header.resume-page-header { display: none !important; }
            main { display: block !important; }
            .resume-scroll-area { overflow: visible !important; height: auto !important; padding: 0 !important; background: white !important; }
            .resume-preview-card { box-shadow: none !important; border: none !important; max-width: 100% !important; padding: 24px !important; }
          }
        `}</style>
        <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden animate-in fade-in duration-500">
          <header className="resume-page-header px-8 py-6 border-b bg-card/50 flex-shrink-0 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">이력서</h1>
              <p className="text-sm text-muted-foreground mt-1">포트폴리오 데이터를 기반으로 자동 생성됩니다.</p>
            </div>
            <div className="flex gap-2">
              <Link href="/portfolio">
                <Button variant="outline" className="gap-2">
                  <ExternalLink className="w-4 h-4" />
                  포트폴리오 수정
                </Button>
              </Link>
              <Button onClick={handlePrint} className="gap-2">
                <Printer className="w-4 h-4" />
                인쇄 / PDF 저장
              </Button>
            </div>
          </header>

          <div className="resume-scroll-area flex-1 overflow-auto p-8 bg-muted/20">
            <div className="max-w-5xl mx-auto flex gap-6 items-start">

              {/* ── Left: Resume Preview ── */}
              <div className="flex-1">
                <div className="resume-preview-card bg-white rounded-xl border shadow-sm p-10 space-y-8">
                  {!hasContent ? (
                    <div className="text-center py-16 text-muted-foreground">
                      <p className="text-sm">포트폴리오에 정보를 입력하면 이력서가 자동 생성됩니다.</p>
                      <Link href="/portfolio">
                        <Button variant="link" className="mt-2">포트폴리오 작성하기</Button>
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* Header */}
                      <div className="border-b pb-6">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900">{profile.name || '이름 미입력'}</h1>
                        <p className="text-sm text-gray-500 mt-2 space-x-3">
                          {profile.phone && <span>{profile.phone}</span>}
                          {profile.email && <span>{profile.email}</span>}
                          {profile.instagram && <span>{profile.instagram}</span>}
                        </p>
                        {profile.specialties.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            {profile.specialties.map((s, i) => (
                              <span key={i} className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{s}</span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Bio */}
                      {profile.bio && (
                        <div>
                          <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">자기소개</h2>
                          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{profile.bio}</p>
                        </div>
                      )}

                      {/* Career */}
                      {career.length > 0 && (
                        <div>
                          <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-4">경력</h2>
                          <div className="space-y-4">
                            {career.map(c => (
                              <div key={c.id} className="flex gap-4">
                                <div className="text-xs text-gray-400 w-28 flex-shrink-0 pt-0.5">
                                  {formatDate(c.startDate)} ~{' '}
                                  {c.isCurrent ? '현재' : formatDate(c.endDate ?? '')}
                                </div>
                                <div className="flex-1">
                                  <p className="text-sm font-semibold text-gray-900">{c.role}</p>
                                  <p className="text-xs text-gray-500">{c.studioName}</p>
                                  {c.description && <p className="text-xs text-gray-600 mt-1 leading-relaxed">{c.description}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Certifications */}
                      {profile.certifications.length > 0 && (
                        <div>
                          <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">자격증 / 수료</h2>
                          <div className="space-y-1.5">
                            {profile.certifications.map((c, i) => (
                              <div key={i} className="flex items-center gap-2 text-sm">
                                <span className="font-medium text-gray-800">{c.name}</span>
                                <span className="text-gray-400 text-xs">— {c.issuer}</span>
                                <span className="text-gray-400 text-xs">({c.year})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Workshops */}
                      {workshops.length > 0 && (
                        <div>
                          <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">워크샵 진행 이력</h2>
                          <table className="w-full text-xs">
                            <thead>
                              <tr className="border-b text-gray-400">
                                <th className="text-left py-1.5 font-medium">날짜</th>
                                <th className="text-left py-1.5 font-medium">제목</th>
                                <th className="text-left py-1.5 font-medium">장소</th>
                                <th className="text-right py-1.5 font-medium">참가 인원</th>
                              </tr>
                            </thead>
                            <tbody>
                              {workshops.map(w => (
                                <tr key={w.id} className="border-b border-gray-50">
                                  <td className="py-1.5 text-gray-500">{w.heldAt}</td>
                                  <td className="py-1.5 text-gray-800 font-medium">{w.title}</td>
                                  <td className="py-1.5 text-gray-500">{w.location ?? '-'}</td>
                                  <td className="py-1.5 text-gray-500 text-right">{w.participantCount != null ? `${w.participantCount}명` : '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {/* Stats */}
                      <div className="border-t pt-6">
                        <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">활동 통계</h2>
                        <div className="grid grid-cols-4 gap-4 text-center">
                          {[
                            { label: '관리 회원', value: `${stats.totalMembers}명` },
                            { label: '누적 완료 세션', value: `${stats.totalCompletedSessions}회` },
                            { label: '워크샵', value: `${stats.totalWorkshops}회` },
                            { label: '수업 시퀀스', value: `${stats.totalSequences}개` },
                          ].map(s => (
                            <div key={s.label}>
                              <p className="text-lg font-bold text-gray-900">{s.value}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* ── Right: Action Panel ── */}
              <div className="resume-action-panel w-64 flex-shrink-0 space-y-4">
                <Card>
                  <CardContent className="p-4 space-y-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">작업</p>
                    <Button onClick={handlePrint} className="w-full gap-2">
                      <Printer className="w-4 h-4" />
                      인쇄 / PDF 저장
                    </Button>
                    <Link href="/portfolio">
                      <Button variant="outline" className="w-full gap-2">
                        <ExternalLink className="w-4 h-4" />
                        포트폴리오 수정
                      </Button>
                    </Link>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      이력서 내용은 포트폴리오 페이지에서 수정할 수 있습니다.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 space-y-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">활동 요약</p>
                    {[
                      { icon: Users, label: '관리 회원', value: `${stats.totalMembers}명` },
                      { icon: CalendarDays, label: '완료 세션', value: `${stats.totalCompletedSessions}회` },
                      { icon: Award, label: '워크샵', value: `${stats.totalWorkshops}회` },
                      { icon: BookOpen, label: '시퀀스', value: `${stats.totalSequences}개` },
                    ].map(({ icon: Icon, label, value }) => (
                      <div key={label} className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Icon className="w-3.5 h-3.5" />
                          {label}
                        </div>
                        <span className="text-sm font-semibold">{value}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>

            </div>
          </div>
        </div>
      </>
    </Shell>
  );
}
