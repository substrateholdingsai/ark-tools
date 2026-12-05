/**
 * ARK LEDGER — Panel de Filtros y Configuración de Actividades Vulnerables LFPIORPI
 */

import React from 'react';
import { Scale, Info, ShieldAlert } from 'lucide-react';
import { Card, Chip, Select } from '@/components/ds';
import type { FraccionLFPIORPI, ActividadVulnerable } from '../types';
import { CATALOGO_ACTIVIDADES_VULNERABLES } from '../lib/evaluadorActividadesVulnerables';

interface Props {
  fraccionSeleccionada: FraccionLFPIORPI;
  onCambiarFraccion: (fraccion: FraccionLFPIORPI) => void;
  umaDiaria: number;
}

export const PanelFiltrosVulnerables: React.FC<Props> = ({
  fraccionSeleccionada,
  onCambiarFraccion,
  umaDiaria,
}) => {
  const actividadActual: ActividadVulnerable =
    CATALOGO_ACTIVIDADES_VULNERABLES.find((a) => a.fraccion === fraccionSeleccionada) ??
    CATALOGO_ACTIVIDADES_VULNERABLES[0]!;

  const umbralIdMXN = actividadActual.umbralIdentificacionUMA * umaDiaria;
  const umbralAvMXN = actividadActual.umbralAvisoUMA * umaDiaria;

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        {/* Selector de Giro / Fracción */}
        <div className="flex-1 space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Scale size={16} className="text-ds-primary" />
            <span>Tipo de Actividad Vulnerable (Art. 17 LFPIORPI)</span>
          </label>
          <Select
            value={fraccionSeleccionada}
            onChange={(e) => onCambiarFraccion(e.target.value as FraccionLFPIORPI)}
          >
            {CATALOGO_ACTIVIDADES_VULNERABLES.map((act) => (
              <option key={act.fraccion} value={act.fraccion}>
                {act.nombre} — {act.descripcionCorta}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-2 text-xs text-muted">
            <Info size={14} className="shrink-0 text-ds-primary" />
            <span>
              Fundamento: <strong className="text-ink">{actividadActual.fundamentoLegal}</strong>.
              Regla de acumulación obligatoria: <strong>6 meses continuos</strong>.
            </span>
          </div>
        </div>

        {/* Cajas de Umbrales Legales */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[460px]">
          {/* Umbral Identificación */}
          <div className="rounded-lg border border-ds-warning bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">1. Identificación</span>
              <Chip className="text-ds-warning">
                {actividadActual.umbralIdentificacionUMA.toLocaleString('es-MX')} UMA
              </Chip>
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-ink">
              $
              {umbralIdMXN.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-xs font-semibold text-muted">MXN</span>
            </div>
            <p className="mt-1 text-xs leading-tight text-muted">
              Obligación: Integrar expediente único de identificación del cliente.
            </p>
          </div>

          {/* Umbral Aviso UIF */}
          <div className="rounded-lg border border-ds-error bg-surface p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-semibold text-ink">
                <ShieldAlert size={12} className="text-ds-error" />
                <span>2. Aviso SAT / UIF</span>
              </div>
              <Chip className="text-ds-error">
                {actividadActual.umbralAvisoUMA.toLocaleString('es-MX')} UMA
              </Chip>
            </div>
            <div className="mt-2 font-mono text-xl font-bold tabular-nums text-ink">
              $
              {umbralAvMXN.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              <span className="text-xs font-semibold text-muted">MXN</span>
            </div>
            <p className="mt-1 text-xs leading-tight text-muted">
              Obligación: Presentar reporte en el Portal Antilavado (SPPLD).
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
