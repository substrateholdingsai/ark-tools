import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
}

export function Chip({ children, className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border border-ds-hairline bg-surface px-3 py-1 font-sans text-xs font-medium text-ds-body-strong',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
