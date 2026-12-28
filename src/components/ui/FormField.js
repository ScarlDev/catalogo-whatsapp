'use client';

import { forwardRef, useState } from 'react';
import { IconEye, IconEyeOff } from '@/components/ui/Icons';

export const INPUT_BASE_CLASS =
  'w-full min-h-11 rounded-[10px] border border-border-control bg-surface px-3.5 py-2.5 text-base text-ink placeholder:text-ink-muted/80 transition-colors duration-150 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-surface-subtle disabled:text-ink-muted';

export const INPUT_ERROR_CLASS =
  'border-danger-cta focus:border-danger-cta focus:ring-danger-cta/20';

export function FieldLabel({ htmlFor, required = false, className = '', children }) {
  return (
    <label
      htmlFor={htmlFor}
      className={`block text-sm font-semibold text-ink ${className}`}
    >
      {children}
      {required && (
        <span className="ml-0.5 text-brand" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldHelp({ id, className = '', children }) {
  return (
    <p id={id} className={`mt-1.5 text-[13px] leading-snug text-ink-muted ${className}`}>
      {children}
    </p>
  );
}

export function FieldError({ id, className = '', children }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className={`mt-1.5 text-[13px] font-medium leading-snug text-danger-ink ${className}`}>
      {children}
    </p>
  );
}

export const Input = forwardRef(function Input(
  { error = false, className = '', ...props },
  ref
) {
  return (
    <input
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      className={`${INPUT_BASE_CLASS} ${error ? INPUT_ERROR_CLASS : ''} ${className}`}
      {...props}
    />
  );
});

export const Textarea = forwardRef(function Textarea(
  { error = false, className = '', ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      className={`${INPUT_BASE_CLASS} min-h-[84px] resize-y ${error ? INPUT_ERROR_CLASS : ''} ${className}`}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select(
  { error = false, className = '', children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      className={`${INPUT_BASE_CLASS} ${error ? INPUT_ERROR_CLASS : ''} ${className}`}
      {...props}
    >
      {children}
    </select>
  );
});

export const PasswordInput = forwardRef(function PasswordInput(
  { error = false, className = '', ...props },
  ref
) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        ref={ref}
        type={visible ? 'text' : 'password'}
        aria-invalid={error ? 'true' : undefined}
        className={`${INPUT_BASE_CLASS} pr-12 ${error ? INPUT_ERROR_CLASS : ''} ${className}`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-ink-muted transition-colors hover:text-ink"
      >
        {visible ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
      </button>
    </div>
  );
});
