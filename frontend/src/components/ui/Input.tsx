'use client';

import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', id, ...props }, ref) => {
    return (
      <div className={['d3-field', error ? 'is-invalid' : ''].filter(Boolean).join(' ')}>
        {label ? (
          <div className="d3-field__head">
            <label className="d3-label" htmlFor={id}>
              {label}
            </label>
          </div>
        ) : null}
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          className={['d3-input', className].filter(Boolean).join(' ')}
          {...props}
        />
        {error ? <p className="d3-field__error">{error}</p> : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input };
export type { InputProps };
