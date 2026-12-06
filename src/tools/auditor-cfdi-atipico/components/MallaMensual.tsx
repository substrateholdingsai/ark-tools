import React, { useState } from 'react';
import { Calendar, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import type { CeldaMallaMes, CFDIExtraido } from '../types';
import { Card, Chip, SegmentedControl } from '@/components/ds';

interface MallaMensualProps {
  malla: CeldaMallaMes[];
  promedioMensual: number;
  desviacionEstandar: number;
  cfdis: CFDIExtraido[];
  onSeleccionarMes: (mes: number, tipo: 'EMITIDO' | 'RECIBIDO' | 'TODOS') => void;
}

export const MallaMensual: React.FC<MallaMensualProps> = ({
  malla,
  promedioMensual,
  desviacionEstandar,
  onSeleccionarMes,
}) => {
  const [filtroTipo, setFiltroTipo] = useState<'TODOS' | 'EMITIDO' | 'RECIBIDO'>('TODOS');
  const opcionesTipo = [
    { value: 'TODOS' as const, label: 'Vista Completa' },
    { value: 'EMITIDO' as const, label: 'Solo Emitidos' },
    { value: 'RECIBIDO' as const, label: 'Solo Recibidos' },
  ];

  const formatoMoneda = (val: number) =>
    new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="space-y-6">
      {/* Encabezado y Métricas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Promedio Mensual Emitido</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ink">
            {formatoMoneda(promedioMensual)}
          </div>
          <p className="mt-1 text-xs text-muted">Línea base para cálculo de Z-Score</p>
        </Card>

        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Desviación Estándar (σ)</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-warning">
            {formatoMoneda(desviacionEstandar)}
          </div>
          <p className="mt-1 text-xs text-muted">Umbral atípico: |Z| &gt; 2.0 (2σ)</p>
        </Card>

        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Meses con Desviación Atípica</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-error">
            {malla.filter((m) => m.esAtipico).length}{' '}
            <span className="text-xs font-normal text-muted">/ 12 meses</span>
          </div>
          <p className="mt-1 text-xs text-muted">Volatilidad atípica de ingresos o cancelaciones</p>
        </Card>
      </div>

      {/* Selector de visualización */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Calendar className="h-5 w-5 shrink-0 text-ds-primary" />
          <h3 className="text-lg font-bold text-ink">
            Malla Mensual Consolidada (Enero – Diciembre)
          </h3>
        </div>

        <SegmentedControl
          label={opcionesTipo[0]!.label}
          value={filtroTipo}
          onChange={setFiltroTipo}
          options={opcionesTipo}
          className="flex flex-wrap gap-2"
        />
      </div>

      {/* Grid de Meses (Heatmap) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {malla.map((celda) => {
          const tasaCancelacion =
            celda.emitidos.count + celda.emitidos.canceladosCount > 0
              ? (celda.emitidos.canceladosCount /
                  (celda.emitidos.count + celda.emitidos.canceladosCount)) *
                100
              : 0;

          const esAlerta = celda.esAtipico || tasaCancelacion > 15;

          return (
            <Card
              key={celda.mes}
              onClick={() => onSeleccionarMes(celda.mes, filtroTipo)}
              className={`cursor-pointer p-4 transition-colors ${
                esAlerta
                  ? 'border-ds-error hover:border-ds-error'
                  : 'border-ds-hairline hover:border-ds-primary'
              }`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-base font-bold text-ink">{celda.nombreMes}</span>
                {celda.esAtipico ? (
                  <Chip className="text-ds-error">
                    <AlertTriangle className="mr-1 h-3 w-3" /> Z={celda.zScoreImporte.toFixed(1)}
                  </Chip>
                ) : (
                  <Chip className="text-ds-success">
                    <CheckCircle className="mr-1 h-3 w-3" /> Normal
                  </Chip>
                )}
              </div>

              <div className="space-y-2 text-xs">
                {(filtroTipo === 'TODOS' || filtroTipo === 'EMITIDO') && (
                  <div>
                    <div className="flex justify-between text-muted">
                      <span>Emitidos ({celda.emitidos.count}):</span>
                      <span className="font-mono font-semibold tabular-nums text-ds-primary">
                        {formatoMoneda(celda.emitidos.importe)}
                      </span>
                    </div>
                    {celda.emitidos.canceladosCount > 0 && (
                      <div className="flex justify-between text-xs text-ds-error">
                        <span>Cancelados SAT:</span>
                        <span className="font-mono">
                          {celda.emitidos.canceladosCount} (
                          {formatoMoneda(celda.emitidos.canceladosImporte)})
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {(filtroTipo === 'TODOS' || filtroTipo === 'RECIBIDO') && (
                  <div>
                    <div className="flex justify-between text-muted">
                      <span>Recibidos ({celda.recibidos.count}):</span>
                      <span className="font-mono font-semibold tabular-nums text-ds-success">
                        {formatoMoneda(celda.recibidos.importe)}
                      </span>
                    </div>
                  </div>
                )}

                {filtroTipo === 'TODOS' && (
                  <div className="flex justify-between border-t border-ds-hairline pt-2 font-medium">
                    <span className="text-ink">Flujo Neto:</span>
                    <span
                      className={`font-mono tabular-nums ${
                        celda.totalNeto >= 0 ? 'text-ds-success' : 'text-ds-error'
                      }`}
                    >
                      {formatoMoneda(celda.totalNeto)}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-ds-hairline pt-2 text-xs text-ds-primary">
                <span>Ver comprobantes</span>
                <span>→</span>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="flex items-center gap-2 rounded-lg border border-ds-hairline bg-ds-primary-tint p-3 text-xs text-muted">
        <Info className="h-4 w-4 shrink-0 text-ds-primary" />
        <span>
          Haz clic en cualquier tarjeta mensual para inspeccionar individualmente los CFDIs de ese
          periodo, filtrar por clave de producto o revisar facturas canceladas en la metadata del
          SAT.
        </span>
      </div>
    </div>
  );
};
