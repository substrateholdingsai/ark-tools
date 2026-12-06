import type { TotalesBalance } from '../types';

export function GraficosClasificacion({ totales }: { totales: TotalesBalance | null }) {
  if (!totales) return null;
  const items = [
    { label: 'Activo Corriente', val: totales.totalActivoCorriente },
    { label: 'Activo No Corriente', val: totales.totalActivoNoCorriente },
    { label: 'Pasivo', val: totales.totalPasivo },
    { label: 'Patrimonio', val: totales.totalPatrimonio },
  ];
  const max = Math.max(...items.map((i) => i.val), 1);

  return (
    <div className="rounded-lg border border-line bg-surface p-6">
      <h3 className="font-sans text-sm font-bold text-ds-primary">Composición Patrimonial</h3>
      <div className="mt-4 space-y-2">
        {items.map((i) => (
          <div key={i.label}>
            <div className="flex justify-between font-sans text-xs text-muted">
              <span>{i.label}</span>
              <span className="tabular-nums">${Math.round(i.val).toLocaleString('es-MX')}</span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-ds-canvas">
              <div
                className="h-2 rounded-full bg-ds-primary"
                style={{ width: `${(i.val / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
