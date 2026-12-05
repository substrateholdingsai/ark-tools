/**
 * ARK LEDGER — Conversor XML a Excel
 * Componente: Tarjeta de Resumen Consolidado con el Design System ARK
 */

import React from 'react';
import { Receipt, Download, Trash2 } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ds';
import { formatearMXN } from '../lib/parserCFDI';
import type { ResumenLoteXML } from '../types';

interface ResumenLoteCardProps {
  resumen: ResumenLoteXML;
  onDescargarExcel: () => void;
  onLimpiar: () => void;
}

export const ResumenLoteCard: React.FC<ResumenLoteCardProps> = ({
  resumen,
  onDescargarExcel,
  onLimpiar,
}) => {
  return (
    <Card className="w-full">
      <div className="flex flex-col gap-6">
        {/* Cabecera del Resumen */}
        <div className="flex flex-col justify-between gap-4 border-b border-ds-hairline pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-ds-hairline bg-ds-primary-tint text-ds-primary">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-sans text-xl font-bold text-ink">Consolidado del Lote</h3>
                <Chip>
                  {resumen.totalValidos} / {resumen.totalArchivos} CFDI
                </Chip>
              </div>
              <p className="text-xs text-muted">
                {resumen.totalConError > 0
                  ? `${resumen.totalConError} archivo(s) con inconsistencias o sin comprobante`
                  : 'Todos los comprobantes leídos satisfactoriamente'}
              </p>
            </div>
          </div>

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button onClick={onLimpiar} title="Limpiar comprobantes cargados">
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </Button>
            <Button variant="primary" onClick={onDescargarExcel}>
              <Download className="h-4 w-4 stroke-[2.2]" />
              DESCARGAR CSV PARA EXCEL
            </Button>
          </div>
        </div>

        {/* Cifra Clave: Total Consolidado */}
        <div className="flex flex-col justify-between gap-6 rounded-lg border border-ds-hairline bg-ds-canvas p-6 md:flex-row md:items-end">
          <div>
            <span className="text-sm font-semibold text-muted">
              Gran Total Facturado (IVA e Impuestos incluidos)
            </span>
            <p className="mt-1 text-3xl font-bold tabular-nums text-ink">
              {formatearMXN(resumen.sumaTotal)}
            </p>
          </div>

          {/* Desglose de Comprobantes por tipo */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink">
              <span className="h-2 w-2 rounded-full bg-ds-primary" />
              {resumen.conteoIngresos} Ingreso
            </span>
            {resumen.conteoEgresos > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink">
                <span className="h-2 w-2 rounded-full bg-ds-primary" />
                {resumen.conteoEgresos} Egreso
              </span>
            )}
            {resumen.conteoNomina > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink">
                <span className="h-2 w-2 rounded-full bg-ds-primary" />
                {resumen.conteoNomina} Nómina
              </span>
            )}
            {resumen.conteoOtros > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink">
                <span className="h-2 w-2 rounded-full bg-ds-primary" />
                {resumen.conteoOtros} Pago/Otro
              </span>
            )}
          </div>
        </div>

        {/* Matriz de Importes Detallados */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Subtotal</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {formatearMXN(resumen.sumaSubtotal)}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Descuentos</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {formatearMXN(resumen.sumaDescuento)}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">IVA 16% Trasladado</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {formatearMXN(resumen.sumaIVA16)}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Retenciones (ISR / IVA)</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {formatearMXN(resumen.sumaImpuestosRetenidos)}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
