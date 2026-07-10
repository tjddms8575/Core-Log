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

  const fetchAccess = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/access`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPremiumUnlocked(Boolean(data.premiumUnlocked));
    } catch (error) {
      console.error('Failed to fetch premium access status:', error);
      // 네트워크 오류 시 서버가 확인한 마지막 상태를 유지 (기본값 false로 fail-closed)
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(() => {
    fetchAccess();
  }, [fetchAccess]);

  useEffect(() => {
    fetchAccess();
    timerRef.current = setInterval(fetchAccess, POLL_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchAccess]);

  return (
    <PremiumContext.Provider value={{ premiumUnlocked, loading, refetch }}>
      {children}
    </PremiumContext.Provider>
  );
}

export function usePremium() {
  return useContext(PremiumContext);
}
