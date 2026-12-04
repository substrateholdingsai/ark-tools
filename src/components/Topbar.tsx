import { Bell, HelpCircle, Menu, Search } from 'lucide-react';
import { currentBrand } from '@/config/brand';
import { Chip } from '@/components/ds';

interface TopbarProps {
  onOpenSidebar: () => void;
  currentToolLabel?: string;
}

export function Topbar({ onOpenSidebar, currentToolLabel }: TopbarProps) {
  return (
    <header className="flex h-[52px] flex-none items-center gap-3.5 border-b border-ds-hairline bg-surface px-4">
      <button
        type="button"
        onClick={onOpenSidebar}
        className="grid h-10 w-10 place-items-center rounded-md border border-transparent text-slate transition hover:border-ds-hairline hover:bg-ds-canvas hover:text-ink md:hidden"
        aria-label="Abrir navegación"
      >
        <Menu className="h-[18px] w-[18px]" />
      </button>

      <div className="flex min-w-0 items-center gap-1.5 font-sans text-[13px] text-muted">
        <span className="hidden sm:inline">{currentBrand.brandName}</span>
        <span className="hidden text-faint sm:inline">/</span>
        <span className="hidden sm:inline">Despacho</span>
        <span className="hidden text-faint sm:inline">/</span>
        <b className="truncate font-semibold text-ink">{currentToolLabel || 'Panel'}</b>
      </div>

      <div className="flex-1" />

      <button
        type="button"
        className="hidden min-w-[236px] items-center gap-2 rounded-md border border-ds-border-input bg-surface px-3 py-2 text-left font-sans text-xs text-muted transition hover:bg-ds-canvas sm:flex"
      >
        <Search className="h-3.5 w-3.5 text-faint" />
        <span className="flex-1">Buscar herramienta o folio…</span>
        <kbd className="rounded border border-ds-hairline bg-surface px-1 py-0.5 font-sans text-xs font-medium text-slate">
          ⌘K
        </kbd>
      </button>

      <Chip className="hidden sm:inline-flex">
        <span className="h-1.5 w-1.5 rounded-full bg-ds-success" />
        PRODUCCIÓN
      </Chip>

      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-md border border-transparent text-slate transition hover:border-ds-hairline hover:bg-ds-canvas hover:text-ink"
        aria-label="Notificaciones"
      >
        <Bell className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        className="grid h-10 w-10 place-items-center rounded-md border border-transparent text-slate transition hover:border-ds-hairline hover:bg-ds-canvas hover:text-ink"
        aria-label="Ayuda"
      >
        <HelpCircle className="h-[18px] w-[18px]" />
      </button>
    </header>
  );
}
