import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface SummaryRowProps {
  label: ReactNode;
  value: ReactNode;
  className?: string;
  valueClassName?: string;
}

export function SummaryRow({ label, value, className, valueClassName }: SummaryRowProps) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 border-t border-ds-hairline py-2 font-sans text-sm',
        className
      )}
    >
      <span className="text-muted">{label}</span>
      <span className={cn('text-right font-medium tabular-nums text-ink', valueClassName)}>
        {value}
      </span>
    </div>
  );
}
