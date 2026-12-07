'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

type DndlGlobal = { init?: () => void };

export function DndlBridge() {
  const pathname = usePathname();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      (window as unknown as { DNDL?: DndlGlobal }).DNDL?.init?.();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
