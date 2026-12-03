/**
 * GlassButton
 *
 * Botón principal del sistema. Variante 'primary' usa gradiente dorado.
 * Incluye la animación de presión (translateY 4px) del sistema Ark.
 *
 * @see DESIGN_SYSTEM.md §5.4
 */

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Variante visual. Default: 'default' */
  variant?: 'default' | 'primary';
  /** Tamaño. Default: 'md' */
  size?: 'sm' | 'md' | 'lg';
  /** Ancho completo */
  fullWidth?: boolean;
}

const sizeClasses = {
  sm: 'min-h-8 px-3 text-[13px]',
  md: 'min-h-10 px-4 text-[14px]',
  lg: 'min-h-11 px-5 text-[14px]',
} as const;

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(
  (
    {
      variant = 'default',
      size = 'md',
      fullWidth = false,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'glass-btn min-h-10 rounded-[6px] py-1.5 font-sans text-[14px] font-semibold normal-case tracking-normal',
          'inline-flex items-center justify-center gap-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          variant === 'primary' && 'glass-btn-primary',
          sizeClasses[size],
          fullWidth && 'w-full',
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

GlassButton.displayName = 'GlassButton';
