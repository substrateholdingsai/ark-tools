/**
 * ARK LEDGER — Generador de Links de Pago (Clip)
 * Componente: Historial de Enlaces de Cobro Generados
 */

import React, { useState } from 'react';
import { History, Copy, Check, ExternalLink, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ds';
import { formatearMXN } from '../lib/clipClient';
import type { LinkCobroGuardado } from '../types';

interface HistorialCobrosTableProps {
  links: LinkCobroGuardado[];
  onEliminar: (id: string) => void;
  onCopiarTexto?: (msg: string) => void;
}

export const HistorialCobrosTable: React.FC<HistorialCobrosTableProps> = ({
  links,
  onEliminar,
  onCopiarTexto,
}) => {
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const handleCopiar = (url: string, id: string) => {
    navigator.clipboard?.writeText(url);
    setCopiadoId(id);
    if (onCopiarTexto) onCopiarTexto('Enlace copiado al portapapeles');
    setTimeout(() => setCopiadoId(null), 2000);
  };

  if (links.length === 0) return null;

  return (
    <Card className="w-full space-y-4">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-ds-primary" />
        <h3 className="font-sans text-xl font-semibold text-ink">Enlaces de Cobro Recientes</h3>
        <span className="text-xs text-muted">({links.length})</span>
      </div>

      <div className="overflow-x-auto rounded-md border border-ds-hairline">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-ds-hairline bg-ds-canvas text-xs font-semibold text-muted">
              <th className="px-4 py-3">Fecha</th>
              <th className="px-4 py-3">Concepto</th>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3 text-right">Monto</th>
              <th className="px-4 py-3">Enlace</th>
              <th className="px-3 py-3 text-center"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ds-hairline">
            {links.map((item) => (
              <tr key={item.id} className="transition-colors hover:bg-ds-canvas">
                <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                  {new Date(item.fecha).toLocaleDateString('es-MX', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td className="max-w-[200px] truncate px-4 py-3 font-medium text-ink">
                  {item.concepto}
                </td>
                <td className="px-4 py-3 text-muted">{item.cliente || '—'}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-sans font-semibold text-ink">
                  {formatearMXN(item.monto)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Button onClick={() => handleCopiar(item.url, item.id)} title="Copiar link">
                      {copiadoId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-ds-success" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copiar Link
                        </>
                      )}
                    </Button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 text-muted transition-colors hover:text-ink"
                      title="Abrir en Clip"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </td>
                <td className="px-3 py-3 text-center">
                  <button
                    onClick={() => onEliminar(item.id)}
                    className="rounded p-1 text-muted transition-colors hover:text-ds-error"
                    title="Eliminar del historial"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
