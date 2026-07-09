import React, { useState, useEffect, useRef } from 'react';
import { useListSessions, useCopyWeekSessions, useUpdateSession } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  Mic,
  MicOff,
  CheckCircle2,
  AlertTriangle,
  Clock,
  User,
  MessageSquare,
  CalendarDays,
  Building2,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { startOfWeek, addDays, format, subWeeks, addWeeks, isSameDay } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { Session } from '@workspace/api-client-react';

// Status config
const STATUS_CONFIG = {
  scheduled: { label: '예약', color: 'bg-muted text-muted-foreground', dotColor: 'bg-muted-foreground' },
  completed: { label: '출석', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', dotColor: 'bg-green-500' },
  noshow: { label: '노쇼', color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', dotColor: 'bg-red-500' },
  cancelled: { label: '취소', color: 'bg-gray-100 text-gray-500 dark:bg-gray-800/50 dark:text-gray-400', dotColor: 'bg-gray-400' },
} as const;

type SessionStatus = keyof typeof STATUS_CONFIG;

// Web Speech API hook for STT
function useSpeechRecognition(onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  const startListening = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = 'ko-KR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      onTranscript(transcript);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  return { isListening, isSupported, startListening, stopListening };
}

export function Schedule() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [center, setCenter] = useState('');

  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }).map((_, i) => addDays(weekStart, i));

  const startDateStr = weekStart.toISOString();
  const endDateStr = addDays(weekStart, 6).toISOString();

  const { data: sessions, isLoading } = useListSessions({
    startDate: startDateStr,
    endDate: endDateStr,
  });

  const copyWeek = useCopyWeekSessions();
  const updateSession = useUpdateSession();

  const { isListening, isSupported, startListening, stopListening } = useSpeechRecognition(
    (transcript) => setFeedbackText((prev) => prev ? prev + ' ' + transcript : transcript)
  );

  // When week changes, snap selected day to the same weekday in the new week
  const handleWeekChange = (next: Date) => {
    const newWeekStart = startOfWeek(next, { weekStartsOn: 1 });
    const dayOfWeek = (selectedDay.getDay() + 6) % 7; // 0=Mon
    setSelectedDay(addDays(newWeekStart, dayOfWeek));
    setCurrentDate(next);
  };

  const handleCopyPrevWeek = () => {
    const prevWeekStart = subWeeks(weekStart, 1);
    copyWeek.mutate({
      data: {
        sourceWeekStart: prevWeekStart.toISOString(),
        targetWeekStart: weekStart.toISOString(),
      },
    });
  };

  const openSession = (session: Session) => {
    setSelectedSession(session);
    setNotes(session.notes ?? '');
    setFeedbackText(session.feedbackText ?? '');
    setCenter(session.center ?? '');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedSession(null);
  };

  const handleStatusChange = (newStatus: SessionStatus) => {
    if (!selectedSession) return;
    updateSession.mutate(
      { id: selectedSession.id, data: { status: newStatus } },
      { onSuccess: (updated) => setSelectedSession(updated) }
    );
  };

  const handleSaveNotes = () => {
    if (!selectedSession) return;
    updateSession.mutate(
      {
        id: selectedSession.id,
        data: {
          notes,
          feedbackText: feedbackText !== '' ? feedbackText : undefined,
          center: center.trim() || null,
        },
      },
      { onSuccess: () => closeModal() }
    );
  };

  const getSessionsForDay = (day: Date) => {
    if (!sessions) return [];
    return sessions
      .filter((s) => isSameDay(new Date(s.startTime), day))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  const currentStatus = (selectedSession?.status ?? 'scheduled') as SessionStatus;
  const statusInfo = STATUS_CONFIG[currentStatus];

  const selectedDaySessions = getSessionsForDay(selectedDay);

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">

        {/* ── Header ─────────────────────────────────────────────── */}
        <header className="px-4 md:px-6 py-3 border-b flex items-center justify-between bg-card flex-shrink-0 gap-3">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            <h1 className="text-lg md:text-xl font-bold tracking-tight shrink-0">스케줄</h1>
            <div className="flex items-center bg-muted rounded-md p-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => handleWeekChange(subWeeks(currentDate, 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="px-2 text-sm font-medium whitespace-nowrap">
                {format(weekStart, 'yyyy년 M월', { locale: ko })}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => handleWeekChange(addWeeks(currentDate, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs px-2 shrink-0"
              onClick={() => { setCurrentDate(new Date()); setSelectedDay(new Date()); }}
            >
              오늘
            </Button>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 h-7 text-xs px-2 hidden sm:flex"
              onClick={handleCopyPrevWeek}
              disabled={copyWeek.isPending}
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden md:inline">지난주 복사</span>
            </Button>
            <Button size="sm" className="gap-1.5 h-7 text-xs px-2">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden md:inline">일정 추가</span>
            </Button>
          </div>
        </header>

        {/* ══════════════════════════════════════════════════════════
            MOBILE: day-tab picker + session list
        ══════════════════════════════════════════════════════════ */}
        <div className="flex-1 flex flex-col overflow-hidden md:hidden">
          {/* Day tab row */}
          <div className="flex border-b bg-card flex-shrink-0">
            {weekDays.map((day) => {
              const daySessions = getSessionsForDay(day);
              const isToday = isSameDay(day, new Date());
              const isSelected = isSameDay(day, selectedDay);
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`flex-1 flex flex-col items-center py-2.5 gap-0.5 transition-colors relative
                    ${isSelected ? 'text-primary' : isToday ? 'text-primary/70' : 'text-muted-foreground'}`}
                >
                  <span className="text-[11px] font-medium">
                    {format(day, 'E', { locale: ko })}
                  </span>
                  <span className={`text-base font-bold leading-none w-8 h-8 flex items-center justify-center rounded-full
                    ${isSelected ? 'bg-primary text-primary-foreground' : isToday ? 'ring-2 ring-primary/40' : ''}`}>
                    {format(day, 'd')}
                  </span>
                  {/* session count dot */}
                  {daySessions.length > 0 && (
                    <span className={`text-[9px] font-semibold leading-none mt-0.5
                      ${isSelected ? 'text-primary' : 'text-muted-foreground/60'}`}>
                      {daySessions.length}
                    </span>
                  )}
                  {/* active underline */}
                  {isSelected && (
                    <span className="absolute bottom-0 left-2 right-2 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Session list for selected day */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
                불러오는 중...
              </div>
            ) : selectedDaySessions.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
                <CalendarDays className="w-10 h-10 opacity-20" />
                <p className="text-sm">이 날 예정된 수업이 없습니다.</p>
              </div>
            ) : (
              <div className="p-4 space-y-3">
                {selectedDaySessions.map((session) => {
                  const st = (session.status ?? 'scheduled') as SessionStatus;
                  const sc = STATUS_CONFIG[st];
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => openSession(session)}
                      className={`w-full text-left p-4 rounded-xl border shadow-sm transition-all active:scale-[0.98]
                        ${session.type === 'private'
                          ? 'bg-blue-50/60 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800'
                          : 'bg-primary/5 border-primary/20'}
                        ${st === 'completed' ? 'opacity-60' : ''}
                        ${st === 'noshow' || st === 'cancelled' ? 'opacity-40' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-base truncate">{session.title}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span className="text-sm text-muted-foreground">
                              {format(new Date(session.startTime), 'HH:mm')}
                              {' – '}
                              {format(new Date(session.endTime), 'HH:mm')}
                            </span>
                          </div>
                          {session.memberName && (
                            <div className="flex items-center gap-2 mt-1">
                              <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm text-muted-foreground truncate">{session.memberName}</span>
                            </div>
                          )}
                          {session.memberConditions && session.memberConditions.length > 0 && (
                            <div className="flex items-center gap-1.5 mt-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span className="text-xs text-amber-600 truncate">
                                {session.memberConditions.join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                        <span className={`shrink-0 text-xs px-2.5 py-1 rounded-full font-medium ${sc.color}`}>
                          {sc.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
            DESKTOP: 7-column calendar grid (unchanged)
        ══════════════════════════════════════════════════════════ */}
        <div className="flex-1 overflow-auto bg-muted/20 hidden md:block">
          <div className="grid grid-cols-7 min-w-[800px] h-full divide-x divide-border">
            {weekDays.map((day) => {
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
                    {daySessions.map((session) => {
                      const st = (session.status ?? 'scheduled') as SessionStatus;
                      const sc = STATUS_CONFIG[st];
                      return (
                        <div
                          key={session.id}
                          onClick={() => openSession(session)}
                          className={`p-2.5 rounded border text-sm cursor-pointer hover:shadow-sm transition-all
                            ${session.type === 'private'
                              ? 'bg-blue-50/50 border-blue-200 hover:border-blue-300 dark:bg-blue-950/20 dark:border-blue-800'
                              : 'bg-primary/5 border-primary/20 hover:border-primary/40'}
                            ${st === 'completed' ? 'opacity-70' : ''}
                            ${st === 'noshow' || st === 'cancelled' ? 'opacity-40' : ''}`}
                        >
                          <div className="font-semibold mb-1 truncate">{session.title}</div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(session.startTime), 'HH:mm')}
                            </span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${sc.color}`}>
                              {sc.label}
                            </span>
                          </div>
                          {session.memberConditions && session.memberConditions.length > 0 && (
                            <div className="mt-1 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
                              <span className="text-[10px] text-amber-600 truncate">
                                {session.memberConditions.join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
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

      {/* ── Session Detail Modal ──────────────────────────────────── */}
      <Dialog open={modalOpen} onOpenChange={(v) => !v && closeModal()}>
        <DialogContent className="max-w-md w-[calc(100vw-2rem)] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              {selectedSession?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedSession && (
            <div className="space-y-5">
              {/* Time & member info */}
              <div className="bg-muted/40 rounded-lg p-3 space-y-1.5 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {format(new Date(selectedSession.startTime), 'yyyy년 M월 d일 (E) HH:mm', { locale: ko })}
                    {' → '}
                    {format(new Date(selectedSession.endTime), 'HH:mm')}
                  </span>
                </div>
                {selectedSession.memberName && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>{selectedSession.memberName}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {selectedSession.type === 'private' ? '개인' : '그룹'}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Safety alert */}
              {selectedSession.memberConditions && selectedSession.memberConditions.length > 0 && (
                <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800 dark:text-amber-300">주의 질환</p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                      시퀀스 배정 시 금기사항을 확인하세요:
                    </p>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {selectedSession.memberConditions.map((c) => (
                        <Badge key={c} className="bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 text-[10px] border-amber-300">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Status change */}
              <div>
                <p className="text-sm font-semibold mb-2">출석 상태</p>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.entries(STATUS_CONFIG) as [SessionStatus, typeof STATUS_CONFIG[SessionStatus]][]).map(
                    ([key, cfg]) => (
                      <button
                        key={key}
                        onClick={() => handleStatusChange(key)}
                        disabled={updateSession.isPending}
                        className={`flex flex-col items-center gap-1.5 p-2.5 rounded-lg border-2 transition-all text-xs font-medium
                          ${currentStatus === key
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/40 bg-card'}`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${cfg.dotColor}`} />
                        {cfg.label}
                        {key === 'completed' && currentStatus !== 'completed' && (
                          <span className="text-[9px] text-muted-foreground leading-tight text-center">세션 차감</span>
                        )}
                      </button>
                    )
                  )}
                </div>
                {selectedSession.isDeducted && (
                  <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                    잔여 세션이 차감되었습니다.
                  </p>
                )}
              </div>

              {/* 진행 센터 */}
              <div>
                <Label htmlFor="session-center" className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-muted-foreground" />
                  진행 센터
                </Label>
                <Input
                  id="session-center"
                  value={center}
                  onChange={(e) => setCenter(e.target.value)}
                  placeholder="예) 강남센터 — 비워두면 회원의 소속 센터를 따릅니다"
                  className="text-sm"
                />
              </div>

              {/* Feedback / STT notes */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-muted-foreground" />
                    수업 피드백
                  </p>
                  {isSupported && (
                    <button
                      onClick={isListening ? stopListening : startListening}
                      className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border transition-all
                        ${isListening
                          ? 'bg-red-50 border-red-300 text-red-600 dark:bg-red-950/30 dark:border-red-800 dark:text-red-400 animate-pulse'
                          : 'bg-card border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}
                    >
                      {isListening
                        ? <><MicOff className="w-3.5 h-3.5" /> 중지</>
                        : <><Mic className="w-3.5 h-3.5" /> 음성 입력</>}
                    </button>
                  )}
                </div>
                <Textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder={isListening ? '🎤 듣고 있습니다...' : '수업 중 피드백을 입력하거나 음성으로 기록하세요.'}
                  className="resize-none text-sm"
                  rows={3}
                />
              </div>

              {/* General notes */}
              <div>
                <p className="text-sm font-semibold mb-2">메모</p>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="내부 메모..."
                  className="resize-none text-sm"
                  rows={2}
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="flex-1" onClick={closeModal}>닫기</Button>
                <Button
                  className="flex-1"
                  onClick={handleSaveNotes}
                  disabled={updateSession.isPending}
                >
                  {updateSession.isPending ? '저장 중...' : '저장'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Shell>
  );
}
