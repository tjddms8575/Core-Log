import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { usePremium } from '@/context/PremiumContext';
import { Loader2, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PaymentSuccess() {
  const [, navigate] = useLocation();
  const { refetch } = usePremium();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const verify = async () => {
      const checkoutId = sessionStorage.getItem('whop_checkout_id');
      if (!checkoutId) {
        setErrorMsg('결제 정보를 찾을 수 없습니다. 결제 후 돌아온 경우 고객센터에 문의해주세요.');
        setStatus('error');
        return;
      }

      try {
        // Retry up to 5 times with 2s delay — Whop webhook may be slightly delayed
        for (let attempt = 0; attempt < 5; attempt++) {
          const res = await fetch(`${import.meta.env.BASE_URL}api/whop/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ checkoutId }),
          });

          if (res.ok) {
            sessionStorage.removeItem('whop_checkout_id');
            await refetch();
            setStatus('success');
            setTimeout(() => navigate('/'), 2500);
            return;
          }

          const data = await res.json().catch(() => ({}));
          // 402 = payment not yet recorded on Whop side, retry
          if (res.status === 402 && attempt < 4) {
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }
          throw new Error(data.error || '결제 인증 실패');
        }
        throw new Error('결제 정보를 확인하는 중입니다. 잠시 후 다시 시도해주세요.');
      } catch (err: any) {
        setErrorMsg(err.message);
        setStatus('error');
      }
    };

    verify();
  }, [refetch, navigate]);

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background p-6">
      <div className="max-w-sm w-full text-center space-y-6">
        {status === 'verifying' && (
          <>
            <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <Loader2 className="w-10 h-10 text-primary animate-spin" />
            </div>
            <div>
              <h1 className="text-xl font-bold mb-2">결제 확인 중...</h1>
              <p className="text-muted-foreground text-sm">잠시만 기다려주세요. 결제를 확인하고 있습니다.</p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold mb-2">결제 완료!</h1>
              <p className="text-muted-foreground text-sm">
                프리미엄 기능이 활성화되었습니다.
                <br />잠시 후 메인 화면으로 이동합니다.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 text-primary">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">시퀀스 · 워크샵 노트 · 급여 정산 · 이력서 사용 가능</span>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10 text-red-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold mb-2">확인 실패</h1>
              <p className="text-muted-foreground text-sm">{errorMsg}</p>
            </div>
            <Button onClick={() => navigate('/')} variant="outline" className="w-full">
              홈으로 돌아가기
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
