import React, { useState } from 'react';
import { usePremium } from '@/context/PremiumContext';
import { UpgradeModal } from './UpgradeModal';
import { Button } from '@/components/ui/button';
import { Lock, Sparkles } from 'lucide-react';

interface PremiumGateProps {
  children: React.ReactNode;
  featureName?: string;
}

/**
 * Wraps a page/feature that requires premium access.
 * Shows a paywall screen instead of the content when not unlocked.
 */
export function PremiumGate({ children, featureName = '이 기능' }: PremiumGateProps) {
  const { premiumUnlocked, loading } = usePremium();
  const [showUpgrade, setShowUpgrade] = useState(false);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
      </div>
    );
  }

  if (premiumUnlocked) return <>{children}</>;

  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[80vh] p-8 text-center">
      <div className="max-w-sm space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-bold mb-2">{featureName} 잠금됨</h2>
          <p className="text-muted-foreground text-sm">
            이 기능은 프리미엄 전용입니다.
            <br />1회 결제($33.33)로 영구적으로 사용하세요.
          </p>
        </div>
        <Button
          size="lg"
          className="w-full gap-2"
          onClick={() => setShowUpgrade(true)}
        >
          <Sparkles className="w-4 h-4" />
          프리미엄 잠금 해제
        </Button>
      </div>
      <UpgradeModal open={showUpgrade} onOpenChange={setShowUpgrade} />
    </div>
  );
}
