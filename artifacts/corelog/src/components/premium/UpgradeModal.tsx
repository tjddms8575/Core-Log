import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePremium } from '@/context/PremiumContext';
import { Lock, Sparkles, BookMarked, FolderOpen, FileText, CreditCard, Check, Loader2 } from 'lucide-react';

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PREMIUM_FEATURES = [
  { icon: FolderOpen,  label: '시퀀스 라이브러리', desc: '나만의 운동 시퀀스를 저장하고 관리' },
  { icon: BookMarked,  label: '워크샵 노트',       desc: '수강 워크샵 기록·사진·드로잉·인쇄' },
  { icon: CreditCard,  label: '급여 정산',         desc: '완료 세션 기준 예상 급여 자동 계산' },
  { icon: FileText,    label: '이력서',            desc: '전문 강사 이력서 자동 생성·인쇄' },
];

export function UpgradeModal({ open, onOpenChange }: UpgradeModalProps) {
  const { refetch } = usePremium();
  const [step, setStep] = useState<'offer' | 'loading' | 'awaiting' | 'verifying' | 'error'>('offer');
  const [errorMsg, setErrorMsg] = useState('');
  const [checkoutId, setCheckoutId] = useState('');

  const handleBuy = async () => {
    setStep('loading');
    setErrorMsg('');
    try {
      const base = window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '');
      const redirectUrl = `${base}/payment-success`;

      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirectUrl }),
      });

      if (!res.ok) throw new Error('결제 링크 생성 실패');
      const { purchaseUrl, checkoutId: cid } = await res.json();

      sessionStorage.setItem('whop_checkout_id', cid);
      setCheckoutId(cid);

      // Open Whop checkout in a new tab so the iframe restriction doesn't block navigation
      const newTab = window.open(purchaseUrl, '_blank', 'noopener,noreferrer');
      if (!newTab) {
        // Popup was blocked — fall back to same-tab navigation
        window.location.href = purchaseUrl;
        return;
      }
      setStep('awaiting');
    } catch (err: any) {
      setErrorMsg(err.message || '오류가 발생했습니다. 다시 시도해주세요.');
      setStep('error');
    }
  };

  const handleRetryVerify = async () => {
    setStep('verifying');
    try {
      const cid = checkoutId || sessionStorage.getItem('whop_checkout_id') || '';
      if (!cid) {
        setErrorMsg('결제 정보를 찾을 수 없습니다. 다시 결제해주세요.');
        setStep('error');
        return;
      }
      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkoutId: cid }),
      });
      if (res.ok) {
        await refetch();
        sessionStorage.removeItem('whop_checkout_id');
        onOpenChange(false);
        setStep('offer');
      } else {
        const data = await res.json();
        setErrorMsg(data.error || '결제 확인 실패');
        setStep('error');
      }
    } catch {
      setErrorMsg('서버 오류. 잠시 후 다시 시도해주세요.');
      setStep('error');
    }
  };

  const reset = () => { setStep('offer'); setErrorMsg(''); };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="max-w-md p-0 overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header gradient — compact on small screens */}
        <div className="bg-gradient-to-br from-primary/90 to-primary px-6 py-5 sm:px-7 sm:py-8 text-primary-foreground shrink-0">
          <div className="flex items-center gap-2 mb-2 sm:mb-3">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <Badge className="bg-white/20 text-white border-0 text-xs font-semibold tracking-wide">
              PREMIUM
            </Badge>
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-bold text-white mb-0.5 sm:mb-1">
            프리미엄 기능 잠금 해제
          </DialogTitle>
          <p className="text-primary-foreground/80 text-xs sm:text-sm">
            1회 결제로 아래 기능을 영구적으로 사용하세요.
          </p>
        </div>

        {/* Scrollable body — flex-1 min-h-0 lets it shrink inside the flex column */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-6 py-4 sm:px-7 sm:py-6 space-y-4 sm:space-y-5">
          {/* Feature list */}
          <ul className="space-y-2.5 sm:space-y-3">
            {PREMIUM_FEATURES.map(({ icon: Icon, label, desc }) => (
              <li key={label} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
                <Check className="w-4 h-4 text-primary shrink-0 mt-1 ml-auto" />
              </li>
            ))}
          </ul>

          {/* Price */}
          <div className="border rounded-xl p-3 sm:p-4 bg-muted/30 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">1회 결제 · 영구 사용</p>
              <p className="text-2xl font-bold mt-0.5">$33.33</p>
            </div>
            <div className="text-right text-xs text-muted-foreground">
              <p>추가 요금 없음</p>
              <p>업그레이드 포함</p>
            </div>
          </div>

          {/* CTA */}
          {step === 'offer' && (
            <Button className="w-full h-11 text-base font-semibold" onClick={handleBuy}>
              <Sparkles className="w-4 h-4 mr-2" />
              지금 결제하기
            </Button>
          )}
          {step === 'loading' && (
            <Button className="w-full h-11" disabled>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              결제 페이지 불러오는 중...
            </Button>
          )}
          {step === 'awaiting' && (
            <div className="space-y-3">
              <div className="rounded-xl bg-muted/50 border px-4 py-3 text-sm text-center space-y-1">
                <p className="font-semibold">새 탭에서 결제를 완료해주세요</p>
                <p className="text-muted-foreground text-xs">결제 완료 후 아래 버튼을 눌러 잠금을 해제하세요.</p>
              </div>
              <Button className="w-full h-11 font-semibold" onClick={handleRetryVerify}>
                <Check className="w-4 h-4 mr-2" />
                결제 완료 확인
              </Button>
              <button
                type="button"
                onClick={reset}
                className="w-full text-xs text-muted-foreground hover:text-foreground text-center py-1 transition-colors"
              >
                취소
              </button>
            </div>
          )}
          {step === 'verifying' && (
            <Button className="w-full h-11" disabled>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              결제 확인 중...
            </Button>
          )}
          {step === 'error' && (
            <div className="space-y-2">
              <p className="text-sm text-destructive text-center">{errorMsg}</p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={reset}>다시 시도</Button>
                <Button className="flex-1" onClick={handleRetryVerify}>결제 완료 후 인증</Button>
              </div>
            </div>
          )}

          <p className="text-center text-xs text-muted-foreground pb-1">
            Whop을 통해 안전하게 결제됩니다
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Inline lock badge shown on nav items
export function PremiumLockBadge() {
  return (
    <span className="ml-auto">
      <Lock className="w-3.5 h-3.5 text-muted-foreground/60" />
    </span>
  );
}
