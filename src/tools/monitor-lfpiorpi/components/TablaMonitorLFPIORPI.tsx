/**
 * ARK LEDGER — Tabla Semáforo del Monitor LFPIORPI
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  ArrowUpDown,
} from 'lucide-react';
import type { ResultadoCliente, NivelRiesgo } from '../types';
import { Button, Card, Chip, SegmentedControl } from '@/components/ds';

interface Props {
  clientes: ResultadoCliente[];
}

export const TablaMonitorLFPIORPI: React.FC<Props> = ({ clientes }) => {
  const [busqueda, setBusqueda] = useState('');
  const [filtroRiesgo, setFiltroRiesgo] = useState<NivelRiesgo | 'TODOS'>('TODOS');
  const [ordenAsc, setOrdenAsc] = useState(false);
  const opcionesRiesgo = (['TODOS', 'ROJO', 'AMARILLO', 'VERDE'] as const).map((nivel) => ({
    value: nivel,
    label: nivel === 'TODOS' ? 'Todos' : nivel,
  }));

  const clientesFiltrados = useMemo(() => {
    let res = [...clientes];

    if (busqueda.trim()) {
      const q = busqueda.toLowerCase().trim();
      res = res.filter((c) => c.idCliente.toLowerCase().includes(q));
    }

    if (filtroRiesgo !== 'TODOS') {
      res = res.filter((c) => c.nivelRiesgo === filtroRiesgo);
    }

    res.sort((a, b) => {
      if (ordenAsc) {
        return a.totalAcumulado6Meses - b.totalAcumulado6Meses;
      }
      return b.totalAcumulado6Meses - a.totalAcumulado6Meses;
    });

    return res;
  }, [clientes, busqueda, filtroRiesgo, ordenAsc]);

  const badgeRiesgo = (nivel: NivelRiesgo) => {
    switch (nivel) {
      case 'ROJO':
        return (
          <Chip className="text-ds-error">
            <ShieldAlert size={13} className="mr-1" />
            AVISO UIF
          </Chip>
        );
      case 'AMARILLO':
        return (
          <Chip className="text-ds-warning">
            <AlertTriangle size={13} className="mr-1" />
            IDENTIFICACIÓN
          </Chip>
        );
      case 'VERDE':
      default:
        return (
          <Chip className="text-ds-success">
            <CheckCircle2 size={13} className="mr-1" />
            POR DEBAJO
          </Chip>
        );
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        {/* Búsqueda por RFC / ID */}
        <div className="relative flex-1 sm:max-w-xs">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por RFC o ID..."
            className="h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-9 pr-3 text-sm text-ink transition focus:border-ds-primary focus:outline-none"
          />
        </div>

        {/* Filtros de Riesgo */}
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label={String(opcionesRiesgo[0]?.label)}
            value={filtroRiesgo}
            onChange={setFiltroRiesgo}
            options={opcionesRiesgo}
            className="grid grid-cols-2 gap-2 lg:flex"
          />

          <Button onClick={() => setOrdenAsc(!ordenAsc)} title="Ordenar por monto acumulado">
            <ArrowUpDown size={13} />
            <span>{ordenAsc ? 'Monto ↑' : 'Monto ↓'}</span>
          </Button>
        </div>
      </div>

      {/* Tabla de Resultados */}
      <div className="overflow-x-auto rounded-lg border border-ds-hairline">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-ds-hairline bg-ds-canvas font-semibold text-muted">
              <th scope="col" className="px-4 py-3">
                Cliente / RFC
              </th>
              <th scope="col" className="px-4 py-3">
                Ventana 6 Meses
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Monto Acumulado (6M)
              </th>
              <th scope="col" className="px-4 py-3">
                Semáforo LFPIORPI
              </th>
              <th scope="col" className="px-4 py-3">
                Avance vs Umbrales
              </th>
              <th scope="col" className="px-4 py-3">
                Acción Legal Inmediata
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ds-hairline">
            {clientesFiltrados.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-muted">
                  No se encontraron clientes que coincidan con los filtros aplicados.
                </td>
              </tr>
            ) : (
              clientesFiltrados.map((cliente) => (
                <tr key={cliente.idCliente} className="transition-colors hover:bg-ds-canvas">
                  {/* Cliente / RFC */}
                  <td className="px-4 py-3.5">
                    <div className="font-mono font-bold text-ink">{cliente.idCliente}</div>
                    <div className="text-xs text-muted">
                      {cliente.operacionesCount} operación(es) registrada(s)
                    </div>
                  </td>

                  {/* Fechas de la ventana */}
                  <td className="px-4 py-3.5 font-mono text-xs text-muted">
                    <div>{cliente.primeraOperacion || 'N/A'}</div>
                    <div className="text-xs">hasta {cliente.ultimaOperacion || 'N/A'}</div>
                  </td>

                  {/* Monto Acumulado */}
                  <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold tabular-nums text-ink">
                    $
                    {cliente.totalAcumulado6Meses.toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    <span className="text-xs font-normal text-muted">MXN</span>
                  </td>

                  {/* Semáforo */}
                  <td className="px-4 py-3.5">{badgeRiesgo(cliente.nivelRiesgo)}</td>

                  {/* Barra de Avance */}
                  <td className="min-w-[180px] px-4 py-3.5">
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted">Aviso (3,210 UMA):</span>
                        <span className="font-mono font-bold text-ink">
                          {cliente.porcentajeAviso}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                        <div
                          className={`h-full transition-all ${
                            cliente.porcentajeAviso >= 100
                              ? 'bg-rose-600'
                              : cliente.porcentajeIdentificacion >= 100
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, cliente.porcentajeAviso)}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  {/* Acción Requerida */}
                  <td className="px-4 py-3.5">
                    {cliente.nivelRiesgo === 'ROJO' ? (
                      <div className="flex items-center gap-1.5 font-semibold text-ds-error">
                        <FileText size={14} className="shrink-0" />
                        <span>Presentar Aviso SPPLD</span>
                      </div>
                    ) : cliente.nivelRiesgo === 'AMARILLO' ? (
                      <div className="flex items-center gap-1.5 font-semibold text-ds-warning">
                        <FileText size={14} className="shrink-0" />
                        <span>Integrar Expediente de Cliente</span>
                      </div>
                    ) : (
                      <span className="text-muted">Operación ordinaria (sin aviso)</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
