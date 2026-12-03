/**
 * BadgeGold
 *
 * Badge dorado para destacar valor (ganancia, verificación, etc.).
 * Solo se usa para señales positivas.
 *
 * @see DESIGN_SYSTEM.md §5.7
 */

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface BadgeGoldProps {
  children: ReactNode;
  /** Tamaño. Default: 'md' */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'px-2 py-0.5',
  md: 'px-2.5 py-0.5',
  lg: 'px-3 py-1',
} as const;

export function BadgeGold({ children, size = 'md', className }: BadgeGoldProps) {
  return (
    <span
      className={cn(
        'badge-gold inline-flex items-center gap-1.5 rounded-full font-sans text-[12px] font-medium tracking-normal',
        sizeClasses[size],
        className
      )}
    >
      {children}
    </span>
  );
}
