/**
 * ARK LEDGER — Validador de XMLs CFDI
 * Componente: Tarjeta de Resumen de Auditoría Fiscal
 */

import React from 'react';
import { ShieldAlert, CheckCircle2, AlertTriangle, XCircle, Download, Trash2 } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ds';
import type { ResumenAuditoriaLote } from '../types';

interface ResumenAuditoriaCardProps {
  resumen: ResumenAuditoriaLote;
  onDescargarDictamen: () => void;
  onLimpiar: () => void;
}

export const ResumenAuditoriaCard: React.FC<ResumenAuditoriaCardProps> = ({
  resumen,
  onDescargarDictamen,
  onLimpiar,
}) => {
  return (
    <Card className="w-full">
      <div className="flex flex-col gap-6">
        {/* Cabecera del Dictamen */}
        <div className="flex flex-col justify-between gap-4 border-b border-ds-hairline pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-ds-hairline bg-ds-primary-tint text-ds-primary">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-sans text-xl font-bold text-ink">
                  Resumen de revisión interna
                </h3>
                <Chip>{resumen.totalAnalizados} XML REVISADOS</Chip>
              </div>
              <p className="text-xs text-muted">
                Reglas internas de formato y consistencia; no es una certificación SAT
              </p>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Button onClick={onLimpiar} title="Limpiar comprobantes">
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </Button>
            <Button variant="primary" onClick={onDescargarDictamen}>
              <Download className="h-4 w-4 stroke-[2.2]" />
              DESCARGAR DICTAMEN (CSV)
            </Button>
          </div>
        </div>

        {/* Cifra Clave: Score Promedio de Cumplimiento */}
        <div className="flex flex-col justify-between gap-6 rounded-lg border border-ds-hairline bg-ds-canvas p-6 md:flex-row md:items-end">
          <div>
            <span className="text-sm font-semibold text-muted">Score interno promedio</span>
            <p className="mt-1 text-3xl font-bold tabular-nums text-ink">
              {resumen.promedioScore} / 100
            </p>
          </div>

          {/* Semáforo de Comprobantes */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ds-success">
              <CheckCircle2 className="h-3.5 w-3.5 text-ds-success" />
              {resumen.aprobados} Aprobados
            </span>
            {resumen.conAdvertencias > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ds-warning">
                <AlertTriangle className="h-3.5 w-3.5 text-ds-warning" />
                {resumen.conAdvertencias} Observaciones
              </span>
            )}
            {resumen.rechazados > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-ds-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ds-error">
                <XCircle className="h-3.5 w-3.5 text-ds-error" />
                {resumen.rechazados} Rechazados / Error
              </span>
            )}
          </div>
        </div>

        {/* Métricas de Inconsistencias */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Archivos revisados</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
              {resumen.totalAnalizados}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">
              Dictámenes aprobados internamente
            </span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ds-success">
              {resumen.totalAnalizados > 0
                ? `${Math.round((resumen.aprobados / resumen.totalAnalizados) * 100)}%`
                : '0%'}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Errores de validación</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ds-error">
              {resumen.totalErrores}
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-surface p-4">
            <span className="text-xs font-semibold text-muted">Advertencias del motor</span>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ds-warning">
              {resumen.totalAdvertencias}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
