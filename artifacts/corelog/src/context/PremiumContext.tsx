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
  const [premiumUnlocked, setPremiumUnlocked] = useState(true);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refetch = useCallback(() => {}, []);

  return (
    <PremiumContext.Provider value={{ premiumUnlocked, loading, refetch }}>
      {children}
    </PremiumContext.Provider>
  );
}

export function usePremium() {
  return useContext(PremiumContext);
}
