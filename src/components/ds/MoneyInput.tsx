import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface MoneyInputProps extends InputHTMLAttributes<HTMLInputElement> {
  currency?: string;
}

export function MoneyInput({ className, currency = 'MXN', ...props }: MoneyInputProps) {
  return (
    <div className="flex h-10 min-w-0 items-center gap-1.5 rounded-md border border-ds-border-input bg-surface px-3">
      <span aria-hidden="true" className="shrink-0 font-sans text-sm text-muted">
        $
      </span>
      <input
        {...props}
        inputMode={props.inputMode ?? 'decimal'}
        className={cn(
          'min-w-0 flex-1 border-0 bg-transparent text-right font-sans text-sm font-medium tabular-nums text-ink outline-none',
          className
        )}
      />
      <span aria-hidden="true" className="shrink-0 font-sans text-xs font-medium text-muted">
        {currency}
      </span>
    </div>
  );
}
