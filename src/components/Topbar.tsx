import { HelpCircle, Menu } from 'lucide-react';
import { currentBrand } from '@/config/brand';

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

      <a
        href={currentBrand.whatsappLink}
        target="_blank"
        rel="noopener noreferrer"
        className="grid h-10 w-10 place-items-center rounded-md border border-transparent text-slate transition hover:border-ds-hairline hover:bg-ds-canvas hover:text-ink"
        aria-label="Ayuda por WhatsApp"
        title="Ayuda por WhatsApp"
      >
        <HelpCircle className="h-[18px] w-[18px]" aria-hidden="true" />
      </a>
    </header>
  );
}
