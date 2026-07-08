import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

interface PremiumState {
  premiumUnlocked: boolean;
  loading: boolean;
  refetch: () => void;
}

const PremiumContext = createContext<PremiumState>({
  premiumUnlocked: false,
  loading: true,
  refetch: () => {},
});

const POLL_INTERVAL_MS = 60_000; // re-check every 60 s

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [premiumUnlocked, setPremiumUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refetch = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/access`);
      if (res.ok) {
        const data = await res.json();
        setPremiumUnlocked(data.premiumUnlocked === true);
      }
    } catch {
      // network error — keep current state
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial fetch + polling
  useEffect(() => {
    refetch();
    timerRef.current = setInterval(refetch, POLL_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [refetch]);

  // Re-check when the tab regains focus (e.g. after returning from Whop payment)
  useEffect(() => {
    const onFocus = () => refetch();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') refetch();
    });
    return () => window.removeEventListener('focus', onFocus);
  }, [refetch]);

  return (
    <PremiumContext.Provider value={{ premiumUnlocked, loading, refetch }}>
      {children}
    </PremiumContext.Provider>
  );
}

export function usePremium() {
  return useContext(PremiumContext);
}
