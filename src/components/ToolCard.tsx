/**
 * ToolCard
 *
 * Tarjeta de herramienta. Muestra icono, título, descripción y badge.
 * Se usa en el dashboard y en cada categoría.
 */

import type { LucideIcon } from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Chip } from './ds';

interface ToolCardProps {
  /** Icono de Lucide */
  icon?: LucideIcon;
  /** Título de la herramienta */
  title: string;
  /** Descripción breve */
  description: string;
  /** Badge opcional (ej. "Preview", "IMSS 2026") */
  badge?: string;
  /** Se conserva por compatibilidad; todos los badges se muestran como Chip neutral */
  badgeVariant?: 'gold' | 'navy' | 'muted' | 'neutral';
  /** Categoría opcional */
  category?: string;
  /** Callback al hacer click */
  onSelect?: () => void;
  /** Alias para onSelect */
  onClick?: () => void;
  /** Deshabilitado */
  disabled?: boolean;
  className?: string;
}

export function ToolCard({
  icon: Icon,
  title,
  description,
  badge,
  category,
  onSelect,
  onClick,
  disabled = false,
  className,
}: ToolCardProps) {
  const handleClick = onSelect ?? onClick;

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        'group flex flex-col rounded-lg border border-ds-hairline bg-surface p-5 text-left font-sans',
        'transition-colors hover:border-ds-border-input hover:bg-ds-canvas',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-ds-primary focus-visible:ring-offset-2',
        disabled && 'cursor-not-allowed opacity-50 hover:border-ds-hairline hover:bg-surface',
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        {Icon ? (
          <div className="grid h-10 w-10 place-items-center rounded-md border border-ds-hairline bg-ds-primary-tint text-ds-primary">
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
          </div>
        ) : category ? (
          <span className="text-xs font-medium text-muted">{category}</span>
        ) : (
          <div />
        )}
        {badge && <Chip>{badge}</Chip>}
      </div>

      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1 text-sm text-muted">{description}</p>

      <div className="mt-auto pt-4">
        <span className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-ds-border-input bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors group-hover:bg-ds-canvas">
          Abrir
          <ArrowRight
            size={14}
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </button>
  );
}

export default ToolCard;
