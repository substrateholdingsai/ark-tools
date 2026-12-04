/**
 * ARK LEDGER — Calculadora ISN 2026
 * ResumenISN
 */

import { ArrowUpRight, Download } from 'lucide-react';
import { Button, Card, SummaryRow, TotalBlock } from '@/components/ds';
import { formatearMXN, formatearPorcentaje } from '../lib/calcularISN';
import type { Estado, ResultadoISN } from '../types';

interface ResumenISNProps {
  resultado: ResultadoISN;
  estado: Estado;
  onExport?: () => void;
  onExportAafy?: () => void;
}

export function ResumenISN({ resultado, estado, onExport, onExportAafy }: ResumenISNProps) {
  const descargaDeshabilitada = resultado.baseGravable <= 0;

  return (
    <Card className="p-5">
      <div className="mb-3">
        <div className="font-sans text-xs font-medium text-muted">
          Resumen ISN {resultado.ejercicio}
        </div>
        <h2 className="mt-0.5 font-sans text-xl font-semibold leading-snug text-ink">
          {estado.nombre}
        </h2>
      </div>

      <div>
        <SummaryRow
          label="Estado / Ejercicio"
          value={`${estado.nombre} (${resultado.ejercicio})`}
        />
        <SummaryRow label="Base gravable" value={formatearMXN(resultado.baseGravable)} />
        <SummaryRow label="Tasa bruta" value={formatearPorcentaje(resultado.tasaBruta)} />
        <SummaryRow label="ISN bruto" value={formatearMXN(resultado.isnBruto)} />
        {estado.id === 'YUC' && (
          <SummaryRow
            label="Estímulo Decreto 147/2025 (−0.75%)"
            value={`−${formatearMXN(resultado.estimulo)}`}
            valueClassName="text-ds-success"
          />
        )}
        <SummaryRow
          label="Tasa efectiva neta"
          value={formatearPorcentaje(resultado.tasaEfectiva)}
        />
        {resultado.totalExento > 0 && (
          <SummaryRow label="Exento (informativo)" value={formatearMXN(resultado.totalExento)} />
        )}
        <SummaryRow label="Fundamento" value={resultado.articuloAplicado} />
      </div>

      {estado.id === 'YUC' && !resultado.estimuloConfirmado && (
        <div
          role="alert"
          className="mt-3 rounded-md border border-ds-warning bg-ds-canvas px-3 py-2 font-sans text-xs font-medium text-ds-warning"
        >
          Estímulo no confirmado para gobierno estatal (tasa bruta 4.75%).
        </div>
      )}

      <TotalBlock
        label="ISN neto a pagar"
        value={formatearMXN(resultado.isnNeto)}
        formula={`${formatearMXN(resultado.baseGravable)} × ${formatearPorcentaje(resultado.tasaEfectiva)}`}
      />

      {onExport && (
        <div className="mt-4 space-y-2">
          <Button variant="primary" fullWidth onClick={onExport} disabled={descargaDeshabilitada}>
            <Download size={16} strokeWidth={2.5} />
            Descargar Excel (CSV)
            <ArrowUpRight size={14} strokeWidth={2.5} />
          </Button>
          <div className="text-center font-sans text-xs text-muted">
            Incluye desglose de percepciones · Compatible con Excel/Sheets
          </div>
          {estado.id === 'YUC' && onExportAafy && (
            <div className="border-t border-ds-hairline pt-3">
              <Button fullWidth onClick={onExportAafy} disabled={descargaDeshabilitada}>
                <Download size={14} strokeWidth={2.5} />
                Cédula AAFY (Yucatán 3.75% / 3.0% MIPYME)
              </Button>
              <div className="mt-1.5 text-center font-sans text-xs text-muted">
                Papel de trabajo oficial conforme a Arts. 21-27 LGHY y Decreto 147/2025
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
