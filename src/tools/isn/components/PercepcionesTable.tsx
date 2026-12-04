/**
 * ARK LEDGER — Calculadora ISN 2026
 * PercepcionesTable
 *
 * Tabla editable de conceptos de percepción.
 * Cada renglón tiene: concepto, monto gravado, monto exento.
 * El total de gravados alimenta la base gravable del ISN.
 */

import { Plus, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ds';
import { formatearMXN } from '../lib/calcularISN';
import type { ConceptoPercepcion } from '../types';

interface PercepcionesTableProps {
  /** Lista de conceptos */
  conceptos: ConceptoPercepcion[];
  /** Callback al cambiar un monto (id, campo, valor) */
  onChange: (id: number, campo: 'gravado' | 'exento', valor: number) => void;
  /** Callback al cambiar el nombre del concepto */
  onConceptoChange?: (id: number, concepto: string) => void;
  /** Callback al agregar un nuevo concepto */
  onAdd?: () => void;
  /** Callback al eliminar un concepto */
  onRemove?: (id: number) => void;
  step?: number;
}

export function PercepcionesTable({
  conceptos,
  onChange,
  onConceptoChange,
  onAdd,
  onRemove,
  step = 4,
}: PercepcionesTableProps) {
  // Cálculos derivados
  const totalGravado = conceptos.reduce((sum, c) => sum + (c.gravado || 0), 0);
  const totalExento = conceptos.reduce((sum, c) => sum + (c.exento || 0), 0);

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-sans text-base font-semibold text-ink">
          {step}. Percepciones del periodo
        </h2>
        {onAdd && (
          <Button onClick={onAdd} className="min-h-8 px-3 py-1 text-xs">
            <Plus size={14} strokeWidth={2.5} />
            Añadir
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-md border border-ds-hairline">
        <div className="grid min-w-[420px] grid-cols-[1fr_90px_90px_40px] bg-ds-canvas font-sans text-xs font-medium text-muted">
          <div className="px-3 py-2.5">Concepto</div>
          <div className="px-3 py-2.5 text-right">Gravado</div>
          <div className="px-3 py-2.5 text-right">Exento</div>
          <div className="px-1 py-2.5" />
        </div>

        {conceptos.length === 0 ? (
          <div className="px-3 py-8 text-center font-sans text-sm text-muted">
            Sin conceptos. Añade uno para comenzar.
          </div>
        ) : (
          conceptos.map((c, index) => (
            <div
              key={c.id}
              className={`grid min-w-[420px] grid-cols-[1fr_90px_90px_40px] items-center border-t border-ds-hairline ${
                index % 2 === 0 ? 'bg-surface' : 'bg-ds-canvas'
              }`}
            >
              <div className="min-w-0 px-3 py-2">
                {onConceptoChange ? (
                  <input
                    aria-label={`Concepto ${c.id}`}
                    type="text"
                    value={c.concepto}
                    onChange={(e) => onConceptoChange(c.id, e.target.value)}
                    className="w-full rounded-md border border-transparent bg-transparent px-1 py-1 font-sans text-sm text-ink outline-none hover:border-ds-hairline focus:border-ds-primary"
                  />
                ) : (
                  <span className="block truncate font-sans text-sm text-ink">{c.concepto}</span>
                )}
              </div>

              <input
                aria-label={`Monto gravado de ${c.concepto}`}
                type="text"
                inputMode="decimal"
                value={c.gravado === 0 ? '' : String(c.gravado)}
                onChange={(e) => {
                  const valor = parseFloat(e.target.value.replace(/[^0-9.-]/g, '')) || 0;
                  onChange(c.id, 'gravado', valor);
                }}
                placeholder="0"
                className="mr-2 rounded-md border border-transparent bg-transparent px-2 py-1 text-right font-sans text-sm tabular-nums text-ink outline-none hover:border-ds-hairline focus:border-ds-primary"
              />

              <input
                aria-label={`Monto exento de ${c.concepto}`}
                type="text"
                inputMode="decimal"
                value={c.exento === 0 ? '' : String(c.exento)}
                onChange={(e) => {
                  const valor = parseFloat(e.target.value.replace(/[^0-9.-]/g, '')) || 0;
                  onChange(c.id, 'exento', valor);
                }}
                placeholder="0"
                className="mr-2 rounded-md border border-transparent bg-transparent px-2 py-1 text-right font-sans text-sm tabular-nums text-muted outline-none hover:border-ds-hairline focus:border-ds-primary"
              />

              <div className="flex justify-center pr-1">
                {onRemove && conceptos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemove(c.id)}
                    className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-ds-canvas hover:text-ds-error"
                    aria-label={`Eliminar ${c.concepto}`}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}

        <div className="grid min-w-[420px] grid-cols-[1fr_90px_90px_40px] items-center border-t border-ds-hairline bg-ds-canvas font-sans text-sm font-medium">
          <div className="px-3 py-2.5 text-ink">Total</div>
          <div className="mr-2 px-3 py-2.5 text-right tabular-nums text-ink">
            {formatearMXN(totalGravado)}
          </div>
          <div className="mr-2 px-3 py-2.5 text-right tabular-nums text-muted">
            {formatearMXN(totalExento)}
          </div>
          <div />
        </div>
      </div>

      <div className="mt-3 font-sans text-xs leading-normal text-muted">
        El <strong className="text-ink">gravado</strong> alimenta la base del ISN. El{' '}
        <strong className="text-ink">exento</strong> se suma al total de percepciones pero no grava.
      </div>
    </Card>
  );
}
