import { AlertTriangle } from 'lucide-react';
import { Button, Card, Checkbox, Field, MoneyInput, SegmentedControl } from '@/components/ds';
import {
  PRESETS_SALARIO,
  TABLA_VACACIONES_LFT,
  diasVacacionesPorAntiguedad,
  CONSTANTES_IMSS,
} from '../data/uma';
import { formatearFactor } from '../lib/calcularSBC';
import type { ParametrosSBC, ResultadoSBC, ZonaSalarial } from '../types';

interface ParametrosCardProps {
  parametros: ParametrosSBC;
  onChange: (campo: keyof ParametrosSBC, valor: number | string | boolean) => void;
  resultado: ResultadoSBC;
}

export function ParametrosCard({ parametros, onChange, resultado }: ParametrosCardProps) {
  const anios = parametros.aniosAntiguedad ?? 1;
  const menorDeUnAnio = parametros.menorDeUnAnio ?? anios < 1;
  const diasTabla = !menorDeUnAnio && anios >= 1 ? diasVacacionesPorAntiguedad(anios) : null;
  const diasNoCoinciden = diasTabla !== null && parametros.diasVacaciones !== diasTabla;
  const sliderMin = menorDeUnAnio ? 0 : 12;
  const presetAnios = [1, 2, 3, 4, 5, 6, 10, 11, 15, 20, 25, 30, 31];
  const selectedPreset = 'border-ds-primary bg-ds-primary-tint text-ds-primary';

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-sans text-base font-semibold text-ink">Parámetros del colaborador</h3>
        <span className="font-sans text-xs text-muted">Ajusta y ve el impacto</span>
      </div>
      <div className="space-y-6">
        <Field
          htmlFor="zona-general"
          label="Zona salarial (límite inferior, LSS Art. 28)"
          help="Default: General (resto del país). ZLFN solo si aplica zona fronteriza norte."
        >
          <SegmentedControl
            label="Zona salarial (límite inferior, LSS Art. 28)"
            value={parametros.zona ?? 'general'}
            onChange={(zona) => onChange('zona', zona)}
            options={[
              {
                value: 'general' as ZonaSalarial,
                label: `General ($${CONSTANTES_IMSS.salarioMinimoGeneral})`,
                id: 'zona-general',
                testId: 'zona-general',
              },
              {
                value: 'frontera' as ZonaSalarial,
                label: `ZLFN ($${CONSTANTES_IMSS.salarioMinimoFrontera})`,
                testId: 'zona-frontera',
              },
            ]}
          />
        </Field>

        <Field
          htmlFor="salario-diario"
          label={
            <span className="flex items-center justify-between gap-3">
              <span>Salario diario</span>
              <span className="text-xs text-muted">BASE COTIZACIÓN</span>
            </span>
          }
        >
          <MoneyInput
            id="salario-diario"
            type="number"
            currency="MXN / DÍA"
            value={parametros.salarioDiario}
            onChange={(e) => onChange('salarioDiario', Math.max(0, Number(e.target.value) || 0))}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS_SALARIO.map((preset) => (
              <Button
                key={preset.label}
                aria-pressed={parametros.salarioDiario === preset.valor}
                className={`min-h-8 px-3 py-1 text-xs ${parametros.salarioDiario === preset.valor ? selectedPreset : ''}`}
                onClick={() => onChange('salarioDiario', preset.valor)}
                title={preset.label}
              >
                ${preset.valor}
              </Button>
            ))}
          </div>
        </Field>

        <Card className="bg-ds-canvas">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="font-sans text-sm font-semibold text-ink">Antigüedad (años)</span>
            <span className="font-sans text-xs text-muted">LFT Art. 76 (DOF 27/12/2022)</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Checkbox
              id="menor-un-anio"
              data-testid="menor-un-anio"
              checked={menorDeUnAnio}
              onChange={(e) => onChange('menorDeUnAnio', e.target.checked)}
              label="< 1 año (proporcional)"
            />
            {!menorDeUnAnio && (
              <input
                id="anios-antiguedad"
                type="number"
                min={1}
                max={35}
                data-testid="anios-antiguedad"
                value={anios}
                onChange={(e) =>
                  onChange(
                    'aniosAntiguedad',
                    Math.max(1, Math.min(35, Number(e.target.value) || 1))
                  )
                }
                className="h-10 w-24 rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm font-medium tabular-nums text-ink"
              />
            )}
            {diasTabla !== null && (
              <span className="font-sans text-xs text-muted">
                Días por tabla:{' '}
                <strong className="text-ink" data-testid="dias-tabla">
                  {diasTabla}
                </strong>
              </span>
            )}
          </div>

          <div className="mt-4">
            <Field
              htmlFor="dias-vacaciones"
              label={
                <span className="flex items-center justify-between gap-3">
                  <span>Días de vacaciones</span>
                  <span>{parametros.diasVacaciones}</span>
                </span>
              }
            >
              <input
                id="dias-vacaciones"
                type="range"
                min={sliderMin}
                max={32}
                step={1}
                data-testid="slider-vacaciones"
                value={parametros.diasVacaciones}
                onChange={(e) => onChange('diasVacaciones', Number(e.target.value))}
                className="h-2 w-full accent-ds-primary"
              />
            </Field>
            <div className="mt-1 text-xs text-muted">
              {menorDeUnAnio
                ? 'Menor de 1 año: captura días proporcionales (0-32).'
                : 'Mínimo 12 días para ≥1 año (Art. 76 LFT).'}
            </div>
          </div>

          {diasNoCoinciden && (
            <div
              className="mt-3 flex gap-2 rounded-md border border-ds-warning bg-surface p-3 text-xs text-ds-warning"
              data-testid="warning-vacaciones"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Los días capturados ({parametros.diasVacaciones}) no coinciden con la tabla Art. 76
                LFT para {anios} año(s): {diasTabla} días.
              </span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            {TABLA_VACACIONES_LFT.filter((preset) => presetAnios.includes(preset.anios)).map(
              (preset) => (
                <Button
                  key={preset.label}
                  data-testid={`preset-vac-${preset.anios}`}
                  aria-pressed={!menorDeUnAnio && anios === preset.anios}
                  className={`min-h-8 px-3 py-1 text-xs ${!menorDeUnAnio && anios === preset.anios ? selectedPreset : ''}`}
                  onClick={() => onChange('aniosAntiguedad', preset.anios)}
                >
                  {preset.label}: {preset.dias}d
                </Button>
              )
            )}
          </div>
        </Card>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field htmlFor="prima-vacacional" label="Prima vacacional" help="Mínimo LFT Art. 80: 25%">
            <div className="flex h-10 items-center rounded-md border border-ds-border-input bg-surface px-3">
              <input
                id="prima-vacacional"
                type="number"
                inputMode="decimal"
                value={parametros.primaVacacional}
                onChange={(e) =>
                  onChange(
                    'primaVacacional',
                    Math.max(0, Math.min(100, Number(e.target.value) || 0))
                  )
                }
                className="min-w-0 flex-1 bg-transparent text-right font-sans text-sm font-medium tabular-nums text-ink outline-none"
              />
              <span className="ml-2 text-sm text-muted">%</span>
            </div>
          </Field>
          <Field htmlFor="dias-aguinaldo" label="Aguinaldo" help="Mínimo LFT Art. 87: 15 días">
            <div className="flex h-10 items-center rounded-md border border-ds-border-input bg-surface px-3">
              <input
                id="dias-aguinaldo"
                type="number"
                inputMode="decimal"
                value={parametros.diasAguinaldo}
                onChange={(e) =>
                  onChange('diasAguinaldo', Math.max(0, Number(e.target.value) || 0))
                }
                className="min-w-0 flex-1 bg-transparent text-right font-sans text-sm font-medium tabular-nums text-ink outline-none"
              />
              <span className="ml-2 text-xs font-medium text-muted">Días</span>
            </div>
          </Field>
        </div>

        <div className="flex gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-4 font-sans text-xs leading-normal text-muted">
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ds-primary text-xs font-semibold text-white">
            ƒ
          </div>
          <div>
            <strong className="text-ink">FÓRMULA:</strong> Factor = 1 + (Vacaciones × Prima% +
            Aguinaldo) ÷ 365.
            <br />1 + ({parametros.diasVacaciones} × {parametros.primaVacacional}% +{' '}
            {parametros.diasAguinaldo}) ÷ 365 = {formatearFactor(resultado.factor)}
          </div>
        </div>
      </div>
    </Card>
  );
}
