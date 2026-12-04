import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {}

export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      {...props}
      className={cn(
        'h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink',
        className
      )}
    >
      {children}
    </select>
  );
}
