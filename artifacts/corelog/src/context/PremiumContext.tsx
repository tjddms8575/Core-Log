import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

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

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [premiumUnlocked, setPremiumUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}api/whop/access`);
      if (res.ok) {
        const data = await res.json();
        setPremiumUnlocked(data.premiumUnlocked === true);
      }
    } catch {
      // network error — keep locked
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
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
