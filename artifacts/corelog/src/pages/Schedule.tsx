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
  XCircle,
  AlertTriangle,
  Clock,
  User,
  MessageSquare,
} from 'lucide-react';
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
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [notes, setNotes] = useState('');
  const [feedbackText, setFeedbackText] = useState('');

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
      {
        onSuccess: (updated) => {
          setSelectedSession(updated);
        },
      }
    );
  };

  const handleSaveNotes = () => {
    if (!selectedSession) return;
    // Pass null explicitly to allow clearing feedback; undefined skips the field
    updateSession.mutate(
      {
        id: selectedSession.id,
        data: {
          notes,
          feedbackText: feedbackText !== '' ? feedbackText : undefined,
        },
      },
      {
        onSuccess: () => closeModal(),
      }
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

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        {/* Header */}
        <header className="px-6 py-4 border-b flex items-center justify-between bg-card flex-shrink-0">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold tracking-tight">스케줄</h1>
            <div className="flex items-center bg-muted rounded-md p-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setCurrentDate(subWeeks(currentDate, 1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="px-3 text-sm font-medium">
                {format(weekStart, 'yyyy년 M월')}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setCurrentDate(addWeeks(currentDate, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentDate(new Date())}
            >
              오늘
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleCopyPrevWeek}
              disabled={copyWeek.isPending}
            >
              <Copy className="w-4 h-4" />
              지난주 복사
            </Button>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              일정 추가
            </Button>
          </div>
        </header>

        {/* Calendar grid */}
        <div className="flex-1 overflow-auto bg-muted/20">
          <div className="grid grid-cols-7 min-w-[800px] h-full divide-x divide-border">
            {weekDays.map((day) => {
              const daySessions = getSessionsForDay(day);
              const isToday = isSameDay(day, new Date());

              return (
                <div
                  key={day.toISOString()}
                  className="flex flex-col h-full bg-card/50"
                >
                  <div
                    className={`p-3 border-b text-center flex-shrink-0 ${
                      isToday ? 'bg-primary/5 border-primary/20' : ''
                    }`}
                  >
                    <p
                      className={`text-xs font-medium ${
                        isToday ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    >
                      {format(day, 'E', { locale: ko })}
                    </p>
                    <p
                      className={`text-xl font-bold mt-1 ${
                        isToday ? 'text-primary' : ''
                      }`}
                    >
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
                            ${
                              session.type === 'private'
                                ? 'bg-blue-50/50 border-blue-200 hover:border-blue-300 dark:bg-blue-950/20 dark:border-blue-800'
                                : 'bg-primary/5 border-primary/20 hover:border-primary/40'
                            }
                            ${st === 'completed' ? 'opacity-70' : ''}
                            ${st === 'noshow' || st === 'cancelled' ? 'opacity-40' : ''}
                          `}
                        >
                          <div className="font-semibold mb-1 truncate">
                            {session.title}
                          </div>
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
                              <AlertTriangle className="w-3 h-3 text-amber-500 flex-shrink-0" />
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

      {/* Session Detail Modal */}
      <Dialog open={modalOpen} onOpenChange={(v) => !v && closeModal()}>
        <DialogContent className="max-w-md">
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
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {format(new Date(selectedSession.startTime), 'yyyy년 M월 d일 (E) HH:mm', { locale: ko })}
                    {' → '}
                    {format(new Date(selectedSession.endTime), 'HH:mm')}
                  </span>
                </div>
                {selectedSession.memberName && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User className="w-3.5 h-3.5" />
                    <span>{selectedSession.memberName}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                      {selectedSession.type === 'private' ? '개인' : '그룹'}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Safety alert: member conditions */}
              {selectedSession.memberConditions && selectedSession.memberConditions.length > 0 && (
                <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                  <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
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
                          ${
                            currentStatus === key
                              ? 'border-primary bg-primary/5'
                              : 'border-border hover:border-primary/40 bg-card'
                          }
                        `}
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
                        ${
                          isListening
                            ? 'bg-red-50 border-red-300 text-red-600 dark:bg-red-950/30 dark:border-red-800 dark:text-red-400 animate-pulse'
                            : 'bg-card border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'
                        }
                      `}
                    >
                      {isListening ? (
                        <><MicOff className="w-3.5 h-3.5" /> 중지</>
                      ) : (
                        <><Mic className="w-3.5 h-3.5" /> 음성 입력</>
                      )}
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
                <Button variant="outline" className="flex-1" onClick={closeModal}>
                  닫기
                </Button>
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
