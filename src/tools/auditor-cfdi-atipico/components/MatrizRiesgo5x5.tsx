import React, { useState } from 'react';
import { ShieldAlert, AlertOctagon, CheckCircle2, Filter } from 'lucide-react';
import type { HallazgoRiesgo, NivelRiesgo } from '../types';
import { Card, SegmentedControl, Select } from '@/components/ds';

interface MatrizRiesgo5x5Props {
  hallazgos: HallazgoRiesgo[];
  onActualizarEstatus: (id: string, nuevoEstatus: HallazgoRiesgo['estatusSeguimiento']) => void;
}

export const MatrizRiesgo5x5: React.FC<MatrizRiesgo5x5Props> = ({
  hallazgos,
  onActualizarEstatus,
}) => {
  const [filtroNivel, setFiltroNivel] = useState<NivelRiesgo | 'TODOS'>('TODOS');
  const [filtroEstatus, setFiltroEstatus] = useState<string>('TODOS');

  const formatoMoneda = (val: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val);

  // Mapear matriz 5x5 (Probabilidad y de 5 a 1; Impacto x de 1 a 5)
  const contarPorCoordenada = (prob: number, imp: number) =>
    hallazgos.filter((h) => h.probabilidad === prob && h.impacto === imp).length;

  const colorNivel = (nivel: NivelRiesgo) => {
    switch (nivel) {
      case 'Crítico':
        return 'border-ds-error bg-surface text-ds-error';
      case 'Alto':
        return 'border-ds-warning bg-surface text-ds-warning';
      case 'Moderado':
        return 'border-ds-warning bg-ds-canvas text-ds-warning';
      default:
        return 'border-ds-success bg-surface text-ds-success';
    }
  };

  const hallazgosFiltrados = hallazgos.filter((h) => {
    if (filtroNivel !== 'TODOS' && h.nivelRiesgo !== filtroNivel) return false;
    if (filtroEstatus !== 'TODOS' && h.estatusSeguimiento !== filtroEstatus) return false;
    return true;
  });

  const totalInvolucrado = hallazgos.reduce((acc, h) => acc + h.importeInvolucrado, 0);
  const opcionesNivel = (['TODOS', 'Crítico', 'Alto', 'Moderado', 'Bajo'] as const).map(
    (nivel) => ({ value: nivel, label: nivel })
  );

  return (
    <div className="space-y-6">
      {/* Resumen Superior */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Total Hallazgos Activos</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ink">
            {hallazgos.length}
          </div>
          <p className="mt-1 text-xs text-muted">Identificados por el motor forense</p>
        </Card>

        <Card className="border-ds-error p-4">
          <div className="mb-1 text-xs font-semibold text-ds-error">Riesgo Crítico & Alto</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-error">
            {
              hallazgos.filter((h) => h.nivelRiesgo === 'Crítico' || h.nivelRiesgo === 'Alto')
                .length
            }
          </div>
          <p className="mt-1 text-xs text-muted">Prioridad inmediata de aclaración</p>
        </Card>

        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Importe en Riesgo Fiscal</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-warning">
            {formatoMoneda(totalInvolucrado)}
          </div>
          <p className="mt-1 text-xs text-muted">Monto acumulado con posible rechazo SAT</p>
        </Card>

        <Card className="p-4">
          <div className="mb-1 text-xs font-semibold text-muted">Casos Corregidos / Aclarados</div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-success">
            {
              hallazgos.filter(
                (h) => h.estatusSeguimiento === 'aclarado' || h.estatusSeguimiento === 'corregido'
              ).length
            }
          </div>
          <p className="mt-1 text-xs text-muted">Con expediente de soporte solventado</p>
        </Card>
      </div>

      {/* Matriz 5x5 Visual */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-ds-primary" />
          <h3 className="text-lg font-bold text-ink">Matriz de Calor de Riesgo Fiscal (5 × 5)</h3>
        </div>

        <div className="grid grid-cols-6 gap-2 text-center text-xs">
          {/* Eje Y Header */}
          <div className="flex items-center justify-center font-bold text-muted">Probabilidad</div>
          {[1, 2, 3, 4, 5].map((imp) => (
            <div key={imp} className="p-2 font-bold text-muted">
              Impacto {imp}
            </div>
          ))}

          {/* Filas 5 a 1 */}
          {[5, 4, 3, 2, 1].map((prob) => (
            <React.Fragment key={prob}>
              <div className="flex items-center justify-center rounded bg-ds-canvas p-2 font-bold text-muted">
                Nivel {prob}
              </div>
              {[1, 2, 3, 4, 5].map((imp) => {
                const count = contarPorCoordenada(prob, imp);
                const score = prob * imp;
                let bgCell = 'border-ds-hairline bg-ds-canvas text-muted';
                if (score >= 16) bgCell = 'border-ds-error bg-surface text-ds-error font-bold';
                else if (score >= 10)
                  bgCell = 'border-ds-warning bg-surface text-ds-warning font-semibold';
                else if (score >= 5) bgCell = 'border-ds-warning bg-ds-canvas text-ds-warning';
                else bgCell = 'border-ds-success bg-surface text-ds-success';

                return (
                  <div
                    key={`${prob}-${imp}`}
                    className={`flex h-14 flex-col items-center justify-center rounded-lg border transition-all ${bgCell}`}
                  >
                    <span className="font-mono text-base">{count > 0 ? count : '—'}</span>
                    <span className="text-xs opacity-75">
                      {score >= 16 ? 'CRÍTICO' : score >= 10 ? 'ALTO' : score >= 5 ? 'MOD' : 'BAJO'}
                    </span>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </Card>

      {/* Filtros de la Tabla de Hallazgos */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted" />
          <span className="text-xs font-semibold text-ink">Filtrar Hallazgos:</span>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Select value={filtroEstatus} onChange={(e) => setFiltroEstatus(e.target.value)}>
            <option value="TODOS">Todos los estatus</option>
            <option value="pendiente">Solo Pendientes</option>
            <option value="en_revision">En Revisión</option>
            <option value="aclarado">Aclarados</option>
            <option value="corregido">Corregidos</option>
          </Select>
          <SegmentedControl
            label={opcionesNivel[0]!.label}
            value={filtroNivel}
            onChange={setFiltroNivel}
            options={opcionesNivel}
            className="flex flex-wrap gap-2"
          />
        </div>
      </div>

      {/* Lista / Tabla de Hallazgos */}
      <div className="space-y-3">
        {hallazgosFiltrados.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-ds-success" />
            No se identificaron hallazgos para los filtros seleccionados.
          </Card>
        ) : (
          hallazgosFiltrados.map((h) => (
            <Card key={h.id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${colorNivel(h.nivelRiesgo)}`}
                  >
                    {h.nivelRiesgo.toUpperCase()}
                  </span>
                  <h4 className="text-base font-bold text-ink">{h.criterioNombre}</h4>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted">{h.periodo}</span>
                  <Select
                    value={h.estatusSeguimiento}
                    onChange={(e) =>
                      onActualizarEstatus(
                        h.id,
                        e.target.value as HallazgoRiesgo['estatusSeguimiento']
                      )
                    }
                  >
                    <option value="pendiente">Pendiente</option>
                    <option value="en_revision">En Revisión</option>
                    <option value="aclarado">Aclarado</option>
                    <option value="corregido">Corregido</option>
                  </Select>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-ink">{h.descripcion}</p>

              <div className="grid grid-cols-1 gap-3 border-t border-ds-hairline pt-2 text-xs md:grid-cols-2">
                <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-3">
                  <span className="mb-1 flex items-center gap-1 font-semibold text-ds-error">
                    <AlertOctagon className="h-3.5 w-3.5" /> Consecuencia Fiscal SAT:
                  </span>
                  <p className="text-xs leading-relaxed text-muted">
                    {h.posibleConsecuenciaFiscal}
                  </p>
                </div>

                <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-3">
                  <span className="mb-1 flex items-center gap-1 font-semibold text-ds-success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Recomendación Preventiva:
                  </span>
                  <p className="text-xs leading-relaxed text-muted">{h.recomendacion}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-xs text-muted">
                <span>
                  Importe Involucrado:{' '}
                  <strong className="font-mono tabular-nums text-ink">
                    {formatoMoneda(h.importeInvolucrado)}
                  </strong>
                </span>
                <span>
                  Comprobantes Asociados:{' '}
                  <strong className="font-mono text-ds-primary">
                    {h.comprobantesUUIDs.length}
                  </strong>
                </span>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
