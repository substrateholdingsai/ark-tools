/**
 * ARK LEDGER — Calculadora Nómina Rápida 2026
 * PeriodoSelector
 *
 * Selector de período de pago: Diario, Semanal, Quincenal, Mensual.
 * Usa pills con estado activo (navy) e inactivo (surface).
 */

import { Card, SegmentedControl } from '@/components/ds';
import { LISTA_PERIODOS } from '../data/periodos';
import type { Periodo } from '../types';

interface PeriodoSelectorProps {
  /** Período actualmente seleccionado */
  value: Periodo;
  /** Callback al cambiar de período */
  onChange: (periodo: Periodo) => void;
}

export function PeriodoSelector({ value, onChange }: PeriodoSelectorProps) {
  return (
    <Card>
      <div>
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-sans text-base font-semibold text-ink">1. Período de pago</h2>
          <span className="font-sans text-xs text-muted">{LISTA_PERIODOS.length} opciones</span>
        </div>

        {/* Grid de 4 botones */}
        <SegmentedControl
          label="Período de pago"
          value={value}
          onChange={onChange}
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          options={LISTA_PERIODOS.map((periodo) => ({
            value: periodo.id,
            label: (
              <span className="flex flex-col items-center gap-1">
                <span>{periodo.label}</span>
                <span className="text-xs">{periodo.dias}d</span>
              </span>
            ),
          }))}
        />

        {/* Info del período activo */}
        <div className="mt-4 flex items-center justify-between rounded-md bg-ds-canvas px-4 py-3">
          <div className="text-xs text-muted">
            <span className="font-sans font-semibold capitalize text-ink">{value}</span>
            {' · '}
            {LISTA_PERIODOS.find((p) => p.id === value)?.vecesAlAnio} pagos/año
          </div>
          <div className="font-sans text-xs text-muted">Tabla ISR mensual adaptada</div>
        </div>
      </div>
    </Card>
  );
}
