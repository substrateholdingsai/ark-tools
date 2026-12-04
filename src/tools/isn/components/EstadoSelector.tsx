/**
 * ARK LEDGER — Calculadora ISN 2026
 * EstadoSelector
 *
 * Dropdown de selección de entidad federativa.
 * Muestra la tasa ISN 2026 y el artículo aplicable.
 */

import { Card, DataTile, Field, Select } from '@/components/ds';
import { ESTADOS } from '../data/estados';
import { formatearPorcentaje } from '../lib/calcularISN';
import type { Estado } from '../types';

interface EstadoSelectorProps {
  /** Estado actualmente seleccionado */
  value: Estado;
  /** Callback al cambiar de estado */
  onChange: (estado: Estado) => void;
}

export function EstadoSelector({ value, onChange }: EstadoSelectorProps) {
  return (
    <Card title="Entidad Federativa" step={1}>
      <div className="mb-3">
        <Field htmlFor="isn-estado" label="Estado">
          <Select
            id="isn-estado"
            value={value.id}
            onChange={(e) => {
              const nuevoEstado = ESTADOS.find((s) => s.id === e.target.value);
              if (nuevoEstado) onChange(nuevoEstado);
            }}
          >
            {ESTADOS.map((estado) => (
              <option key={estado.id} value={estado.id}>
                {estado.nombre} — {formatearPorcentaje(estado.tasa)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[120px_1fr]">
        <DataTile
          label="Tasa 2026"
          value={
            <span className="text-2xl font-bold tabular-nums leading-none">
              {formatearPorcentaje(value.tasa)}
            </span>
          }
        />
        <DataTile
          label="Fundamento"
          value={
            <>
              <span className="block font-medium">{value.articulo}</span>
              <span className="mt-1 block text-xs text-muted">
                {value.vigencia} · Código Fiscal {value.nombre}
              </span>
            </>
          }
        />
      </div>
    </Card>
  );
}
