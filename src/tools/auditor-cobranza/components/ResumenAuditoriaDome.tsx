// src/tools/auditor-cobranza/components/ResumenAuditoriaDome.tsx

import { Card, Chip, SummaryRow, TotalBlock } from '@/components/ds';
import type { ResumenDictamen } from '../types';

interface ResumenAuditoriaDomeProps {
  resumen: ResumenDictamen;
  cliente?: string;
  revisor?: string;
}

function obtenerColorNivel(nivel: string): string {
  switch (nivel) {
    case 'CRITICO':
      return 'text-ds-error';
    case 'ALTO':
      return 'text-ds-warning';
    case 'MEDIO':
      return 'text-ds-warning';
    case 'BAJO':
      return 'text-ds-success';
    case 'SIN_HALLAZGOS':
      return 'text-ds-success';
    case 'SIN_EVALUAR':
    default:
      return 'text-muted';
  }
}

function obtenerTextoNivel(nivel: string): string {
  switch (nivel) {
    case 'CRITICO':
      return 'CRÍTICO';
    case 'ALTO':
      return 'ALTO';
    case 'MEDIO':
      return 'MEDIO';
    case 'BAJO':
      return 'BAJO';
    case 'SIN_HALLAZGOS':
      return 'SIN HALLAZGOS';
    case 'SIN_EVALUAR':
      return 'SIN EVALUAR';
    default:
      return nivel;
  }
}

export function ResumenAuditoriaDome({ resumen, cliente, revisor }: ResumenAuditoriaDomeProps) {
  return (
    <Card className="p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-muted">Resumen Ejecutivo</p>
          {cliente && <p className="mt-1 text-sm font-semibold text-ink">{cliente}</p>}
          {revisor && <p className="mt-0.5 text-xs text-muted">Revisor: {revisor}</p>}
        </div>
        <Chip>ARK AUDIT</Chip>
      </div>

      <TotalBlock label="SCORE /100" value={resumen.score} />
      <div className="mt-3 space-y-1">
        <SummaryRow label="HALLAZGOS" value={resumen.hallazgos} />
        <SummaryRow label="OBSERVACIONES" value={resumen.observaciones} />
        <SummaryRow
          label="Puntos de riesgo"
          value={
            <>
              {resumen.puntosRiesgo} / {resumen.puntosMaximos}
            </>
          }
        />
      </div>

      <div className="my-5 flex items-center justify-center">
        <Chip className={obtenerColorNivel(resumen.nivel)}>
          <span className="mr-1.5 h-2 w-2 rounded-full bg-current" />
          {obtenerTextoNivel(resumen.nivel)}
        </Chip>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'CRIT', value: resumen.criticos, color: 'text-ds-error' },
          { label: 'ALTO', value: resumen.altos, color: 'text-ds-warning' },
          { label: 'MED', value: resumen.medios, color: 'text-ds-warning' },
          { label: 'BAJO', value: resumen.bajos, color: 'text-ds-success' },
        ].map((item) => (
          <div key={item.label} className="rounded-md bg-ds-canvas px-3 py-2 text-center">
            <p className={`text-lg font-bold tabular-nums ${item.color}`}>{item.value}</p>
            <p className="text-xs text-muted">{item.label}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
