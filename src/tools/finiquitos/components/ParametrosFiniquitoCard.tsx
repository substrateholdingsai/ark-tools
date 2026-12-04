import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Checkbox, Field, MoneyInput } from '@/components/ds';
import type { EntradaFiniquito, TipoBaja } from '../types';

export const FACTOR_INTEGRACION_MINIMO = 1.049315;
export const DIAS_AGUINALDO_LEY = 15;
export const DIAS_VACACIONES_ANIO_1 = 12;
export const PCT_PRIMA_VACACIONAL_LEY = 0.25;

export interface AntiguedadPreview {
  anios: number;
  meses: number;
  dias: number;
  diasTotales: number;
}

interface Props {
  entrada: EntradaFiniquito;
  onChange: (entrada: EntradaFiniquito) => void;
  antiguedadPreview?: AntiguedadPreview;
  sugerirPrimaAntiguedad?: boolean;
  errores?: Array<{ campo: string; mensaje: string }>;
}

export function ParametrosFiniquitoCard({
  entrada,
  onChange,
  antiguedadPreview,
  sugerirPrimaAntiguedad = false,
  errores = [],
}: Props) {
  const [sdiManual, setSdiManual] = useState(false);
  const [primaAntiguedadManual, setPrimaAntiguedadManual] = useState(false);
  const errorPorCampo = useMemo(() => {
    const map: Record<string, string> = {};
    for (const error of errores) if (!map[error.campo]) map[error.campo] = error.mensaje;
    return map;
  }, [errores]);

  useEffect(() => {
    if (sdiManual || entrada.salarioDiario <= 0) return;
    const sdiSugerido = redondear(entrada.salarioDiario * FACTOR_INTEGRACION_MINIMO);
    if (Math.abs(sdiSugerido - entrada.sdi) > 0.01) onChange({ ...entrada, sdi: sdiSugerido });
  }, [entrada.salarioDiario, sdiManual]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!primaAntiguedadManual && sugerirPrimaAntiguedad !== entrada.incluirPrimaAntiguedad) {
      onChange({ ...entrada, incluirPrimaAntiguedad: sugerirPrimaAntiguedad });
    }
  }, [sugerirPrimaAntiguedad, primaAntiguedadManual]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (entrada.tipoBaja !== 'finiquito') return;
    const cambios: Partial<EntradaFiniquito> = {};
    if (entrada.incluirIndem90Dias) cambios.incluirIndem90Dias = false;
    if (entrada.incluir20DiasAnio) cambios.incluir20DiasAnio = false;
    if (Object.keys(cambios).length > 0) onChange({ ...entrada, ...cambios });
  }, [entrada.tipoBaja]); // eslint-disable-line react-hooks/exhaustive-deps

  const esLiquidacion = entrada.tipoBaja === 'liquidacion';
  const actualizar = <K extends keyof EntradaFiniquito>(campo: K, valor: EntradaFiniquito[K]) =>
    onChange({ ...entrada, [campo]: valor });

  return (
    <Card>
      <h2 className="font-sans text-xl font-semibold text-ink">Parámetros del Cálculo</h2>
      <p className="mt-1 font-sans text-sm text-muted">
        Fundamento: LFT Arts. 50, 76, 79, 80, 87, 162 y 486
      </p>

      <section className="mt-6">
        <div className="mb-2 font-sans text-xs font-medium text-muted">Tipo de Cálculo</div>
        <div className="grid grid-cols-2 gap-2 rounded-md bg-ds-canvas p-1">
          {(['finiquito', 'liquidacion'] as TipoBaja[]).map((tipo) => (
            <Button
              key={tipo}
              variant={entrada.tipoBaja === tipo ? 'primary' : 'secondary'}
              onClick={() => actualizar('tipoBaja', tipo)}
              aria-pressed={entrada.tipoBaja === tipo}
            >
              {tipo === 'finiquito' ? 'Finiquito' : 'Liquidación'}
            </Button>
          ))}
        </div>
        <p className="mt-2 font-sans text-xs text-muted">
          {esLiquidacion
            ? 'Incluye indemnización constitucional y 20 días por año (despido injustificado).'
            : 'Solo prestaciones devengadas. No incluye indemnización.'}
        </p>
      </section>

      <section className="mt-6">
        <h3 className="mb-3 font-sans text-sm font-semibold text-ink">
          Fechas de la Relación Laboral
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoFecha
            label="Fecha de Ingreso"
            value={entrada.fechaIngreso}
            onChange={(v) => actualizar('fechaIngreso', v)}
            error={errorPorCampo.fechaIngreso}
          />
          <CampoFecha
            label="Fecha de Baja"
            value={entrada.fechaBaja}
            onChange={(v) => actualizar('fechaBaja', v)}
            error={errorPorCampo.fechaBaja}
          />
        </div>
        {antiguedadPreview && antiguedadPreview.diasTotales > 0 && (
          <p className="mt-3 font-sans text-xs text-muted">
            Antigüedad:{' '}
            <span className="font-semibold tabular-nums text-ink">
              {antiguedadPreview.anios} años, {antiguedadPreview.meses} meses,{' '}
              {antiguedadPreview.dias} días
            </span>{' '}
            ({antiguedadPreview.diasTotales.toLocaleString('es-MX')} días totales)
          </p>
        )}
      </section>

      <section className="mt-6">
        <h3 className="mb-3 font-sans text-sm font-semibold text-ink">Salarios</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CampoMoneda
            label="Salario Diario"
            value={entrada.salarioDiario}
            onChange={(v) => actualizar('salarioDiario', v)}
            error={errorPorCampo.salarioDiario}
            hint="Base para aguinaldo, vacaciones y prima vacacional."
          />
          <div>
            <CampoMoneda
              label="Salario Diario Integrado (SDI)"
              value={entrada.sdi}
              onChange={(v) => {
                setSdiManual(true);
                actualizar('sdi', v);
              }}
              error={errorPorCampo.sdi}
              hint={
                sdiManual
                  ? 'Editado manualmente. Base para indemnizaciones (Art. 50 y 89).'
                  : 'Calculado con factor mínimo de ley; editable si existen prestaciones superiores.'
              }
            />
            {sdiManual && (
              <Button
                className="mt-2 min-h-8 px-3 py-1 text-xs"
                onClick={() => {
                  setSdiManual(false);
                  actualizar('sdi', redondear(entrada.salarioDiario * FACTOR_INTEGRACION_MINIMO));
                }}
              >
                ↺ Restaurar SDI sugerido
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mt-6">
        <h3 className="mb-3 font-sans text-sm font-semibold text-ink">Conceptos Devengados</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CampoNumero
            label="Vacaciones Pendientes"
            suffix="días"
            value={entrada.vacacionesPendientes}
            onChange={(v) => actualizar('vacacionesPendientes', v)}
            min={0}
            step={1}
            error={errorPorCampo.vacacionesPendientes}
          />
          <CampoNumero
            label="Aguinaldo Pendiente"
            suffix="días"
            value={entrada.aguinaldoPendiente}
            onChange={(v) => actualizar('aguinaldoPendiente', v)}
            min={0}
            step={1}
            error={errorPorCampo.aguinaldoPendiente}
          />
          <CampoNumero
            label="Prima Vacacional"
            suffix="%"
            value={entrada.primaVacacionalPct}
            onChange={(v) => actualizar('primaVacacionalPct', v)}
            min={0}
            step={1}
            error={errorPorCampo.primaVacacionalPct}
          />
        </div>
      </section>

      <section className="mt-6">
        <h3 className="mb-3 font-sans text-sm font-semibold text-ink">Incluir en el Cálculo</h3>
        <div className="space-y-3">
          <Checkbox
            id="prima-antiguedad"
            checked={entrada.incluirPrimaAntiguedad}
            onChange={(e) => {
              setPrimaAntiguedadManual(true);
              actualizar('incluirPrimaAntiguedad', e.target.checked);
            }}
            label="Prima de Antigüedad"
            help={
              <>
                <span>Art. 162 LFT</span>
                <span className="block">12 días por año trabajado con tope de 2× SMG.</span>
              </>
            }
          />
          {esLiquidacion && (
            <>
              <Checkbox
                id="indem-90"
                checked={entrada.incluirIndem90Dias}
                onChange={(e) => actualizar('incluirIndem90Dias', e.target.checked)}
                label="Indemnización Constitucional (90 días)"
                help={
                  <>
                    <span>Art. 50 Fracc. III LFT</span>
                    <span className="block">Indemnización por despido injustificado.</span>
                  </>
                }
              />
              <Checkbox
                id="dias-20"
                checked={entrada.incluir20DiasAnio}
                onChange={(e) => actualizar('incluir20DiasAnio', e.target.checked)}
                label="20 días por año"
                help={
                  <>
                    <span>Art. 50 Fracc. II LFT</span>
                    <span className="block">Aplica en negativa de reinstalación patronal.</span>
                  </>
                }
              />
            </>
          )}
        </div>
      </section>
    </Card>
  );
}

function CampoFecha({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <Field htmlFor={id} label={label} error={error}>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink"
      />
    </Field>
  );
}

function CampoMoneda({
  label,
  value,
  onChange,
  error,
  hint,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  error?: string;
  hint?: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <Field htmlFor={id} label={label} help={hint} error={error}>
      <MoneyInput
        id={id}
        type="number"
        step="0.01"
        min="0"
        value={value || ''}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      />
    </Field>
  );
}

function CampoNumero({
  label,
  value,
  onChange,
  suffix,
  min,
  max,
  step = 1,
  error,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  error?: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <Field htmlFor={id} label={label} error={error}>
      <div className="flex h-10 items-center rounded-md border border-ds-border-input bg-surface px-3">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value || ''}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          className="min-w-0 flex-1 bg-transparent font-sans text-sm tabular-nums text-ink outline-none"
        />
        {suffix && <span className="ml-2 text-xs text-muted">{suffix}</span>}
      </div>
    </Field>
  );
}

function redondear(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}
