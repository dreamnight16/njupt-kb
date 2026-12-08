'use client';

import { ButtonHTMLAttributes, forwardRef } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'd3-btn--primary',
  secondary: 'd3-btn--outline',
  ghost: 'd3-btn--ghost',
  danger: 'd3-btn--danger',
};

const sizeClass: Record<ButtonSize, string> = {
  sm: 'd3-btn--sm',
  md: '',
  lg: 'd3-btn--lg',
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'primary', size = 'md', isLoading, className = '', children, disabled, ...props },
    ref
  ) => {
    const classes = ['d3-btn', variantClass[variant], sizeClass[size], isLoading ? 'is-loading' : '', className]
      .filter(Boolean)
      .join(' ');
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        className={classes}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
export type { ButtonProps, ButtonVariant, ButtonSize };
