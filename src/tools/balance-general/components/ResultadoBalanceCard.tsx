import { CheckCircle2, XCircle } from 'lucide-react';
import type { TotalesBalance } from '../types';

export function ResultadoBalanceCard({ totales }: { totales: TotalesBalance | null }) {
  if (!totales) return null;
  const ok = totales.cuadrado;

  return (
    <div className="rounded-lg border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-sans text-sm font-bold text-ds-primary">Ecuación Contable</h3>
          <p className="mt-1 text-lg font-bold text-ink">Activo = Pasivo + Patrimonio</p>
          <p className="font-sans text-sm text-muted">
            A=${totales.totalActivo.toFixed(2)} · P+P=${totales.totalPasivoPatrimonio.toFixed(2)} ·
            Dif=${totales.diferencia.toFixed(2)}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 font-sans text-xs font-bold">
          {ok ? (
            <>
              <CheckCircle2 size={14} className="text-ds-success" />
              <span className="text-ds-success">CUADRADO</span>
            </>
          ) : (
            <>
              <XCircle size={14} className="text-ds-error" />
              <span className="text-ds-error">NO CUADRADO</span>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { k: 'Activo', v: totales.totalActivo },
          { k: 'Pasivo', v: totales.totalPasivo },
          { k: 'Patrimonio', v: totales.totalPatrimonio },
          { k: 'P+P', v: totales.totalPasivoPatrimonio },
        ].map((x) => (
          <div key={x.k} className="rounded-lg border border-line bg-ds-canvas p-3">
            <p className="font-sans text-xs text-muted">{x.k}</p>
            <p className="mt-0.5 font-sans text-base font-bold text-ink">
              ${x.v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
