'use client';

import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  color?: 'indigo' | 'green' | 'red' | 'yellow' | 'blue' | 'purple' | 'gray' | 'orange' | 'teal' | 'pink';
  className?: string;
}

// Colour is a signal, not decoration: only the danger tone keeps a semantic
// role, every other legacy tone maps to the neutral badge in the fixed layer.
function toneClass(color: BadgeProps['color']): string {
  if (color === 'red') return 'd3-badge--danger';
  return '';
}

export function Badge({ children, color = 'indigo', className = '' }: BadgeProps) {
  return <span className={['d3-badge', toneClass(color), className].filter(Boolean).join(' ')}>{children}</span>;
}
