/**
 * ARK LEDGER — Herramienta #16: Motor de Conciliación Anexo 24
 * ResumenCuadreDome: Visualizador del estado del cuadre (Cuadrado / Diferencias)
 * encapsulado en el LiquidGlassDome institucional con sombra física dorada.
 */

import { Card, SummaryRow, TotalBlock } from '@/components/ds';
import {
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  Ban,
  ArrowRightLeft,
  DollarSign,
  Scale,
} from 'lucide-react';
import type { ResumenConciliacion } from '../types';

interface ResumenCuadreDomeProps {
  resumen: ResumenConciliacion | null;
}

const fmtMoneda = (val: number) =>
  `$${val.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function ResumenCuadreDome({ resumen }: ResumenCuadreDomeProps) {
  if (!resumen) return null;

  const {
    cuadrado,
    diferencia,
    totalCFDIsProcesados,
    totalCFDIsVigentes,
    totalCFDIsCancelados,
    totalImporteFacturado,
    totalDebe,
    totalHaber,
    totalIVA16,
    totalRetenciones,
  } = resumen;

  return (
    <Card>
      <div className="space-y-6">
        {/* Encabezado del Cuadre con Estatus */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ds-hairline pb-4">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${
                cuadrado
                  ? 'border-ds-hairline bg-surface text-ds-success'
                  : 'border-ds-hairline bg-surface text-ds-warning'
              }`}
            >
              {cuadrado ? <CheckCircle2 size={26} /> : <AlertTriangle size={26} />}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted">
                  Estado del Cuadre Contable Anexo 24
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border border-ds-hairline bg-surface px-2.5 py-0.5 text-xs font-bold ${
                    cuadrado ? 'text-ds-success' : 'text-ds-error'
                  }`}
                >
                  {cuadrado ? 'CUADRADO (Debe = Haber)' : 'DIFERENCIA DETECTADA'}
                </span>
              </div>
              <h2 className="mt-1 font-sans text-2xl font-bold text-ink">
                {cuadrado
                  ? 'Conciliación Cuadrada al Centavo'
                  : `Descuadre de ${fmtMoneda(diferencia)}`}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <TotalBlock label="Diferencia" value={<>{fmtMoneda(diferencia)} MXN</>} />
          </div>
        </div>

        {/* 4 KPIs de Control Financiero y Auditoría */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          {/* Facturación Total Vigente */}
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <SummaryRow
              label={
                <>
                  Total Facturado <DollarSign size={15} className="inline text-ds-primary" />
                </>
              }
              value={fmtMoneda(totalImporteFacturado)}
              className="border-t-0"
            />
            <div className="mt-1 flex items-center gap-1 text-xs text-muted">
              <FileCheck size={12} className="text-ds-success" />
              <span>{totalCFDIsVigentes} vigentes a contabilizar</span>
            </div>
          </div>

          {/* Filtro de Cancelados SAT */}
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-bold">Filtro Metadata SAT</span>
              <Ban size={15} className="text-ds-error" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-ink">
              {totalCFDIsCancelados}{' '}
              <span className="text-xs font-normal text-muted">/ {totalCFDIsProcesados}</span>
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-ds-error">
              <span>Descartados de pólizas</span>
            </div>
          </div>

          {/* Cargos (Debe) */}
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-bold">Total Cargos (Debe)</span>
              <Scale size={15} className="text-ds-primary" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-ink">
              {fmtMoneda(totalDebe)}
            </div>
            <div className="mt-1 text-xs text-muted">
              Clientes + Retenciones ({fmtMoneda(totalRetenciones)})
            </div>
          </div>

          {/* Abonos (Haber) */}
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <div className="flex items-center justify-between text-muted">
              <span className="text-xs font-bold">Total Abonos (Haber)</span>
              <ArrowRightLeft size={15} className="text-ds-primary" />
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-ink">
              {fmtMoneda(totalHaber)}
            </div>
            <div className="mt-1 text-xs text-muted">
              Ingresos (
              {fmtMoneda(
                resumen.totalSubtotal16 +
                  resumen.totalSubtotal8 +
                  resumen.totalSubtotal0 +
                  resumen.totalSubtotalExento
              )}
              ) + IVA ({fmtMoneda(totalIVA16)})
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
