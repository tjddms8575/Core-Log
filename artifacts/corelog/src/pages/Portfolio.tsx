import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customFetch } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, X, Pencil, Trash2, Save, Building2, CalendarDays, MapPin, Users, Clock } from 'lucide-react';

interface Certification { name: string; issuer: string; year: number; }
interface InstructorProfile {
  id: number; name: string; phone: string | null; email: string | null;
  photoUrl: string | null; bio: string | null; instagram: string | null; youtube: string | null;
  specialties: string[]; certifications: Certification[]; updatedAt: string;
}
interface Workshop {
  id: number; title: string; description: string | null; heldAt: string;
  location: string | null; durationHours: number | null; capacity: number | null;
  participantCount: number | null; status: 'planned' | 'completed'; notes: string | null; createdAt: string;
}
interface CareerEntry {
  id: number; studioName: string; role: string; startDate: string;
  endDate: string | null; isCurrent: boolean; description: string | null; createdAt: string;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ─── Profile Tab ──────────────────────────────────────────────────────────────

function ProfileTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useQuery<InstructorProfile>({
    queryKey: ['portfolio-profile'],
    queryFn: () => customFetch('/api/portfolio/profile'),
  });

  const [form, setForm] = useState<Partial<InstructorProfile>>({});
  const [specialtyInput, setSpecialtyInput] = useState('');
  const [certForm, setCertForm] = useState<Certification>({ name: '', issuer: '', year: new Date().getFullYear() });
  const [editingCertIdx, setEditingCertIdx] = useState<number | null>(null);

  React.useEffect(() => {
    if (profile) setForm({ ...profile });
  }, [profile]);

