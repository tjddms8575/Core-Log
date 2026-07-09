import React, { useState } from 'react';
import { useListWorkshops, useCreateWorkshop, useDeleteWorkshop, getListWorkshopsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Shell } from '@/components/layout/Shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Search, BookOpen, MapPin, Clock, Trash2, ChevronRight } from 'lucide-react';
import { Link } from 'wouter';

export function Workshops() {
  const queryClient = useQueryClient();
  const { data: workshops, isLoading } = useListWorkshops();
  const createWorkshop = useCreateWorkshop();
  const deleteWorkshop = useDeleteWorkshop();

  const invalidateList = () => queryClient.invalidateQueries({ queryKey: getListWorkshopsQueryKey() });

  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const filtered = workshops?.filter((w) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      w.title.toLowerCase().includes(q) ||
      w.location?.toLowerCase().includes(q) ||
      w.notes?.toLowerCase().includes(q)
    );
  });

  const handleCreate = () => {
    if (!newTitle || !newDate) return;
    createWorkshop.mutate(
      { data: { title: newTitle, heldAt: newDate, location: newLocation || undefined, notes: newNotes || undefined } },
      {
        onSuccess: () => {
          invalidateList();
          setShowCreate(false);
          setNewTitle('');
          setNewDate('');
          setNewLocation('');
          setNewNotes('');
        },
      }
    );
  };

  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">워크샵 노트</h1>
              <p className="text-sm text-muted-foreground mt-1">
                수강한 워크샵의 내용, 사진, 메모를 기록하세요.
              </p>
            </div>
            <Button className="gap-2" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4" />
              새 워크샵 추가
            </Button>
          </div>
          <div className="relative max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="워크샵 검색..."
              className="pl-9"
            />
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8">
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-muted/50 animate-pulse" />
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="space-y-3">
              {filtered.map((w) => (
                <div
                  key={w.id}
                  className="group bg-card border rounded-xl hover:border-primary/50 hover:shadow-md transition-all"
                >
                  <Link href={`/workshops/${w.id}`} className="flex items-center gap-4 p-5">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <BookOpen className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-base group-hover:text-primary transition-colors truncate">
                          {w.title}
                        </h3>
                        {w.photoUrls && w.photoUrls.length > 0 && (
                          <Badge variant="secondary" className="text-[10px] shrink-0">
                            사진 {w.photoUrls.length}장
                          </Badge>
                        )}
                        {w.canvasData && (
                          <Badge variant="secondary" className="text-[10px] shrink-0 bg-violet-100 text-violet-700">
                            드로잉
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{w.heldAt}</span>
                        {w.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {w.location}
                          </span>
                        )}
                        {w.durationHours && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {w.durationHours}시간
                          </span>
                        )}
                      </div>
                      {w.notes && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{w.notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDeleteTarget(w.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-xl border border-dashed">
              <BookOpen className="w-12 h-12 text-muted-foreground opacity-20 mb-4" />
              <h3 className="text-lg font-medium">워크샵 기록이 없습니다</h3>
              <p className="text-muted-foreground mt-2 mb-6 text-sm">
                수강한 워크샵을 추가하여 내용을 기록해보세요.
              </p>
              <Button onClick={() => setShowCreate(true)}>
                <Plus className="w-4 h-4 mr-2" />
                첫 워크샵 추가하기
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={(open) => {
        setShowCreate(open);
        if (!open) { setNewTitle(''); setNewDate(''); setNewLocation(''); setNewNotes(''); }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>새 워크샵 추가</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-semibold mb-1.5 block">워크샵 제목 *</label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="예) 필라테스 해부학 워크샵"
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              />
            </div>
            <div>
              <label className="text-sm font-semibold mb-1.5 block">날짜 *</label>
              <Input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">장소 (선택)</label>
              <Input
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="예) 서울 강남구"
              />
            </div>
            <div>
              <label className="text-sm font-semibold mb-1.5 block text-muted-foreground">워크샵 내용 (선택)</label>
              <Textarea
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                placeholder="워크샵에서 배운 내용, 핵심 포인트 등을 자유롭게 적어보세요."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>취소</Button>
            <Button
              onClick={handleCreate}
              disabled={!newTitle || !newDate || createWorkshop.isPending}
            >
              추가하기
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={deleteTarget !== null} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>워크샵 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 워크샵 기록을 삭제하면 노트, 사진, 드로잉이 모두 삭제됩니다. 계속하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget !== null) {
                  deleteWorkshop.mutate({ id: deleteTarget }, { onSuccess: invalidateList });
                  setDeleteTarget(null);
                }
              }}
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Shell>
  );
}
