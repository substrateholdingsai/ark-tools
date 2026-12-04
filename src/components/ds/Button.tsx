import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
}

export function Button({
  variant = 'secondary',
  fullWidth = false,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={cn(
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-md border px-4 py-2 font-sans text-sm font-semibold leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary'
          ? 'border-ds-primary bg-ds-primary text-white hover:bg-ds-primary-hover'
          : 'border-ds-border-input bg-surface text-ink hover:bg-ds-canvas',
        fullWidth && 'w-full',
        className
      )}
    />
  );
}
