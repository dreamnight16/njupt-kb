'use client';

import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, className = '', hover = false, onClick, padding = 'md' }: CardProps) {
  const flush = padding === 'none';
  const bodyPadding = padding === 'sm' ? 'd3-p-3' : '';
  return (
    <div
      onClick={onClick}
      className={['d3-panel', flush ? 'd3-panel--flush' : '', hover ? 'd3-panel--raise' : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={['d3-panel__body', bodyPadding].filter(Boolean).join(' ')}>{children}</div>
    </div>
  );
}
