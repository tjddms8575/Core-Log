import React, { useState } from 'react';
import { useListMembers } from '@workspace/api-client-react';
import { Shell } from '@/components/layout/Shell';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Search, Plus, Phone, Users, Building2 } from 'lucide-react';
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import { MemberFormDialog } from '@/components/members/MemberFormDialog';

export function Members() {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const { data: members, isLoading } = useListMembers({ search });

  return (
    <Shell>
      <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-500">
        <header className="px-8 py-6 border-b flex items-center justify-between bg-card/50">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">회원 관리</h1>
            <p className="text-sm text-muted-foreground mt-1">전체 회원을 조회하고 관리합니다.</p>
          </div>
          <Button className="gap-2" onClick={() => setShowCreate(true)}>
            <Plus className="w-4 h-4" />
            새 회원 등록
          </Button>
        </header>

        <div className="p-8 flex-1 overflow-auto">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="이름, 연락처 또는 센터로 검색..."
                className="pl-9"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <Card key={i} className="h-32 animate-pulse bg-muted/50 border-0" />
                ))}
              </div>
            ) : members && members.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {members.map(member => (
                  <Link key={member.id} href={`/members/${member.id}`}>
                    <Card className="hover:border-primary/50 transition-colors cursor-pointer shadow-sm group">
                      <CardContent className="p-5">
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-medium">
                              {member.name.substring(0, 1)}
                            </div>
                            <div>
                              <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                                {member.name}
                              </h3>
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3" />
                                {member.phone || '연락처 없음'}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-semibold whitespace-nowrap">
                              <span className={member.remainingSessions && member.remainingSessions <= 3 ? 'text-destructive' : 'text-primary'}>
                                {member.remainingSessions}회
                              </span>
                              <span className="text-muted-foreground font-normal"> / {member.totalSessions}</span>
                            </div>
                            {member.gender && (
                              <span className="text-[10px] text-muted-foreground">{member.gender}</span>
                            )}
                          </div>
                        </div>

                        {member.center && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                            <Building2 className="w-3 h-3" />
                            {member.center}
                          </p>
                        )}

                        {member.conditions && member.conditions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {member.conditions.map(condition => (
                              <Badge key={condition} variant="secondary" className="text-[10px] font-normal px-1.5 py-0">
                                {condition}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-card rounded-lg border border-dashed">
                <Users className="w-10 h-10 mx-auto text-muted-foreground opacity-20 mb-4" />
                <h3 className="font-medium text-lg">검색된 회원이 없습니다</h3>
                <p className="text-sm text-muted-foreground mt-1 mb-4">
                  {search ? '다른 검색어를 입력해보세요.' : '첫 번째 회원을 등록하고 관리를 시작하세요.'}
                </p>
                {!search && (
                  <Button variant="outline" className="gap-2" onClick={() => setShowCreate(true)}>
                    <Plus className="w-4 h-4" />
                    새 회원 등록
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <MemberFormDialog open={showCreate} onOpenChange={setShowCreate} />
    </Shell>
  );
}
