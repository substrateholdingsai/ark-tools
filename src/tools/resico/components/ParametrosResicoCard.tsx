import { Building2, Calculator, Calendar, Percent, User } from 'lucide-react';
import { Button, Card, Field, MoneyInput, Select } from '@/components/ds';
import type { EntradaResicoPF, EntradaResicoPM, TipoPersonaResico, MesFiscal } from '../types';
import { NOMBRES_MESES } from '../data/tablasResico';

interface Props {
  tipoPersona: TipoPersonaResico;
  onTipoPersonaChange: (tipo: TipoPersonaResico) => void;
  entradaPF: EntradaResicoPF;
  onEntradaPFChange: (entrada: EntradaResicoPF) => void;
  entradaPM: EntradaResicoPM;
  onEntradaPMChange: (entrada: EntradaResicoPM) => void;
}

export function ParametrosResicoCard({
  tipoPersona,
  onTipoPersonaChange,
  entradaPF,
  onEntradaPFChange,
  entradaPM,
  onEntradaPMChange,
}: Props) {
  const meses: MesFiscal[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  return (
    <Card className="space-y-5">
      <div>
        <div className="mb-2 font-sans text-sm font-medium text-ds-body-strong">
          Modalidad de Contribuyente
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-md bg-ds-canvas p-1.5">
          <button
            type="button"
            onClick={() => onTipoPersonaChange('fisica')}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-md border px-3 py-2 font-sans text-sm font-medium transition-colors ${
              tipoPersona === 'fisica'
                ? 'border-ds-primary bg-ds-primary-tint text-ds-primary'
                : 'border-transparent text-muted hover:bg-surface'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Persona Física (113-E)</span>
          </button>
          <button
            type="button"
            onClick={() => onTipoPersonaChange('moral')}
            className={`flex min-h-10 items-center justify-center gap-2 rounded-md border px-3 py-2 font-sans text-sm font-medium transition-colors ${
              tipoPersona === 'moral'
                ? 'border-ds-primary bg-ds-primary-tint text-ds-primary'
                : 'border-transparent text-muted hover:bg-surface'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Persona Moral (206)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field htmlFor="resico-mes" label="Mes a Declarar">
          <div className="relative">
            <Select
              id="resico-mes"
              value={tipoPersona === 'fisica' ? entradaPF.mes : entradaPM.mes}
              onChange={(e) => {
                const mes = Number(e.target.value) as MesFiscal;
                if (tipoPersona === 'fisica') {
                  onEntradaPFChange({ ...entradaPF, mes });
                } else {
                  onEntradaPMChange({ ...entradaPM, mes });
                }
              }}
              className="pr-9"
            >
              {meses.map((m) => (
                <option key={m} value={m}>
                  {NOMBRES_MESES[m]}
                </option>
              ))}
            </Select>
            <Calendar className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-muted" />
          </div>
        </Field>
        <Field htmlFor="resico-ejercicio" label="Ejercicio Fiscal">
          <input
            id="resico-ejercicio"
            type="number"
            disabled
            value={tipoPersona === 'fisica' ? entradaPF.ejercicio : entradaPM.ejercicio}
            className="h-10 w-full cursor-not-allowed rounded-md border border-ds-border-input bg-ds-canvas px-3 font-sans text-sm text-muted"
          />
        </Field>
      </div>

      {tipoPersona === 'fisica' ? (
        <div className="space-y-4 border-t border-ds-hairline pt-4">
          <Field
            htmlFor="resico-ingresos-cobrados"
            label="Ingresos Cobrados del Mes (sin IVA) *"
            help={
              <>
                <span>CFDI cobrados</span>
                <span className="block">
                  Base gravable directa para la tarifa mensual del 1% al 2.5% (Art. 113-E LISR).
                </span>
              </>
            }
          >
            <MoneyInput
              id="resico-ingresos-cobrados"
              type="number"
              min="0"
              step="0.01"
              value={entradaPF.ingresosCobradosMes || ''}
              onChange={(e) =>
                onEntradaPFChange({
                  ...entradaPF,
                  ingresosCobradosMes: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="0.00"
            />
          </Field>

          <Field
            htmlFor="resico-ingresos-previos"
            label="Ingresos Acumulados Previos (Ene a Mes-1)"
            help="Tope $3.5M"
          >
            <MoneyInput
              id="resico-ingresos-previos"
              type="number"
              min="0"
              step="0.01"
              value={entradaPF.ingresosAcumuladosPrevios || ''}
              onChange={(e) =>
                onEntradaPFChange({
                  ...entradaPF,
                  ingresosAcumuladosPrevios: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="0.00"
            />
          </Field>

          <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-sans text-sm font-medium text-ink">
                <Percent className="h-4 w-4 text-muted" />
                <span>Retención ISR Personas Morales (1.25%)</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onEntradaPFChange({
                    ...entradaPF,
                    autoCalcularRetencionPM: !entradaPF.autoCalcularRetencionPM,
                  })
                }
                className="font-sans text-xs font-medium text-ds-primary hover:underline"
              >
                {entradaPF.autoCalcularRetencionPM ? 'Ingresar manual' : 'Auto-calcular 1.25%'}
              </button>
            </div>

            {entradaPF.autoCalcularRetencionPM ? (
              <Field
                htmlFor="resico-facturado-pm"
                label="Monto facturado a Personas Morales en el mes:"
                help={
                  <>
                    <span>Retención calculada (1.25%): $</span>
                    {((entradaPF.ingresosFacturadosPM || 0) * 0.0125).toFixed(2)}
                    <span> MXN</span>
                  </>
                }
              >
                <MoneyInput
                  id="resico-facturado-pm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPF.ingresosFacturadosPM || ''}
                  onChange={(e) => {
                    const facturado = parseFloat(e.target.value) || 0;
                    onEntradaPFChange({
                      ...entradaPF,
                      ingresosFacturadosPM: facturado,
                      retencionISREfectuadaPM: Math.round(facturado * 0.0125 * 100) / 100,
                    });
                  }}
                  placeholder="0.00"
                />
              </Field>
            ) : (
              <Field
                htmlFor="resico-retencion-isr-pm"
                label="Importe de retención según constancia/CFDI:"
              >
                <MoneyInput
                  id="resico-retencion-isr-pm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPF.retencionISREfectuadaPM || ''}
                  onChange={(e) =>
                    onEntradaPFChange({
                      ...entradaPF,
                      retencionISREfectuadaPM: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>
            )}
          </div>

          <div className="space-y-3 border-t border-ds-hairline pt-4">
            <div className="flex items-center justify-between gap-3">
              <span className="font-sans text-sm font-medium text-ink">
                Liquidación de IVA del Mes
              </span>
              <Button
                onClick={() => {
                  const cobradoSugerido =
                    Math.round(entradaPF.ingresosCobradosMes * 0.16 * 100) / 100;
                  onEntradaPFChange({ ...entradaPF, ivaCobrado: cobradoSugerido });
                }}
                className="min-h-8 px-2.5 py-1 text-xs"
                title="Sugerir 16% sobre ingresos cobrados"
              >
                <Calculator className="h-3.5 w-3.5" /> Sugerir 16%
              </Button>
            </div>

            <Field
              htmlFor="resico-tasa-iva-pf"
              label="Tasa de IVA (sugerencia del contribuyente)"
              help="Valor sugerido; no es la unica tasa posible (16% general, 8% frontera, 0% o exento)."
            >
              <Select
                id="resico-tasa-iva-pf"
                value="{String(entradaPF.tasaIVA ?? 0.16)}"
                onChange={(e) => {
                  const v = e.target.value;
                  onEntradaPFChange({
                    ...entradaPF,
                    tasaIVA: v === 'exento' ? 'exento' : Number(v),
                  });
                }}
              >
                <option value="0.16">16% (general)</option>
                <option value="0.08">8% (frontera)</option>
                <option value="0">0% (tasa cero)</option>
                <option value="exento">Exento</option>
              </Select>
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field htmlFor="resico-iva-cobrado-pf" label="IVA Trasladado Cobrado (16%)">
                <MoneyInput
                  id="resico-iva-cobrado-pf"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPF.ivaCobrado || ''}
                  onChange={(e) =>
                    onEntradaPFChange({
                      ...entradaPF,
                      ivaCobrado: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>
              <Field htmlFor="resico-iva-acreditable-pf" label="IVA Acreditable Pagado (Gastos)">
                <MoneyInput
                  id="resico-iva-acreditable-pf"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPF.ivaAcreditablePagado || ''}
                  onChange={(e) =>
                    onEntradaPFChange({
                      ...entradaPF,
                      ivaAcreditablePagado: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>
            </div>

            <Field
              htmlFor="resico-retencion-iva-pf"
              label="Retención de IVA efectuada por PM (opcional)"
            >
              <MoneyInput
                id="resico-retencion-iva-pf"
                type="number"
                min="0"
                step="0.01"
                value={entradaPF.retencionIVAEfectuadaPM || ''}
                onChange={(e) =>
                  onEntradaPFChange({
                    ...entradaPF,
                    retencionIVAEfectuadaPM: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>
          </div>
        </div>
      ) : (
        <div className="space-y-4 border-t border-ds-hairline pt-4">
          <Field
            htmlFor="resico-ingresos-pm"
            label="Ingresos Acumulados Cobrados en el Ejercicio *"
            help="Ingresos efectivamente percibidos acumulados desde enero hasta el mes de pago (Art. 207 LISR)."
          >
            <MoneyInput
              id="resico-ingresos-pm"
              type="number"
              min="0"
              step="0.01"
              value={entradaPM.ingresosCobradosAcumulados || ''}
              onChange={(e) =>
                onEntradaPMChange({
                  ...entradaPM,
                  ingresosCobradosAcumulados: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="0.00"
            />
          </Field>

          <Field
            htmlFor="resico-deducciones-pm"
            label="Deducciones Autorizadas Acumuladas Pagadas *"
            help="Gastos e inversiones deducibles pagados en efectivo, cheque o transferencia (Art. 208 LISR)."
          >
            <MoneyInput
              id="resico-deducciones-pm"
              type="number"
              min="0"
              step="0.01"
              value={entradaPM.deduccionesAutorizadasAcumuladas || ''}
              onChange={(e) =>
                onEntradaPMChange({
                  ...entradaPM,
                  deduccionesAutorizadasAcumuladas: parseFloat(e.target.value) || 0,
                })
              }
              placeholder="0.00"
            />
          </Field>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field htmlFor="resico-ptu" label="PTU Pagada en el Ejercicio">
              <MoneyInput
                id="resico-ptu"
                type="number"
                min="0"
                step="0.01"
                value={entradaPM.ptuPagada || ''}
                onChange={(e) =>
                  onEntradaPMChange({
                    ...entradaPM,
                    ptuPagada: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>
            <Field htmlFor="resico-perdidas" label="Pérdidas Fiscales Anteriores">
              <MoneyInput
                id="resico-perdidas"
                type="number"
                min="0"
                step="0.01"
                value={entradaPM.perdidasFiscalesPendientes || ''}
                onChange={(e) =>
                  onEntradaPMChange({
                    ...entradaPM,
                    perdidasFiscalesPendientes: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field htmlFor="resico-pagos-previos" label="Pagos Provisionales Previos de ISR">
              <MoneyInput
                id="resico-pagos-previos"
                type="number"
                min="0"
                step="0.01"
                value={entradaPM.pagosProvisionalesPrevios || ''}
                onChange={(e) =>
                  onEntradaPMChange({
                    ...entradaPM,
                    pagosProvisionalesPrevios: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>
            <Field htmlFor="resico-retenciones-isr" label="Retenciones de ISR Acumuladas">
              <MoneyInput
                id="resico-retenciones-isr"
                type="number"
                min="0"
                step="0.01"
                value={entradaPM.retencionesISRAcumuladas || ''}
                onChange={(e) =>
                  onEntradaPMChange({
                    ...entradaPM,
                    retencionesISRAcumuladas: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>
          </div>

          <div className="space-y-3 border-t border-ds-hairline pt-4">
            <span className="block font-sans text-sm font-medium text-ink">
              Liquidación de IVA del Mes
            </span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field htmlFor="resico-iva-cobrado-pm" label="IVA Cobrado del Mes">
                <MoneyInput
                  id="resico-iva-cobrado-pm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPM.ivaCobrado || ''}
                  onChange={(e) =>
                    onEntradaPMChange({
                      ...entradaPM,
                      ivaCobrado: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>
              <Field htmlFor="resico-iva-acreditable-pm" label="IVA Acreditable del Mes">
                <MoneyInput
                  id="resico-iva-acreditable-pm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={entradaPM.ivaAcreditablePagado || ''}
                  onChange={(e) =>
                    onEntradaPMChange({
                      ...entradaPM,
                      ivaAcreditablePagado: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0.00"
                />
              </Field>
            </div>

            <Field htmlFor="resico-retencion-iva-pm" label="Retención de IVA del Mes">
              <MoneyInput
                id="resico-retencion-iva-pm"
                type="number"
                min="0"
                step="0.01"
                value={entradaPM.retencionIVAMes || ''}
                onChange={(e) =>
                  onEntradaPMChange({
                    ...entradaPM,
                    retencionIVAMes: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="0.00"
              />
            </Field>

            <Field htmlFor="resico-tasa-iva-pm" label="Tasa de IVA (sugerencia del contribuyente)">
              <Select
                id="resico-tasa-iva-pm"
                value="{String(entradaPM.tasaIVA ?? 0.16)}"
                onChange={(e) => {
                  const v = e.target.value;
                  onEntradaPMChange({
                    ...entradaPM,
                    tasaIVA: v === 'exento' ? 'exento' : Number(v),
                  });
                }}
              >
                <option value="0.16">16% (general)</option>
                <option value="0.08">8% (frontera)</option>
                <option value="0">0% (tasa cero)</option>
                <option value="exento">Exento</option>
              </Select>
            </Field>
          </div>
        </div>
      )}
    </Card>
  );
}
