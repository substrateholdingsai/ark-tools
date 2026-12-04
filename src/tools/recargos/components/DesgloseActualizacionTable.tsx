import { CheckCircle2, Info, Scale, TrendingUp } from 'lucide-react';
import { Card, Chip, DataTile, SummaryRow } from '@/components/ds';
import type { ResultadoRecargos } from '../types';

interface Props {
  resultado: ResultadoRecargos;
}

export function DesgloseActualizacionTable({ resultado }: Props) {
  const { factorDetalle, desgloseMeses } = resultado;
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ds-hairline pb-4">
          <div>
            <div className="font-sans text-xs font-medium text-muted">
              FUNDAMENTO TÉCNICO · ART. 17-A CFF
            </div>
            <h3 className="mt-1 font-sans text-lg font-semibold text-ink">
              Cálculo del Factor de Actualización Inflacionaria
            </h3>
          </div>
          <Chip className="text-ds-success">
            <CheckCircle2 size={13} />
            Factor Truncado a 4 Decimales
          </Chip>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <DataTile
            label="INPC Numerador (Mes Anterior al Pago)"
            value={`${factorDetalle.inpcReciente.toFixed(3)} · ${factorDetalle.periodoInpcReciente}`}
          />
          <DataTile
            label="INPC Denominador (Mes Anterior Adeudo)"
            value={`${factorDetalle.inpcAntiguo.toFixed(3)} · ${factorDetalle.periodoInpcAntiguo}`}
          />
          <DataTile
            label="Factor Aplicado (Truncado Art. 17-A)"
            value={`${resultado.factorActualizacion.toFixed(4)} · ${factorDetalle.esDeflacion ? 'Deflación protegida (=1.0)' : `Cociente: ${factorDetalle.cociente.toFixed(6)}`}`}
          />
        </div>
        {factorDetalle.notaPublicacion && (
          <div className="mt-4 flex items-start gap-2 rounded-md border border-ds-hairline bg-ds-canvas p-3 text-xs text-ds-primary">
            <Info size={16} className="mt-0.5 shrink-0" />
            <span>{factorDetalle.notaPublicacion}</span>
          </div>
        )}
        <div className="mt-4 rounded-md border border-ds-hairline bg-surface px-4 py-3 font-sans text-sm">
          <SummaryRow
            label={
              <span className="flex items-center gap-2">
                <Scale size={15} />
                Efecto Inflacionario Determinado:
              </span>
            }
            value={`+$${resultado.montoActualizacion.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`}
          />
          <SummaryRow
            label="Impuesto Actualizado:"
            value={`$${resultado.impuestoActualizado.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`}
          />
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ds-hairline pb-4">
          <div>
            <div className="font-sans text-xs font-medium text-muted">
              TABLA AUDITABLE MES A MES
            </div>
            <h3 className="mt-1 font-sans text-lg font-semibold text-ink">
              Devengación de Recargos por Mora (Art. 21 CFF & LIF Art. 8)
            </h3>
          </div>
          <div className="flex items-center gap-1.5 font-sans text-xs text-muted">
            <TrendingUp size={14} />
            {resultado.mesesMora} meses transcurridos ({resultado.tasaRecargosTotal}% acumulado)
          </div>
        </div>
        {desgloseMeses.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted">
            No se generaron meses de mora. El pago se encuentra en tiempo o dentro de la fecha
            límite legal.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left font-sans text-xs">
              <thead>
                <tr className="border-b border-ds-hairline text-muted">
                  <th className="pb-3 pr-2">Mes #</th>
                  <th className="px-3 pb-3">Periodo Cómputo</th>
                  <th className="px-3 pb-3 text-right">Tasa Mes</th>
                  <th className="px-3 pb-3 text-right">Tasa Acum.</th>
                  <th className="px-3 pb-3 text-right">Base Actualizada</th>
                  <th className="px-3 pb-3 text-right">Recargo Mes</th>
                  <th className="pb-3 pl-3 text-right">Recargo Acumulado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ds-hairline">
                {desgloseMeses.map((fila) => (
                  <tr key={fila.numero}>
                    <td className="py-2.5 pr-2 font-medium text-muted">{fila.numero}</td>
                    <td className="px-3 py-2.5 font-medium text-ink">{fila.periodo}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                      {fila.tasaMensual}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium tabular-nums text-ink">
                      {fila.tasaAcumulada}%
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                      ${fila.baseCalculo.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-muted">
                      +${fila.recargoMes.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-medium tabular-nums text-ink">
                      ${fila.recargoAcumulado.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ds-primary bg-ds-canvas font-semibold">
                  <td colSpan={2} className="px-3 py-3">
                    Total Recargos por Mora ({resultado.mesesMora} meses)
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {resultado.tasaRecargosMensual}%
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {resultado.tasaRecargosTotal}%
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    $
                    {resultado.impuestoActualizado.toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </td>
                  <td className="px-3 py-3 text-right text-muted">—</td>
                  <td className="py-3 pl-3 text-right tabular-nums">
                    ${resultado.montoRecargos.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
