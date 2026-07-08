import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { usePremium } from '@/context/PremiumContext';
import { Lock, Sparkles, BookMarked, FolderOpen, FileText, Check, Loader2 } from 'lucide-react';

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PREMIUM_FEATURES = [
  { icon: FolderOpen,  label: '시퀀스 라이브러리', desc: '나만의 운동 시퀀스를 저장하고 관리' },
  { icon: BookMarked,  label: '워크샵 노트',       desc: '수강 워크샵 기록·사진·드로잉·인쇄' },
  { icon: FileText,    label: '이력서',            desc: '전문 강사 이력서 자동 생성·인쇄' },
];

export function UpgradeModal({ open, onOpenChange }: UpgradeModalProps) {
  const { refetch } = usePremium();
  const [step, setStep] = useState<'offer' | 'loading' | 'verifying' | 'error'>('offer');
  const [errorMsg, setErrorMsg] = useState('');
  const [checkoutId, setCheckoutId] = useState('');

  const handleBuy = async () => {
    setStep('loading');
    setErrorMsg('');
    try {
      // Build redirect URL back to this app at /payment-success
      const base = window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '');
      const redirectUrl = `${base}/payment-success`;

      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ redirectUrl }),
      });

      if (!res.ok) throw new Error('결제 링크 생성 실패');
      const { purchaseUrl, checkoutId: cid } = await res.json();

      // Store checkoutId in sessionStorage so /payment-success can verify
      sessionStorage.setItem('whop_checkout_id', cid);

      // Redirect to Whop hosted checkout
      window.location.href = purchaseUrl;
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
      <DialogContent className="max-w-md p-0 overflow-hidden">
        {/* Header gradient */}
        <div className="bg-gradient-to-br from-primary/90 to-primary px-7 py-8 text-primary-foreground">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <Badge className="bg-white/20 text-white border-0 text-xs font-semibold tracking-wide">
              PREMIUM
            </Badge>
          </div>
          <DialogTitle className="text-2xl font-bold text-white mb-1">
            프리미엄 기능 잠금 해제
          </DialogTitle>
          <p className="text-primary-foreground/80 text-sm">
            1회 결제로 아래 기능을 영구적으로 사용하세요.
          </p>
        </div>

        <div className="px-7 py-6 space-y-5">
          {/* Feature list */}
          <ul className="space-y-3">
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
          <div className="border rounded-xl p-4 bg-muted/30 flex items-center justify-between">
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
              결제 페이지로 이동 중...
            </Button>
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

          <p className="text-center text-xs text-muted-foreground">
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
