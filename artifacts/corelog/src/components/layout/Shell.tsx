import React, { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard, Calendar, Users, FolderOpen, CreditCard,
  BookUser, FileText, BookMarked, Lock, Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePremium } from '@/context/PremiumContext';
import { UpgradeModal } from '@/components/premium/UpgradeModal';

interface ShellProps {
  children: React.ReactNode;
}

export function Shell({ children }: ShellProps) {
  const [location] = useLocation();
  const { premiumUnlocked } = usePremium();
  const [showUpgrade, setShowUpgrade] = useState(false);

  const navItems = [
    { href: '/',          label: '대시보드',   icon: LayoutDashboard },
    { href: '/schedule',  label: '스케줄',     icon: Calendar },
    { href: '/members',   label: '회원 관리',  icon: Users },
    { href: '/sequences', label: '시퀀스',     icon: FolderOpen,  premium: true },
    { href: '/workshops', label: '워크샵',     icon: BookMarked,  premium: true },
    { href: '/pay',       label: '급여 정산',  icon: CreditCard,  premium: true },
    { href: '/portfolio', label: '포트폴리오', icon: BookUser },
    { href: '/resume',    label: '이력서',     icon: FileText,    premium: true },
  ];

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">

      {/* ── Desktop sidebar ─────────────────────────────────────── */}
      <aside className="w-64 border-r bg-sidebar flex-shrink-0 flex-col hidden md:flex">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-sm">C</span>
            </div>
            코어로그
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isPremium = item.premium === true;
            const isLocked = isPremium && !premiumUnlocked;
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            const Icon = item.icon;

            if (isLocked) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => setShowUpgrade(true)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left',
                    'text-sidebar-foreground/50 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground/70',
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="flex-1">{item.label}</span>
                  <Lock className="w-3.5 h-3.5 shrink-0 text-muted-foreground/50" />
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground',
                )}
              >
                <Icon className="w-4 h-4" />
                <span className="flex-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Premium upgrade banner (only when locked) */}
        {!premiumUnlocked && (
          <div className="mx-4 mb-3">
            <button
              type="button"
              onClick={() => setShowUpgrade(true)}
              className="w-full rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 px-4 py-3 text-left hover:from-primary/15 hover:to-primary/10 transition-all group"
            >
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold text-primary">프리미엄 잠금 해제</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                시퀀스 · 워크샵 노트 · 이력서
                <br />1회 결제($33.33) · 영구 사용
              </p>
            </button>
          </div>
        )}

        <div className="p-4 border-t">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              <img
                src="https://api.dicebear.com/7.x/initials/svg?seed=Instructor&backgroundColor=1abc9c"
                alt="User"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">정강사</p>
              <p className="text-xs text-muted-foreground truncate">instructor@studio.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Mobile layout ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Mobile top header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 border-b bg-background/95 backdrop-blur sticky top-0 z-30">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold text-lg tracking-tight">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground text-xs font-bold">C</span>
            </div>
            코어로그
          </Link>
          {!premiumUnlocked && (
            <button
              type="button"
              onClick={() => setShowUpgrade(true)}
              className="flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/10 px-3 py-1.5 rounded-full"
            >
              <Sparkles className="w-3 h-3" />
              프리미엄
            </button>
          )}
        </header>

        {/* Page content — extra bottom padding on mobile for the nav bar */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden pb-[72px] md:pb-0">
          {children}
        </main>

        {/* ── Mobile bottom navigation grid ────────────────────── */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t">
          <div className="grid grid-cols-4 px-1 py-1">
            {navItems.map((item) => {
              const isPremium = item.premium === true;
              const isLocked = isPremium && !premiumUnlocked;
              const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
              const Icon = item.icon;

              if (isLocked) {
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => setShowUpgrade(true)}
                    className="flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg text-muted-foreground/40 active:bg-muted/50 transition-colors relative"
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] leading-tight truncate w-full text-center">{item.label}</span>
                    <Lock className="w-2.5 h-2.5 absolute top-1.5 right-2.5 text-muted-foreground/40" />
                  </button>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg transition-colors',
                    isActive
                      ? 'text-primary'
                      : 'text-muted-foreground active:bg-muted/50',
                  )}
                >
                  <Icon className={cn('w-5 h-5', isActive && 'stroke-[2.5]')} />
                  <span className={cn('text-[10px] leading-tight truncate w-full text-center', isActive && 'font-semibold')}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} />
    </div>
  );
}
