import { useState } from 'react';
import { AlertCircle, Calendar, Clock, DollarSign, HelpCircle, Sparkles } from 'lucide-react';
import { Button, Card, Field, MoneyInput } from '@/components/ds';
import { currentBrand, type BrandConfig } from '@/config/brand';
import { RECARGOS_YUCATAN_2026, TASA_RECARGOS_MORA_PCT } from '../data/constantes';
import type { EntradaRecargos } from '../types';

interface Props {
  entrada: EntradaRecargos;
  onChange: (entrada: EntradaRecargos) => void;
  brand?: BrandConfig;
}

export function ParametrosRecargosCard({ entrada, onChange, brand = currentBrand }: Props) {
  const [showTooltip, setShowTooltip] = useState(false);
  const esEstatal = (entrada.tipoRecargo ?? 'federal') === 'estatal_yucatan';
  const errorFechas = entrada.fechaPago < entrada.fechaVencimiento;
  const aplicarPreset = (mesesAtraso: number, importePreset?: number) => {
    const hoy = new Date();
    const fPago = hoy.toISOString().split('T')[0]!;
    const fecha = new Date(hoy);
    fecha.setMonth(fecha.getMonth() - mesesAtraso);
    fecha.setDate(17);
    onChange({
      ...entrada,
      fechaVencimiento: fecha.toISOString().split('T')[0]!,
      fechaPago: fPago,
      importeHistorico: importePreset ?? entrada.importeHistorico,
    });
  };
  return (
    <Card>
      <div className="flex items-start justify-between border-b border-ds-hairline pb-4">
        <div>
          <div className="font-sans text-xs font-medium text-muted">
            PARÁMETROS DE FISCALIZACIÓN
          </div>
          <h2 className="mt-1 font-sans text-xl font-semibold text-ink">
            Adeudo y Fechas de Cómputo
          </h2>
        </div>
        <div className="relative">
          <Button
            className="h-10 w-10 px-0"
            title="Fundamento Legal"
            onClick={() => setShowTooltip(!showTooltip)}
          >
            <HelpCircle size={16} />
          </Button>
          {showTooltip && (
            <div className="absolute right-0 top-11 z-20 w-72 rounded-md border border-ds-hairline bg-surface p-4 text-xs leading-normal text-muted">
              <strong className="block text-ink">
                {esEstatal ? 'Decreto 140/2025:' : 'CFF Art. 17-A y 21:'}
              </strong>
              {esEstatal
                ? `Los recargos estatales se calculan a razón del ${RECARGOS_YUCATAN_2026.tasaMensualPct}% mensual conforme al Artículo 56 de la Ley de Ingresos del Estado de Yucatán para 2026.`
                : `El factor de actualización se obtiene dividiendo el INPC del mes anterior al más reciente del periodo de pago entre el del mes anterior al más antiguo de vencimiento, truncado a 4 decimales. Los recargos se causan a razón del ${TASA_RECARGOS_MORA_PCT}% mensual por cada mes o fracción transcurrido.`}
            </div>
          )}
        </div>
      </div>

      <fieldset className="mt-5 space-y-2">
        <legend className="font-sans text-sm font-semibold text-ink">Tipo de Recargo</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-ds-border-input bg-surface p-3 text-sm font-medium">
            <input
              type="radio"
              name="tipoRecargo"
              checked={!esEstatal}
              onChange={() => onChange({ ...entrada, tipoRecargo: 'federal' })}
            />
            Federal
          </label>
          <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-ds-border-input bg-surface p-3 text-sm font-medium">
            <input
              type="radio"
              name="tipoRecargo"
              checked={esEstatal}
              onChange={() => onChange({ ...entrada, tipoRecargo: 'estatal_yucatan' })}
            />
            Estatal (Yucatán)
          </label>
        </div>
        {brand.id === 'canaco_merida' && esEstatal && (
          <p className="rounded-md bg-ds-canvas px-3 py-2 text-xs font-medium text-ds-warning">
            Recargos Estatales (Yucatán) - {RECARGOS_YUCATAN_2026.tasaMensualPct}% (Art. 56 Ley de
            Ingresos 2026)
          </p>
        )}
      </fieldset>

      <div className="mt-5">
        <Field
          htmlFor="importeHistorico"
          label={
            <span className="flex items-center gap-1.5">
              <DollarSign size={14} />
              Impuesto Omitido / Adeudo Histórico (MXN)
            </span>
          }
          help="Importe nominal de la contribución omitida (ISR, IVA, IEPS, retenciones, etc.)."
        >
          <MoneyInput
            id="importeHistorico"
            type="number"
            min="0"
            step="0.01"
            value={entrada.importeHistorico || ''}
            onChange={(e) =>
              onChange({
                ...entrada,
                importeHistorico: Math.max(0, parseFloat(e.target.value) || 0),
              })
            }
            placeholder="0.00"
          />
        </Field>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          htmlFor="fechaVencimiento"
          label={
            <span className="flex items-center gap-1.5">
              <Calendar size={14} />
              Fecha en que debió pagarse
            </span>
          }
          help="Fecha límite legal de exigibilidad (ej. día 17 del mes)."
        >
          <input
            id="fechaVencimiento"
            type="date"
            value={entrada.fechaVencimiento}
            onChange={(e) => onChange({ ...entrada, fechaVencimiento: e.target.value })}
            className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink"
          />
        </Field>
        <Field
          htmlFor="fechaPago"
          label={
            <span className="flex items-center gap-1.5">
              <Clock size={14} />
              Fecha efectiva de pago
            </span>
          }
          help="Día en que se liquida o liquidará el adeudo tributario."
          error={
            errorFechas
              ? 'La fecha de pago no puede ser anterior a la fecha de vencimiento del adeudo.'
              : undefined
          }
        >
          <input
            id="fechaPago"
            type="date"
            value={entrada.fechaPago}
            onChange={(e) => onChange({ ...entrada, fechaPago: e.target.value })}
            className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink"
          />
        </Field>
      </div>

      {errorFechas && (
        <div className="mt-4 flex items-center gap-2 rounded-md border border-ds-error bg-ds-canvas p-3 text-xs text-ds-error">
          <AlertCircle size={16} />
          <span>
            <strong>Inconsistencia temporal:</strong> La fecha de pago no puede ser anterior a la
            fecha de vencimiento del adeudo.
          </span>
        </div>
      )}

      <div className="mt-5 border-t border-ds-hairline pt-4">
        <span className="block font-sans text-xs font-medium text-muted">
          Escenarios Típicos de Auditoría (1-Click)
        </span>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button className="min-h-8 px-3 py-1 text-xs" onClick={() => aplicarPreset(3, 25000)}>
            <Sparkles size={12} />3 Meses ($25,000)
          </Button>
          <Button className="min-h-8 px-3 py-1 text-xs" onClick={() => aplicarPreset(6, 60000)}>
            <Sparkles size={12} />6 Meses ($60,000)
          </Button>
          <Button className="min-h-8 px-3 py-1 text-xs" onClick={() => aplicarPreset(12, 120000)}>
            <Sparkles size={12} />1 Año ($120,000)
          </Button>
          <Button className="min-h-8 px-3 py-1 text-xs" onClick={() => aplicarPreset(24, 250000)}>
            <Sparkles size={12} />2 Años ($250,000)
          </Button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
        <div>
          <div className="font-sans text-xs font-medium text-muted">
            Tasa Mensual de Recargos por Mora
          </div>
          <div className="font-sans text-sm font-semibold text-ink">
            {esEstatal
              ? `${RECARGOS_YUCATAN_2026.tasaMensualPct}% mensual`
              : `${TASA_RECARGOS_MORA_PCT}% mensual`}{' '}
            · {esEstatal ? 'Decreto 140/2025' : 'LIF Art. 8 / CFF Art. 21'}
          </div>
        </div>
        <span className="text-right font-sans text-xs text-muted">
          {esEstatal ? 'Art. 56 · Decreto 140/2025' : 'Base: 0.98% prórroga + 50%'}
        </span>
      </div>
    </Card>
  );
}