  const mutation = useMutation({
    mutationFn: (body: Partial<InstructorProfile>) =>
      customFetch('/api/portfolio/profile', { method: 'PATCH', body: JSON.stringify(body) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-profile'] });
      toast({ title: '저장 완료', description: '프로필이 업데이트되었습니다.' });
    },
    onError: () => toast({ title: '저장 실패', variant: 'destructive' }),
  });

  const handleSave = () => mutation.mutate(form);

  const addSpecialty = () => {
    const val = specialtyInput.trim();
    if (!val) return;
    setForm(f => ({ ...f, specialties: [...(f.specialties ?? []), val] }));
    setSpecialtyInput('');
  };

  const removeSpecialty = (idx: number) =>
    setForm(f => ({ ...f, specialties: (f.specialties ?? []).filter((_, i) => i !== idx) }));

  const saveCert = () => {
    if (!certForm.name) return;
    const certs = [...(form.certifications ?? [])];
    if (editingCertIdx !== null) certs[editingCertIdx] = certForm;
    else certs.push(certForm);
    setForm(f => ({ ...f, certifications: certs }));
    setCertForm({ name: '', issuer: '', year: new Date().getFullYear() });
    setEditingCertIdx(null);
  };

  const removeCert = (idx: number) =>
    setForm(f => ({ ...f, certifications: (f.certifications ?? []).filter((_, i) => i !== idx) }));

  if (isLoading) return <div className="p-8 text-muted-foreground text-sm">불러오는 중...</div>;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle className="text-base">기본 정보</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>이름</Label>
            <Input value={form.name ?? ''} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="홍길동" />
          </div>
          <div className="space-y-2">
            <Label>연락처</Label>
            <Input value={form.phone ?? ''} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="010-0000-0000" />
          </div>
          <div className="space-y-2">
            <Label>이메일</Label>
            <Input value={form.email ?? ''} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="me@example.com" />
          </div>
          <div className="space-y-2">
            <Label>인스타그램</Label>
            <Input value={form.instagram ?? ''} onChange={e => setForm(f => ({ ...f, instagram: e.target.value }))} placeholder="@username" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>유튜브</Label>
            <Input value={form.youtube ?? ''} onChange={e => setForm(f => ({ ...f, youtube: e.target.value }))} placeholder="https://youtube.com/..." />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>자기소개</Label>
            <Textarea rows={4} value={form.bio ?? ''} onChange={e => setForm(f => ({ ...f, bio: e.target.value }))} placeholder="강사 소개 및 철학을 작성해주세요." />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">전문 분야</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(form.specialties ?? []).map((s, i) => (
              <Badge key={i} variant="secondary" className="gap-1 pr-1">
                {s}
                <button onClick={() => removeSpecialty(i)} className="hover:text-destructive ml-1"><X className="w-3 h-3" /></button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input value={specialtyInput} onChange={e => setSpecialtyInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addSpecialty()}
              placeholder="예) 재활 필라테스, 그룹 레슨" className="max-w-xs" />
            <Button variant="outline" size="sm" onClick={addSpecialty}><Plus className="w-4 h-4 mr-1" />추가</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">자격증 / 수료</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y">
            {(form.certifications ?? []).map((c, i) => (
              <div key={i} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.issuer} · {c.year}년</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setCertForm(c); setEditingCertIdx(i); }}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeCert(i)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t">
            <Input placeholder="자격증명" value={certForm.name} onChange={e => setCertForm(c => ({ ...c, name: e.target.value }))} />
            <Input placeholder="발급 기관" value={certForm.issuer} onChange={e => setCertForm(c => ({ ...c, issuer: e.target.value }))} />
            <div className="flex gap-2">
              <Input type="number" placeholder="취득 연도" value={certForm.year} onChange={e => setCertForm(c => ({ ...c, year: parseInt(e.target.value) || c.year }))} />
              <Button variant="outline" size="sm" onClick={saveCert} className="whitespace-nowrap">
                {editingCertIdx !== null ? '수정' : '추가'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={mutation.isPending} className="gap-2">
          <Save className="w-4 h-4" />
          {mutation.isPending ? '저장 중...' : '저장'}
        </Button>
      </div>
    </div>
  );
}

// ─── Career Tab ───────────────────────────────────────────────────────────────

const EMPTY_CAREER = { studioName: '', role: '', startDate: '', endDate: '', isCurrent: false, description: '' };

function CareerTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: career = [], isLoading } = useQuery<CareerEntry[]>({
    queryKey: ['portfolio-career'],
    queryFn: () => customFetch('/api/portfolio/career'),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CareerEntry | null>(null);
  const [form, setForm] = useState(EMPTY_CAREER);

  const openNew = () => { setForm(EMPTY_CAREER); setEditing(null); setOpen(true); };
  const openEdit = (c: CareerEntry) => {
    setForm({ studioName: c.studioName, role: c.role, startDate: c.startDate, endDate: c.endDate ?? '', isCurrent: c.isCurrent, description: c.description ?? '' } as typeof EMPTY_CAREER);
    setEditing(c);
    setOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (body: typeof form) => {
      const payload = { ...body, endDate: body.isCurrent ? null : body.endDate || null };
      if (editing) return customFetch(`/api/portfolio/career/${editing.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      return customFetch('/api/portfolio/career', { method: 'POST', body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-career'] });
      setOpen(false);
      toast({ title: editing ? '경력 수정 완료' : '경력 추가 완료' });
    },
    onError: () => toast({ title: '저장 실패', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customFetch(`/api/portfolio/career/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-career'] });
      toast({ title: '경력 삭제 완료' });
    },
  });

  if (isLoading) return <div className="p-8 text-muted-foreground text-sm">불러오는 중...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />경력 추가</Button>
      </div>
      {career.length === 0 && (
        <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">등록된 경력이 없습니다.</CardContent></Card>
      )}
      <div className="relative space-y-0">
        {career.map((c, idx) => (
          <div key={c.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <div className="w-3 h-3 rounded-full bg-primary mt-1.5 flex-shrink-0" />
              {idx < career.length - 1 && <div className="w-0.5 bg-border flex-1 mt-1" />}
            </div>
            <Card className="mb-4 flex-1">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-sm">{c.role}</p>
                    <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Building2 className="w-3 h-3" />{c.studioName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(c.startDate)} ~ {c.isCurrent ? '현재' : formatDate(c.endDate ?? '')}
                      {c.isCurrent && <Badge variant="outline" className="ml-2 text-xs py-0">현재 재직</Badge>}
                    </p>
                    {c.description && <p className="text-sm mt-2 text-foreground/80">{c.description}</p>}
                  </div>
                  <div className="flex gap-1 ml-2">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(c.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? '경력 수정' : '경력 추가'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>스튜디오명</Label>
              <Input value={form.studioName} onChange={e => setForm(f => ({ ...f, studioName: e.target.value }))} placeholder="필라테스 스튜디오 이름" /></div>
            <div className="space-y-2"><Label>직책</Label>
              <Input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="강사, 수석 강사, 원장 등" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>시작일</Label>
                <Input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} /></div>
              <div className="space-y-2"><Label>종료일</Label>
                <Input type="date" value={form.endDate} disabled={form.isCurrent} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} /></div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="isCurrent" checked={form.isCurrent} onCheckedChange={v => setForm(f => ({ ...f, isCurrent: !!v, endDate: v ? '' : f.endDate }))} />
              <Label htmlFor="isCurrent">현재 재직 중</Label>
            </div>
            <div className="space-y-2"><Label>업무 설명 (선택)</Label>
              <Textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="주요 업무 및 성과를 입력하세요." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Workshop Tab ─────────────────────────────────────────────────────────────

type WorkshopStatus = 'completed' | 'planned';
const EMPTY_WORKSHOP: { title: string; description: string; heldAt: string; location: string; durationHours: string; capacity: string; participantCount: string; status: WorkshopStatus; notes: string } =
  { title: '', description: '', heldAt: '', location: '', durationHours: '', capacity: '', participantCount: '', status: 'completed', notes: '' };

function WorkshopTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: workshops = [], isLoading } = useQuery<Workshop[]>({
    queryKey: ['portfolio-workshops'],
    queryFn: () => customFetch('/api/portfolio/workshops'),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Workshop | null>(null);
  const [form, setForm] = useState(EMPTY_WORKSHOP);

  const openNew = () => { setForm(EMPTY_WORKSHOP); setEditing(null); setOpen(true); };
  const openEdit = (w: Workshop) => {
    setForm({
      title: w.title, description: w.description ?? '', heldAt: w.heldAt, location: w.location ?? '',
      durationHours: w.durationHours?.toString() ?? '', capacity: w.capacity?.toString() ?? '',
      participantCount: w.participantCount?.toString() ?? '', status: w.status, notes: w.notes ?? '',
    });
    setEditing(w); setOpen(true);
  };

  const toPayload = (f: typeof form) => ({
    title: f.title, description: f.description || null, heldAt: f.heldAt, location: f.location || null,
    durationHours: f.durationHours ? parseFloat(f.durationHours) : null,
    capacity: f.capacity ? parseInt(f.capacity) : null,
    participantCount: f.participantCount ? parseInt(f.participantCount) : null,
    status: f.status, notes: f.notes || null,
  });

  const saveMutation = useMutation({
    mutationFn: (f: typeof form) => {
      if (editing) return customFetch(`/api/portfolio/workshops/${editing.id}`, { method: 'PATCH', body: JSON.stringify(toPayload(f)) });
      return customFetch('/api/portfolio/workshops', { method: 'POST', body: JSON.stringify(toPayload(f)) });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['portfolio-workshops'] }); setOpen(false); toast({ title: editing ? '워크샵 수정 완료' : '워크샵 추가 완료' }); },
    onError: () => toast({ title: '저장 실패', variant: 'destructive' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customFetch(`/api/portfolio/workshops/${id}`, { method: 'DELETE' }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['portfolio-workshops'] }); toast({ title: '워크샵 삭제 완료' }); },
  });

  if (isLoading) return <div className="p-8 text-muted-foreground text-sm">불러오는 중...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openNew} className="gap-2"><Plus className="w-4 h-4" />워크샵 추가</Button>
      </div>
      {workshops.length === 0 && (
        <Card><CardContent className="py-12 text-center text-muted-foreground text-sm">등록된 워크샵이 없습니다.</CardContent></Card>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workshops.map(w => (
          <Card key={w.id}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <Badge variant={w.status === 'completed' ? 'default' : 'secondary'}>{w.status === 'completed' ? '완료' : '예정'}</Badge>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(w)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(w.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
              <h3 className="font-semibold text-sm mb-2">{w.title}</h3>
              <div className="space-y-1 text-xs text-muted-foreground">
                <p className="flex items-center gap-1"><CalendarDays className="w-3 h-3" />{w.heldAt}</p>
                {w.location && <p className="flex items-center gap-1"><MapPin className="w-3 h-3" />{w.location}</p>}
                {(w.capacity || w.participantCount) && (
                  <p className="flex items-center gap-1"><Users className="w-3 h-3" />
                    {w.participantCount ?? '-'}명 참가 {w.capacity ? `/ 정원 ${w.capacity}명` : ''}
                  </p>
                )}
                {w.durationHours && <p className="flex items-center gap-1"><Clock className="w-3 h-3" />{w.durationHours}시간</p>}
              </div>
              {w.description && <p className="text-xs mt-2 text-foreground/70 line-clamp-2">{w.description}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editing ? '워크샵 수정' : '워크샵 추가'}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2 max-h-[65vh] overflow-y-auto">
            <div className="space-y-2"><Label>제목</Label>
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="워크샵 제목" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>날짜</Label>
                <Input type="date" value={form.heldAt} onChange={e => setForm(f => ({ ...f, heldAt: e.target.value }))} /></div>
              <div className="space-y-2"><Label>상태</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as 'completed' | 'planned' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="completed">완료</SelectItem>
                    <SelectItem value="planned">예정</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label>장소</Label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="서울 강남구" /></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>소요 시간(h)</Label>
                <Input type="number" value={form.durationHours} onChange={e => setForm(f => ({ ...f, durationHours: e.target.value }))} placeholder="3" /></div>
              <div className="space-y-2"><Label>정원</Label>
                <Input type="number" value={form.capacity} onChange={e => setForm(f => ({ ...f, capacity: e.target.value }))} placeholder="20" /></div>
              <div className="space-y-2"><Label>참가 인원</Label>
                <Input type="number" value={form.participantCount} onChange={e => setForm(f => ({ ...f, participantCount: e.target.value }))} placeholder="18" /></div>
            </div>
            <div className="space-y-2"><Label>설명 (선택)</Label>
              <Textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="워크샵 내용 및 목표" /></div>
            <div className="space-y-2"><Label>메모 (선택)</Label>
              <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="내부 메모" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>취소</Button>
            <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>저장</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function Portfolio() {
  return (
    <Shell>
      <div className="flex-1 flex flex-col h-[100dvh] overflow-hidden animate-in fade-in duration-500">
        <header className="px-8 py-6 border-b bg-card/50 flex-shrink-0">
          <h1 className="text-2xl font-bold tracking-tight">포트폴리오</h1>
          <p className="text-sm text-muted-foreground mt-1">강사 프로필, 경력, 워크샵 이력을 관리합니다.</p>
        </header>
        <div className="flex-1 overflow-auto p-8">
          <div className="max-w-4xl mx-auto">
            <Tabs defaultValue="profile">
              <TabsList className="mb-6">
                <TabsTrigger value="profile">기본 정보</TabsTrigger>
                <TabsTrigger value="career">경력</TabsTrigger>
                <TabsTrigger value="workshops">워크샵</TabsTrigger>
              </TabsList>
              <TabsContent value="profile"><ProfileTab /></TabsContent>
              <TabsContent value="career"><CareerTab /></TabsContent>
              <TabsContent value="workshops"><WorkshopTab /></TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </Shell>
  );
}
