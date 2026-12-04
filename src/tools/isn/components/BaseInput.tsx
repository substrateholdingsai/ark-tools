/**
 * ARK LEDGER — Calculadora ISN 2026
 * BaseInput
 *
 * Input de base gravable mensual.
 * Muestra el input + un resumen lateral de la tabla para validación.
 */

import { formatearMXN } from '../lib/calcularISN';
import { Card, Field, MoneyInput } from '@/components/ds';

interface BaseInputProps {
  /** Valor actual (string para permitir edición libre) */
  value: string;
  /** Callback al cambiar el valor */
  onChange: (value: string) => void;
  /** Suma de conceptos gravados en la tabla (para validación) */
  sumaTabla: number;
  /** Suma de conceptos exentos en la tabla */
  totalExento: number;
  step?: number;
}

export function BaseInput({ value, onChange, sumaTabla, totalExento, step = 3 }: BaseInputProps) {
  // Parsear el valor actual para comparar
  const valorNumerico = parseFloat(value.replace(/[^0-9.]/g, '')) || 0;

  // ¿Coincide con la tabla?
  const coincide = Math.abs(valorNumerico - sumaTabla) < 0.01;

  return (
    <Card title="Base Gravable Mensual" step={step}>
      <Field
        htmlFor="base-gravable"
        label="Importe gravado para ISN"
        help="Suma de percepciones gravadas"
        error={sumaTabla <= 0 ? 'Captura una base gravable mayor a cero.' : undefined}
      >
        <MoneyInput
          id="base-gravable"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="0.00"
        />
      </Field>

      {sumaTabla > 0 && (
        <div className="mt-3 flex items-center justify-between gap-3 font-sans text-xs">
          <span className="text-muted">Suma de percepciones gravadas</span>
          <span
            className={`text-right font-medium tabular-nums ${coincide ? 'text-muted' : 'text-ds-warning'}`}
          >
            Tabla: {formatearMXN(sumaTabla)} {coincide ? '• Coincide' : '• Diferencia'}
          </span>
        </div>
      )}

      {totalExento > 0 && (
        <div className="mt-3 flex items-center justify-between rounded-md bg-ds-canvas px-3 py-2 font-sans text-xs">
          <span className="font-medium text-muted">Exento (no grava ISN)</span>
          <span className="font-medium tabular-nums text-ink">{formatearMXN(totalExento)}</span>
        </div>
      )}
    </Card>
  );
}
