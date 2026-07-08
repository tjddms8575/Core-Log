import React from 'react';
import { Link, useLocation } from 'wouter';
import { LayoutDashboard, Calendar, Users, FolderOpen, CreditCard, BookUser, FileText, BookMarked } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ShellProps {
  children: React.ReactNode;
}

export function Shell({ children }: ShellProps) {
  const [location] = useLocation();

  const navItems = [
    { href: '/', label: '대시보드', icon: LayoutDashboard },
    { href: '/schedule', label: '스케줄', icon: Calendar },
    { href: '/members', label: '회원 관리', icon: Users },
    { href: '/sequences', label: '시퀀스', icon: FolderOpen },
    { href: '/workshops', label: '워크샵 노트', icon: BookMarked },
    { href: '/pay', label: '급여 정산', icon: CreditCard },
    { href: '/portfolio', label: '포트폴리오', icon: BookUser },
    { href: '/resume', label: '이력서', icon: FileText },
  ];

  return (
    <div className="flex min-h-[100dvh] w-full bg-background">
      <aside className="w-64 border-r bg-sidebar flex-shrink-0 flex flex-col hidden md:flex">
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
            const isActive = location === item.href || (item.href !== '/' && location.startsWith(item.href));
            const Icon = item.icon;
            
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center overflow-hidden">
              <img src={`https://api.dicebear.com/7.x/initials/svg?seed=Instructor&backgroundColor=1abc9c`} alt="User" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">정강사</p>
              <p className="text-xs text-muted-foreground truncate">instructor@studio.com</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {children}
      </main>
    </div>
  );
}
