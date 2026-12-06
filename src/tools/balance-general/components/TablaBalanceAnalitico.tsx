import type { ResultadoAnalisis } from '../types';

export function TablaBalanceAnalitico({ res }: { res: ResultadoAnalisis | null }) {
  if (!res) return null;
  const fmt = (n: number | null) =>
    n === null || n === undefined
      ? '-'
      : n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtPct = (n: number | null) => (n === null || n === undefined ? '-' : `${n.toFixed(2)}%`);

  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface">
      <table className="min-w-full divide-y divide-line font-sans text-xs">
        <thead className="bg-ds-canvas">
          <tr>
            <th
              scope="col"
              className="px-4 py-2 text-left font-sans text-xs font-bold text-ds-primary"
            >
              Código
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-left font-sans text-xs font-bold text-ds-primary"
            >
              Cuenta
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              Monto BG (Actual)
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              Monto LY (Anterior)
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              Variación $
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              AH %
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              AV % (Actual)
            </th>
            <th
              scope="col"
              className="px-4 py-2 text-right font-sans text-xs font-bold text-ds-primary"
            >
              AV % (Anterior)
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {res.cuentas.map((c) => (
            <tr key={c.id} className="hover:bg-ds-canvas">
              <td className="px-4 py-1.5 font-mono text-muted">{c.codigo}</td>
              <td className="px-4 py-1.5 text-ink">{c.nombre}</td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                ${fmt(c.montoActual)}
              </td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                ${fmt(c.montoAnterior)}
              </td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                {fmt(c.variacionAbsoluta)}
              </td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                {fmtPct(c.variacionPorcentual)}
              </td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                {fmtPct(c.analisisVerticalActual)}
              </td>
              <td className="px-4 py-1.5 text-right font-mono tabular-nums">
                {fmtPct(c.analisisVerticalAnterior)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
