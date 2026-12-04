import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DataTileProps {
  label: ReactNode;
  value: ReactNode;
  className?: string;
}

export function DataTile({ label, value, className }: DataTileProps) {
  return (
    <div className={cn('rounded-md bg-ds-canvas px-3 py-2.5', className)}>
      <div className="font-sans text-xs font-medium text-muted">{label}</div>
      <div className="mt-1 font-sans text-sm font-medium text-ink">{value}</div>
    </div>
  );
}
