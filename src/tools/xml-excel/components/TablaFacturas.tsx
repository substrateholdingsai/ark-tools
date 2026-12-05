/**
 * ARK LEDGER — Conversor XML a Excel
 * Componente: Tabla Interactiva de Facturas y Comprobantes CFDI
 */

import React, { useState, useMemo } from 'react';
import { Search, Copy, Check, Trash2, AlertCircle, FileText, Filter } from 'lucide-react';
import { formatearMXN } from '../lib/parserCFDI';
import type { FacturaCFDI, FiltroTipo } from '../types';

interface TablaFacturasProps {
  facturas: FacturaCFDI[];
  onEliminarFactura: (id: string) => void;
  onCopiarTexto?: (texto: string) => void;
}

export const TablaFacturas: React.FC<TablaFacturasProps> = ({
  facturas,
  onEliminarFactura,
  onCopiarTexto,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('TODOS');
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  // Filtrado reactivo en cliente
  const facturasFiltradas = useMemo(() => {
    return facturas.filter((f) => {
      // Filtro por tipo
      if (filtroTipo !== 'TODOS') {
        if (filtroTipo === 'OTROS') {
          if (['I', 'E', 'N', 'P'].includes(f.tipoComprobante)) return false;
        } else if (f.tipoComprobante !== filtroTipo) {
          return false;
        }
      }

      // Filtro por búsqueda
      if (!busqueda.trim()) return true;
      const term = busqueda.toLowerCase().trim();
      return (
        f.uuid.toLowerCase().includes(term) ||
        f.rfcEmisor.toLowerCase().includes(term) ||
        f.nombreEmisor.toLowerCase().includes(term) ||
        f.rfcReceptor.toLowerCase().includes(term) ||
        f.nombreReceptor.toLowerCase().includes(term) ||
        f.folio.toLowerCase().includes(term) ||
        f.serie.toLowerCase().includes(term) ||
        f.fileName.toLowerCase().includes(term)
      );
    });
  }, [facturas, filtroTipo, busqueda]);

  const handleCopiarUUID = (uuid: string, id: string) => {
    navigator.clipboard?.writeText(uuid);
    setCopiadoId(id);
    if (onCopiarTexto) onCopiarTexto('UUID copiado al portapapeles');
    setTimeout(() => setCopiadoId(null), 2000);
  };

  const getTipoBadge = (tipo: string) => {
    switch (tipo) {
      case 'I':
        return (
          <span className="inline-flex items-center rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ink">
            Ingreso (I)
          </span>
        );
      case 'E':
        return (
          <span className="inline-flex items-center rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ink">
            Egreso (E)
          </span>
        );
      case 'N':
        return (
          <span className="inline-flex items-center rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ink">
            Nómina (N)
          </span>
        );
      case 'P':
        return (
          <span className="inline-flex items-center rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ink">
            Pago (P)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ink">
            {tipo}
          </span>
        );
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        {/* Buscador */}
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por RFC, Razón Social, UUID o Folio..."
            className="w-full rounded-lg border border-ds-border-input bg-surface py-2.5 pl-10 pr-4 text-xs text-ink transition-colors placeholder:text-muted focus:border-ds-primary focus:outline-none focus:ring-1 focus:ring-ds-primary"
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-ink"
            >
              ×
            </button>
          )}
        </div>

        {/* Píldoras de Filtro por Tipo */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs md:pb-0">
          <Filter className="mr-1 h-3.5 w-3.5 shrink-0 text-muted" />
          {(
            [
              { id: 'TODOS', label: 'Todos' },
              { id: 'I', label: 'Ingresos' },
              { id: 'E', label: 'Egresos' },
              { id: 'N', label: 'Nómina' },
              { id: 'P', label: 'Pagos' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setFiltroTipo(t.id)}
              className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
                filtroTipo === t.id
                  ? 'border border-ds-primary bg-ds-primary-tint font-bold text-ds-primary'
                  : 'border border-ds-hairline bg-surface text-muted hover:bg-ds-canvas hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contador de resultados */}
      <div className="flex items-center justify-between px-1 text-xs text-muted">
        <span>
          Mostrando <strong className="text-ink">{facturasFiltradas.length}</strong> de{' '}
          <strong className="text-ink">{facturas.length}</strong> comprobantes cargados
        </span>
      </div>

      {/* Tabla Responsiva */}
      <div className="overflow-x-auto rounded-lg border border-ds-hairline bg-surface">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-ds-hairline bg-ds-canvas text-xs font-bold text-muted">
              <th scope="col" className="px-4 py-3">
                Estado
              </th>
              <th scope="col" className="px-4 py-3">
                UUID / Folio
              </th>
              <th scope="col" className="px-4 py-3">
                Fecha
              </th>
              <th scope="col" className="px-4 py-3">
                Tipo
              </th>
              <th scope="col" className="px-4 py-3">
                Emisor
              </th>
              <th scope="col" className="px-4 py-3">
                Receptor
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Subtotal
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                IVA 16%
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Retenciones
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Total
              </th>
              <th scope="col" className="px-3 py-3 text-center"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ds-hairline">
            {facturasFiltradas.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-muted">
                  <FileText className="mx-auto mb-2 h-8 w-8 text-muted/40" />
                  <p className="font-medium">No se encontraron comprobantes con el filtro actual</p>
                  <p className="mt-1 text-xs text-muted">
                    Prueba cambiando el término de búsqueda o seleccionando &quot;Todos&quot;.
                  </p>
                </td>
              </tr>
            ) : (
              facturasFiltradas.map((f) => (
                <tr key={f.id} className="group transition-colors hover:bg-ds-canvas">
                  {/* Estado */}
                  <td className="whitespace-nowrap px-4 py-3">
                    {f.estado === 'valido' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
                        <span className="h-1.5 w-1.5 rounded-full bg-ds-primary" />
                        Válido
                      </span>
                    ) : f.estado === 'advertencia' ? (
                      <span
                        title={f.mensajeError}
                        className="inline-flex cursor-help items-center gap-1 text-xs font-semibold text-ink"
                      >
                        <AlertCircle className="h-3 w-3" />
                        Alerta
                      </span>
                    ) : (
                      <span
                        title={f.mensajeError}
                        className="inline-flex cursor-help items-center gap-1 text-xs font-semibold text-ink"
                      >
                        <AlertCircle className="h-3 w-3" />
                        Error
                      </span>
                    )}
                  </td>

                  {/* UUID y Folio */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="cursor-pointer select-all font-mono text-xs text-ds-primary hover:underline"
                        title={f.uuid}
                        onClick={() => handleCopiarUUID(f.uuid, f.id)}
                      >
                        {f.uuid.length > 14
                          ? `${f.uuid.slice(0, 8)}...${f.uuid.slice(-4)}`
                          : f.uuid}
                      </span>
                      <button
                        onClick={() => handleCopiarUUID(f.uuid, f.id)}
                        className="rounded p-0.5 text-muted transition-colors hover:text-ds-primary"
                        title="Copiar UUID completo"
                      >
                        {copiadoId === f.id ? (
                          <Check className="h-3 w-3 text-ds-primary" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                    {(f.serie || f.folio) && (
                      <span className="mt-0.5 block text-xs text-muted">
                        {f.serie ? `${f.serie}-` : ''}
                        {f.folio}
                      </span>
                    )}
                  </td>

                  {/* Fecha */}
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                    {f.fecha ? f.fecha.slice(0, 10) : '—'}
                  </td>

                  {/* Tipo */}
                  <td className="whitespace-nowrap px-4 py-3">{getTipoBadge(f.tipoComprobante)}</td>

                  {/* Emisor */}
                  <td className="max-w-[160px] px-4 py-3">
                    <span className="block font-mono text-xs font-semibold text-ink">
                      {f.rfcEmisor || '—'}
                    </span>
                    <span className="block truncate text-xs text-muted" title={f.nombreEmisor}>
                      {f.nombreEmisor || '—'}
                    </span>
                  </td>

                  {/* Receptor */}
                  <td className="max-w-[160px] px-4 py-3">
                    <span className="block font-mono text-xs font-semibold text-ink">
                      {f.rfcReceptor || '—'}
                    </span>
                    <span className="block truncate text-xs text-muted" title={f.nombreReceptor}>
                      {f.nombreReceptor || '—'}
                    </span>
                  </td>

                  {/* Subtotal */}
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-muted">
                    {formatearMXN(f.subtotal)}
                  </td>

                  {/* IVA 16% */}
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-muted">
                    {f.iva16 > 0 ? formatearMXN(f.iva16) : '—'}
                  </td>

                  {/* Retenciones */}
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono tabular-nums text-ink">
                    {f.totalImpuestosRetenidos > 0
                      ? `-${formatearMXN(f.totalImpuestosRetenidos)}`
                      : '—'}
                  </td>

                  {/* Total */}
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold tabular-nums text-ink">
                    {formatearMXN(f.total)}
                  </td>

                  {/* Acción Eliminar */}
                  <td className="px-3 py-3 text-center">
                    <button
                      onClick={() => onEliminarFactura(f.id)}
                      className="rounded p-1 text-muted transition-colors hover:text-ds-primary"
                      title="Eliminar de la lista"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
