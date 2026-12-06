import React, { useState } from 'react';
import { X, Search, Copy, Check, FileText } from 'lucide-react';
import type { CFDIExtraido } from '../types';
import { Button, Card, Chip } from '@/components/ds';

interface DetalleComprobantesModalProps {
  abierto: boolean;
  onCerrar: () => void;
  cfdis: CFDIExtraido[];
  titulo: string;
}

export const DetalleComprobantesModal: React.FC<DetalleComprobantesModalProps> = ({
  abierto,
  onCerrar,
  cfdis,
  titulo,
}) => {
  const [busqueda, setBusqueda] = useState('');
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  if (!abierto) return null;

  const formatoMoneda = (val: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val);

  const copiarUUID = (uuid: string) => {
    navigator.clipboard.writeText(uuid);
    setCopiadoId(uuid);
    setTimeout(() => setCopiadoId(null), 2000);
  };

  const filtrados = cfdis.filter((c) => {
    const q = busqueda.toLowerCase();
    return (
      c.uuid.toLowerCase().includes(q) ||
      c.nombreEmisor.toLowerCase().includes(q) ||
      c.nombreReceptor.toLowerCase().includes(q) ||
      c.rfcEmisor.toLowerCase().includes(q) ||
      c.rfcReceptor.toLowerCase().includes(q) ||
      c.conceptos.some(
        (cp) => cp.descripcion.toLowerCase().includes(q) || cp.claveProdServ.includes(q)
      )
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-comprobantes-title"
        className="flex max-h-[85vh] w-full max-w-5xl flex-col p-0"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-ds-hairline p-5">
          <div>
            <h3
              id="detalle-comprobantes-title"
              className="flex items-center gap-2 text-base font-bold text-ink"
            >
              <FileText className="h-5 w-5 text-ds-primary" />
              {titulo} ({cfdis.length} comprobantes)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Inspección analítica del Anexo 20 y conciliación con metadata del SAT.
            </p>
          </div>

          <Button onClick={onCerrar} className="min-h-8 px-2 py-1.5">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Barra de búsqueda */}
        <div className="border-b border-ds-hairline bg-ds-canvas p-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Buscar por UUID, RFC, Razón Social, ClaveProdServ o descripción..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-10 pr-4 font-sans text-xs text-ink focus:border-ds-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Tabla de Resultados */}
        <div className="flex-1 overflow-y-auto p-4">
          {filtrados.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted">
              No se encontraron comprobantes que coincidan con la búsqueda.
            </div>
          ) : (
            <div className="space-y-3">
              {filtrados.map((c) => (
                <div
                  key={c.uuid}
                  className="space-y-2 rounded-lg border border-ds-hairline bg-ds-canvas p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-ds-primary">{c.uuid}</span>
                      <Button
                        onClick={() => copiarUUID(c.uuid)}
                        className="min-h-8 px-2 py-1.5"
                        title="Copiar UUID"
                      >
                        {copiadoId === c.uuid ? (
                          <Check className="h-3.5 w-3.5 text-ds-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>

                      <Chip className="text-xs">
                        {c.tipoComprobante} ({c.clasificacion})
                      </Chip>

                      {c.canceladoEnSAT ? (
                        <Chip className="text-ds-error">CANCELADO SAT</Chip>
                      ) : (
                        <Chip className="text-ds-success">VIGENTE</Chip>
                      )}
                    </div>

                    <div className="text-right font-mono text-sm font-bold tabular-nums text-ink">
                      {formatoMoneda(c.total)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 text-xs text-muted md:grid-cols-2">
                    <div>
                      <strong className="text-ink">Emisor:</strong> {c.nombreEmisor} ({c.rfcEmisor})
                    </div>
                    <div>
                      <strong className="text-ink">Receptor:</strong> {c.nombreReceptor} (
                      {c.rfcReceptor})
                    </div>
                    <div>
                      <strong className="text-ink">Emisión:</strong> {c.fechaEmision}
                    </div>
                    <div>
                      <strong className="text-ink">Método / Forma:</strong> {c.metodoPago || 'PUE'}{' '}
                      - Forma {c.formaPago || '03'}
                    </div>
                  </div>

                  {c.conceptos.length > 0 && c.conceptos[0] && (
                    <div className="rounded-lg border border-ds-hairline bg-surface p-2 text-xs text-ink">
                      <div className="mb-1 text-xs font-semibold text-muted">
                        Concepto Principal:
                      </div>
                      <div className="flex justify-between">
                        <span>
                          <strong className="font-mono text-ds-primary">
                            [{c.conceptos[0].claveProdServ}]
                          </strong>{' '}
                          {c.conceptos[0].descripcion}
                        </span>
                        <span className="font-mono font-medium tabular-nums">
                          {formatoMoneda(c.conceptos[0].importe)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pie de modal */}
        <div className="flex items-center justify-between border-t border-ds-hairline bg-ds-canvas p-4 text-xs text-muted">
          <span>
            Mostrando {filtrados.length} de {cfdis.length} registros
          </span>
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
      </Card>
    </div>
  );
};
