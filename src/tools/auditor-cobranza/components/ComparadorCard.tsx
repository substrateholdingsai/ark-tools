// src/tools/auditor-cobranza/components/ComparadorCard.tsx

import type { EstadoDictamen } from '../types';
import { ESTADOS_DICTAMEN } from '../types';
import { Card, Chip, SegmentedControl } from '@/components/ds';

interface ComparadorCardProps {
  id: string;
  codigo?: string;
  campo: string;
  pregunta: string;
  riesgo: string;
  fundamento?: string;
  impactoContable?: string;
  recomendacion?: string;
  estado: EstadoDictamen;
  nota?: string;
  onEstadoChange: (estado: EstadoDictamen) => void;
  onNotaChange: (nota: string) => void;
}

const ESTADO_LABELS: Record<string, string> = {
  COINCIDE: 'Coincide',
  DIFIERE: 'Difiere',
  PARCIAL: 'Parcial',
  NO_VERIFICABLE: 'No verificable',
  SIN_DATO: 'Sin dato',
};

function obtenerColorRiesgo(riesgo: string): string {
  switch (riesgo) {
    case 'CRITICO':
      return 'text-ds-error';
    case 'ALTO':
      return 'text-ds-warning';
    case 'MEDIO':
      return 'text-ds-warning';
    case 'BAJO':
      return 'text-ds-success';
    default:
      return 'text-muted';
  }
}

export function ComparadorCard({
  id,
  codigo,
  campo,
  pregunta,
  riesgo,
  fundamento,
  impactoContable,
  recomendacion,
  estado,
  nota,
  onEstadoChange,
  onNotaChange,
}: ComparadorCardProps) {
  return (
    <Card data-comparador-id={id}>
      {/* Header */}
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {codigo && <Chip className="mb-2">{codigo}</Chip>}
          <h3 className="text-sm font-semibold leading-tight text-ink">{campo}</h3>
          <p className="mt-1 text-xs leading-5 text-muted">{pregunta}</p>
        </div>
        <Chip className={obtenerColorRiesgo(riesgo)}>{riesgo}</Chip>
      </div>

      <SegmentedControl
        label={campo}
        value={estado}
        onChange={onEstadoChange}
        options={ESTADOS_DICTAMEN.map((est) => ({ value: est, label: ESTADO_LABELS[est] }))}
        className="mb-4 grid grid-cols-2 gap-2"
      />

      <div className="mb-3">
        <textarea
          value={nota ?? ''}
          onChange={(e) => onNotaChange(e.target.value)}
          placeholder="Nota del auditor..."
          rows={2}
          className="w-full resize-none rounded-md border border-ds-border-input bg-surface px-3 py-2 text-sm text-ink focus:border-ds-primary focus:outline-none"
        />
      </div>

      {/* Info adicional */}
      <div className="space-y-1.5">
        {fundamento && (
          <p className="text-xs text-muted">
            <span className="font-bold">Fundamento:</span> {fundamento}
          </p>
        )}
        {impactoContable && (
          <p className="text-xs text-muted">
            <span className="font-bold">Impacto:</span> {impactoContable}
          </p>
        )}
        {recomendacion && (
          <p className="text-xs text-muted">
            <span className="font-bold">Rec.:</span> {recomendacion}
          </p>
        )}
      </div>
    </Card>
  );
}
