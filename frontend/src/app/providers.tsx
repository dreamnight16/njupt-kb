'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Toaster } from 'react-hot-toast';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function Boot({ children }: { children: React.ReactNode }) {
  const fetchUser = useAuthStore((state) => state.fetchUser);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetchUser().finally(() => setReady(true));
  }, [fetchUser]);

  if (!ready) {
    return (
      <div className="d3-empty kb-boot" role="status">
        <span className="d3-caption">NJUPT / ARCHIVE</span>
        <strong className="d3-h3">正在校验本地会话…</strong>
      </div>
    );
  }

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <Boot>
        {children}
        <Toaster
          position="bottom-center"
          toastOptions={{
            duration: 2600,
            style: {
              borderRadius: '0',
              background: 'var(--d3-inverse-surface)',
              color: 'var(--d3-inverse-ink)',
              fontFamily: 'var(--d3-font-mono)',
              fontSize: '12px',
              letterSpacing: '0.03em',
              border: '1px solid var(--d3-line-strong)',
            },
          }}
        />
      </Boot>
    </QueryClientProvider>
  );
}
