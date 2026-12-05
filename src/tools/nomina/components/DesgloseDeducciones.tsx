/**
 * ARK LEDGER — Calculadora Nómina Rápida 2026
 * DesgloseDeducciones
 *
 * Desglose detallado de las retenciones: ISR (Art. 96 LISR) e IMSS obrero (LSS).
 */

import { useState } from 'react';
import { Card, SegmentedControl } from '@/components/ds';
import { formatearMXN } from '../lib/calcularISR';
import type { ResultadoNomina } from '../types';

interface DesgloseDeduccionesProps {
  resultado: ResultadoNomina;
}

export function DesgloseDeducciones({ resultado }: DesgloseDeduccionesProps) {
  const [tabActivo, setTabActivo] = useState<'todos' | 'isr' | 'imss'>('todos');

  const { isr, imss, sueldoBruto, totalDeducciones } = resultado;
  const pctRetencion =
    sueldoBruto > 0 ? Math.round((totalDeducciones / sueldoBruto) * 1000) / 10 : 0;

  return (
    <Card>
      <div className="space-y-5">
        {/* Header con tabs */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-sans text-base font-semibold text-ink">
              3. Desglose de Deducciones
            </h3>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              Total retenciones: {formatearMXN(totalDeducciones)} ({pctRetencion}% del bruto)
            </p>
          </div>

          {/* Selector de pestañas */}
          <SegmentedControl
            label="Desglose de Deducciones"
            value={tabActivo}
            onChange={setTabActivo}
            options={[
              { value: 'todos', label: 'Ambos' },
              { value: 'isr', label: 'ISR' },
              { value: 'imss', label: 'IMSS' },
            ]}
          />
        </div>

        {/* Barra visual de distribución */}
        <div className="space-y-1.5">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-ds-canvas">
            <div
              style={{
                width: `${totalDeducciones > 0 ? (isr.isrFinal / totalDeducciones) * 100 : 50}%`,
              }}
              className="h-full bg-ds-primary"
              title={`ISR: ${formatearMXN(isr.isrFinal)}`}
            />
            <div
              style={{
                width: `${totalDeducciones > 0 ? (imss.total / totalDeducciones) * 100 : 50}%`,
              }}
              className="h-full bg-muted"
              title={`IMSS: ${formatearMXN(imss.total)}`}
            />
          </div>
          <div className="flex items-center justify-between font-sans text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-ds-primary" />
              ISR: {formatearMXN(isr.isrFinal)}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-muted" />
              IMSS: {formatearMXN(imss.total)}
            </span>
          </div>
        </div>

        {/* Sección ISR */}
        {(tabActivo === 'todos' || tabActivo === 'isr') && (
          <div className="space-y-3 rounded-md border border-ds-hairline bg-ds-canvas p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-1.5 rounded-sm bg-ds-primary" />
                <h4 className="font-sans text-sm font-semibold text-ink">
                  Impuesto Sobre la Renta (ISR)
                </h4>
              </div>
              <span className="font-sans text-xs text-muted">Art. 96 LISR</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="rounded-md border border-ds-hairline bg-surface p-2">
                <div className="text-xs font-medium text-muted">Límite Inferior</div>
                <div className="mt-0.5 font-sans text-sm font-semibold text-ink">
                  {formatearMXN(isr.rangoTarifa.limiteInferior)}
                </div>
              </div>
              <div className="rounded-md border border-ds-hairline bg-surface p-2">
                <div className="text-xs font-medium text-muted">Tasa Marginal</div>
                <div className="mt-0.5 font-sans text-sm font-semibold text-ink">
                  {isr.rangoTarifa.tasaExcedente}%
                </div>
              </div>
              <div className="rounded-md border border-ds-hairline bg-surface p-2">
                <div className="text-xs font-medium text-muted">Cuota Fija</div>
                <div className="mt-0.5 font-sans text-sm font-semibold text-ink">
                  {formatearMXN(isr.rangoTarifa.cuotaFija)}
                </div>
              </div>
              <div className="rounded-md border border-ds-hairline bg-surface p-2">
                <div className="text-xs font-medium text-muted">Subsidio</div>
                <div className="mt-0.5 font-sans text-sm font-semibold text-ink">
                  {isr.subsidio > 0 ? `-${formatearMXN(isr.subsidio)}` : '$0.00'}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-ds-hairline pt-1 text-sm">
              <span className="font-semibold text-muted">ISR a retener:</span>
              <span className="font-sans font-semibold text-ink">{formatearMXN(isr.isrFinal)}</span>
            </div>
          </div>
        )}

        {/* Sección IMSS Obrero */}
        {(tabActivo === 'todos' || tabActivo === 'imss') && (
          <div className="space-y-3 rounded-md border border-ds-hairline bg-ds-canvas p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3.5 w-1.5 rounded-sm bg-muted" />
                <h4 className="font-sans text-sm font-semibold text-ink">IMSS Cuotas Obrero</h4>
              </div>
              <span className="font-sans text-xs text-muted">Ley del Seguro Social</span>
            </div>

            <div className="divide-y divide-ds-hairline">
              {imss.cuotas.map((cuota) => (
                <div key={cuota.ramo} className="flex items-center justify-between py-2 text-sm">
                  <div>
                    <span className="font-medium text-ink">{cuota.ramo}</span>
                    <span className="ml-2 font-sans text-xs text-muted">({cuota.porcentaje}%)</span>
                  </div>
                  <span className="font-sans font-semibold text-ink">
                    {formatearMXN(cuota.monto)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-ds-hairline pt-2 text-sm">
              <span className="font-semibold text-muted">Total IMSS Obrero:</span>
              <span className="font-sans font-semibold text-ink">{formatearMXN(imss.total)}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
