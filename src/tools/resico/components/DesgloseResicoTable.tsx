import { Info } from 'lucide-react';
import { Card } from '@/components/ds';
import type { ResultadoResico } from '../types';

interface Props {
  resultado: ResultadoResico;
}

export function DesgloseResicoTable({ resultado }: Props) {
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-sans text-xs font-medium text-muted">ANÁLISIS CONCEPTUAL</p>
          <h3 className="mt-1 font-sans text-base font-semibold text-ink">
            Cédula Analítica de Liquidación
          </h3>
        </div>
        <span className="font-sans text-xs text-muted">
          {resultado.desglose.length} renglones evaluados
        </span>
      </div>

      <div className="overflow-x-auto rounded-md border border-ds-hairline">
        <table className="w-full text-left font-sans text-xs">
          <thead className="border-b border-ds-hairline bg-ds-canvas font-medium text-muted">
            <tr>
              <th className="px-3 py-3">Concepto</th>
              <th className="px-3 py-3 text-right">Base Gravable</th>
              <th className="px-3 py-3 text-center">Tasa</th>
              <th className="px-3 py-3 text-right">Importe</th>
              <th className="px-3 py-3 text-left">Fundamento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ds-hairline">
            {resultado.desglose.map((item, idx) => {
              const esDeduccion = item.naturaleza === 'deduccion' || item.naturaleza === 'a_favor';
              const esTotal = item.concepto.startsWith('(=)');

              return (
                <tr
                  key={idx}
                  className={`transition-colors hover:bg-ds-canvas ${
                    esTotal ? 'font-medium text-ink' : ''
                  }`}
                >
                  <td className="px-3 py-2.5 text-ink">{item.concepto}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                    {item.base > 0
                      ? `$${item.base.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`
                      : '-'}
                  </td>
                  <td className="px-3 py-2.5 text-center tabular-nums text-muted">
                    {item.tasaPct > 0 ? `${item.tasaPct.toFixed(2)}%` : '-'}
                  </td>
                  <td
                    className={`px-3 py-2.5 text-right font-medium tabular-nums ${
                      esDeduccion ? 'text-ds-success' : 'text-ink'
                    }`}
                  >
                    {item.importe !== 0 ? (
                      <>
                        {item.importe < 0 ? '-' : ''}$
                        {Math.abs(item.importe).toLocaleString('es-MX', {
                          minimumFractionDigits: 2,
                        })}
                      </>
                    ) : (
                      '$0.00'
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-muted">{item.fundamento}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {resultado.advertencias.length > 0 && (
        <div className="space-y-2 border-t border-ds-hairline pt-4">
          <span className="block font-sans text-sm font-medium text-ink">
            Notas de Auditoría y Dictamen Legal
          </span>
          {resultado.advertencias.map((adv, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-md border border-ds-warning bg-ds-canvas p-3 font-sans text-xs leading-normal text-ds-body-strong"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ds-warning" />
              <span>{adv}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
