/**
 * ARK LEDGER — Validador de XMLs CFDI
 * Componente: Lista Interactiva de Dictámenes de Auditoría
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Trash2,
  FileCheck,
  Scale,
} from 'lucide-react';
import { ScoreGauge } from './ScoreGauge';
import type { DictamenCFDI, EstatusDictamen } from '../types';

interface ListaDictamenesProps {
  dictamenes: DictamenCFDI[];
  onEliminarDictamen: (id: string) => void;
  onCopiarTexto?: (texto: string) => void;
}

export const ListaDictamenes: React.FC<ListaDictamenesProps> = ({
  dictamenes,
  onEliminarDictamen,
  onCopiarTexto,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstatus, setFiltroEstatus] = useState<'TODOS' | EstatusDictamen>('TODOS');
  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const toggleExpand = (id: string) => {
    setExpandidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopiarUUID = (uuid: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(uuid);
    setCopiadoId(id);
    if (onCopiarTexto) onCopiarTexto('UUID copiado al portapapeles');
    setTimeout(() => setCopiadoId(null), 2000);
  };

  const dictamenesFiltrados = useMemo(() => {
    return dictamenes.filter((d) => {
      if (filtroEstatus !== 'TODOS' && d.estatusGeneral !== filtroEstatus) {
        return false;
      }
      if (!busqueda.trim()) return true;
      const term = busqueda.toLowerCase().trim();
      return (
        d.uuid.toLowerCase().includes(term) ||
        d.rfcEmisor.toLowerCase().includes(term) ||
        d.nombreEmisor.toLowerCase().includes(term) ||
        d.rfcReceptor.toLowerCase().includes(term) ||
        d.nombreReceptor.toLowerCase().includes(term) ||
        d.fileName.toLowerCase().includes(term)
      );
    });
  }, [dictamenes, filtroEstatus, busqueda]);

  const getEstatusBadge = (estatus: EstatusDictamen) => {
    switch (estatus) {
      case 'aprobado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-ds-hairline bg-surface px-2.5 py-1 text-xs font-bold text-ds-success">
            <CheckCircle2 className="h-3 w-3 text-ds-success" />
            Sin errores detectados
          </span>
        );
      case 'advertencia':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-ds-hairline bg-surface px-2.5 py-1 text-xs font-bold text-ds-warning">
            <AlertTriangle className="h-3 w-3 text-ds-warning" />
            Con advertencias
          </span>
        );
      case 'rechazado':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-ds-hairline bg-surface px-2.5 py-1 text-xs font-bold text-ds-error">
            <XCircle className="h-3 w-3 text-ds-error" />
            Rechazado / Error
          </span>
        );
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Barra de Filtros */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por RFC, Razón Social, UUID o archivo..."
            className="w-full rounded-lg border border-ds-border-input bg-surface py-2.5 pl-10 pr-4 text-xs text-ink transition-colors placeholder:text-muted focus:border-ds-primary focus:outline-none focus:ring-1 focus:ring-ds-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {(
            [
              { id: 'TODOS', label: 'Todos' },
              { id: 'aprobado', label: 'Aprobados' },
              { id: 'advertencia', label: 'Observaciones' },
              { id: 'rechazado', label: 'Con Errores' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFiltroEstatus(f.id)}
              className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
                filtroEstatus === f.id
                  ? 'border border-ds-primary bg-ds-primary-tint font-bold text-ds-primary'
                  : 'border border-ds-hairline bg-surface text-muted hover:bg-ds-canvas hover:text-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-xs text-muted">
        <span>
          Mostrando <strong className="text-ink">{dictamenesFiltrados.length}</strong> de{' '}
          <strong className="text-ink">{dictamenes.length}</strong> comprobantes auditados
        </span>
      </div>

      {/* Lista de Comprobantes con Auditoría */}
      <div className="space-y-3">
        {dictamenesFiltrados.length === 0 ? (
          <div className="rounded-lg border border-ds-hairline bg-surface p-12 text-center text-muted">
            <FileCheck className="mx-auto mb-2 h-8 w-8 text-muted/40" />
            <p className="font-medium">
              No se encontraron comprobantes con el criterio seleccionado
            </p>
          </div>
        ) : (
          dictamenesFiltrados.map((d) => {
            const isExpanded = !!expandidos[d.id];

            return (
              <div
                key={d.id}
                className="overflow-hidden rounded-lg border border-ds-hairline bg-surface transition-colors hover:border-ds-primary"
              >
                {/* Cabecera del Item */}
                <div
                  onClick={() => toggleExpand(d.id)}
                  className="flex cursor-pointer select-none flex-col justify-between gap-4 p-4 md:flex-row md:items-center md:p-5"
                >
                  <div className="flex items-center gap-4">
                    <ScoreGauge score={d.score} size="md" showLabel={false} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink">{d.fileName}</span>
                        {getEstatusBadge(d.estatusGeneral)}
                        <span className="rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 font-mono text-xs font-bold text-ink">
                          CFDI {d.version}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="flex items-center gap-1 font-mono">
                          UUID:{' '}
                          <span className="font-semibold text-ink">
                            {d.uuid.length > 18 ? `${d.uuid.slice(0, 14)}...` : d.uuid}
                          </span>
                          <button
                            onClick={(e) => handleCopiarUUID(d.uuid, d.id, e)}
                            className="rounded p-0.5 text-muted transition-colors hover:text-ds-primary"
                            title="Copiar UUID"
                          >
                            {copiadoId === d.id ? (
                              <Check className="h-3 w-3 text-ds-success" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </span>
                        <span>•</span>
                        <span>
                          Emisor: <strong className="font-mono text-ink">{d.rfcEmisor}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Receptor: <strong className="font-mono text-ink">{d.rfcReceptor}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Acciones y Chevron */}
                  <div className="flex items-center justify-between gap-3 border-t border-ds-hairline pt-3 md:justify-end md:border-t-0 md:pt-0">
                    <div className="text-right">
                      <span className="block text-xs text-muted">Total Facturado</span>
                      <span className="font-mono text-sm font-bold tabular-nums text-ink">
                        ${d.total.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEliminarDictamen(d.id);
                      }}
                      className="rounded-lg p-1.5 text-muted transition-colors hover:text-ds-error"
                      title="Eliminar de la lista"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>

                    <div className="p-1 text-muted">
                      {isExpanded ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Detalle Desplegable de Reglas */}
                {isExpanded && (
                  <div className="animate-fadeIn space-y-4 border-t border-ds-hairline bg-surface p-5">
                    <h4 className="flex items-center gap-1.5 text-xs font-bold text-muted">
                      <Scale className="h-3.5 w-3.5 text-ds-primary" />
                      Reglas internas de formato y consistencia
                    </h4>

                    <div className="space-y-2">
                      {d.reglas.map((regla, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-3 rounded-xl border border-ds-hairline bg-ds-canvas p-3 text-xs text-ink"
                        >
                          <div className="mt-0.5 shrink-0">
                            {regla.severidad === 'exito' ? (
                              <CheckCircle2 className="h-4 w-4 text-ds-success" />
                            ) : regla.severidad === 'advertencia' ? (
                              <AlertTriangle className="h-4 w-4 text-ds-warning" />
                            ) : (
                              <XCircle className="h-4 w-4 text-ds-error" />
                            )}
                          </div>
                          <div className="flex-1 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-bold opacity-75">
                                [{regla.codigo}]
                              </span>
                              <span className="font-semibold text-ink">{regla.titulo}</span>
                            </div>
                            <p className="text-xs leading-relaxed opacity-90">
                              {regla.descripcion}
                            </p>
                            {regla.fundamentoLegal && (
                              <span className="mt-1 inline-block text-xs font-medium italic text-ds-primary">
                                Fundamento legal: {regla.fundamentoLegal}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
