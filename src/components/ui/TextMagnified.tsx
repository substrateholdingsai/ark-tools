/**
 * TextMagnified
 *
 * El componente más importante del sistema. Se usa SOLO para totales de dinero.
 * Aplica Playfair 900 + text-shadow triple + drop-shadow dorado.
 *
 * @see DESIGN_SYSTEM.md §5.5
 */

import type { ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TextMagnifiedProps {
  children: ReactNode;
  /** Elemento HTML a renderizar. Default: 'div' */
  as?: ElementType;
  /** Tamaño del texto. Default: 'lg' */
  size?: 'md' | 'lg' | 'xl' | '2xl';
  /** Clases adicionales */
  className?: string;
}

const sizeClasses = {
  md: 'text-[28px]',
  lg: 'text-[32px] md:text-[40px]',
  xl: 'text-[40px]',
  '2xl': 'text-[40px] md:text-[48px]',
} as const;

export function TextMagnified({
  children,
  as: Component = 'div',
  size = 'lg',
  className,
}: TextMagnifiedProps) {
  return (
    <Component
      className={cn(
        'text-magnified font-sans font-bold tabular-nums leading-[1.15] tracking-[-0.5px] text-ink',
        sizeClasses[size],
        className
      )}
    >
      {children}
    </Component>
  );
}
