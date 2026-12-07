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
      <div className="kb-boot" role="status">
        <span className="mono">NJUPT / ARCHIVE</span>
        <strong>正在校验本地会话…</strong>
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
              borderRadius: '16px 16px 16px 5px',
              background: '#12101f',
              color: '#fff8e7',
              fontSize: '13px',
              border: '1.5px solid #12101f',
            },
          }}
        />
      </Boot>
    </QueryClientProvider>
  );
}
