import { useState } from 'react';
import { DollarSign, Calendar, Clock, HelpCircle, UserCheck } from 'lucide-react';
import { Button, Card, Checkbox, Select } from '@/components/ds';
import type { ParametrosModalidad40 } from '../types';
import { VALORES_OFICIALES_M40 } from '../lib/calcularModalidad40';
import {
  ALCANCE_ACUERDO_MODALIDAD40,
  CITACION_ACUERDO_MODALIDAD40,
  NOTA_ALCANCE_ACUERDO_MODALIDAD40,
  URL_ACUERDO_MODALIDAD40,
} from '../mensajes';

interface Props {
  params: ParametrosModalidad40;
  onChange: (params: ParametrosModalidad40) => void;
}

export function ParametrosModalidad40Card({ params, onChange }: Props) {
  const [showTooltip, setShowTooltip] = useState(false);

  const aplicarPreset = (
    ultimoSbc: number,
    sbcDeseado: number,
    semanas: number,
    meses: number,
    edad: number
  ) => {
    onChange({
      ...params,
      ultimoSbc,
      sbcDeseado,
      semanasPrevias: semanas,
      mesesAportacion: meses,
      edadJubilacion: edad,
    });
  };

  return (
    <Card className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
        <div>
          <span className="block font-sans text-xs font-semibold text-muted">
            Historial y proyección IMSS
          </span>
          <h2 className="mt-0.5 font-sans text-xl font-semibold text-ink">
            Parámetros del Asegurado
          </h2>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTooltip(!showTooltip)}
            className="flex h-10 w-10 items-center justify-center rounded-md border border-ds-border-input text-muted transition hover:border-ds-primary hover:text-ink"
            title="Fundamento Legal LSS Art. 218"
          >
            <HelpCircle size={16} />
          </button>
          {showTooltip && (
            <div className="absolute right-0 top-10 z-20 w-80 max-w-[80vw] rounded-md border border-ds-hairline bg-surface p-4 text-xs leading-relaxed text-muted shadow-xl">
              <strong className="block font-bold text-ink">{CITACION_ACUERDO_MODALIDAD40}</strong>
              <span className="mt-2 block">{ALCANCE_ACUERDO_MODALIDAD40}</span>
              <span className="mt-2 block">{NOTA_ALCANCE_ACUERDO_MODALIDAD40}</span>
              <a
                href={URL_ACUERDO_MODALIDAD40}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block font-bold text-ink underline"
              >
                Consultar publicación oficial en SIDOF
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Inputs Principales */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Último SBC */}
        <div>
          <label className="block text-sm font-medium text-ink">
            Último SBC al causar baja ($ MXN diario) *
          </label>
          <div className="relative mt-1.5">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted">
              <DollarSign size={16} />
            </span>
            <input
              type="number"
              min={VALORES_OFICIALES_M40.SMG_DIARIO}
              max={VALORES_OFICIALES_M40.TOPE_25_UMA}
              step="0.01"
              value={params.ultimoSbc || ''}
              onChange={(e) =>
                onChange({ ...params, ultimoSbc: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-10 pr-4 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
              placeholder="Ej. 650.00"
            />
          </div>
          <span className="mt-1 block text-xs text-muted">
            Mínimo: ${VALORES_OFICIALES_M40.SMG_DIARIO.toFixed(2)} MXN (SMG 2026)
          </span>
        </div>

        {/* SBC Deseado */}
        <div>
          <label className="block text-sm font-medium text-ink">
            SBC deseado en Modalidad 40 ($ MXN) *
          </label>
          <div className="relative mt-1.5">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted">
              <DollarSign size={16} />
            </span>
            <input
              type="number"
              min={VALORES_OFICIALES_M40.SMG_DIARIO}
              max={VALORES_OFICIALES_M40.TOPE_25_UMA}
              step="0.01"
              value={params.sbcDeseado || ''}
              onChange={(e) =>
                onChange({ ...params, sbcDeseado: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-10 pr-4 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
              placeholder="Ej. 2932.75"
            />
          </div>
          <span className="mt-1 block text-xs text-muted">
            Tope 25 UMAs: ${VALORES_OFICIALES_M40.TOPE_25_UMA.toFixed(2)} MXN
          </span>
        </div>

        {/* Semanas Previas */}
        <div>
          <label className="block text-sm font-medium text-ink">Semanas Cotizadas Previas *</label>
          <div className="relative mt-1.5">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted">
              <Clock size={16} />
            </span>
            <input
              type="number"
              min={500}
              max={2500}
              step="1"
              value={params.semanasPrevias || ''}
              onChange={(e) =>
                onChange({
                  ...params,
                  semanasPrevias: Math.max(0, parseInt(e.target.value, 10) || 0),
                })
              }
              className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-10 pr-4 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
              placeholder="Ej. 1250"
            />
          </div>
          <span className="mt-1 block text-xs text-muted">
            Mínimo 500 semanas reconocidas para Ley 73
          </span>
        </div>

        {/* Meses a Aportar */}
        <div>
          <label htmlFor="m40-meses" className="block text-sm font-medium text-ink">
            Meses a Cotizar en Modalidad 40 *
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted">
              <Calendar size={16} />
            </span>
            <Select
              id="m40-meses"
              value={params.mesesAportacion}
              onChange={(e) =>
                onChange({ ...params, mesesAportacion: parseInt(e.target.value, 10) || 12 })
              }
              className="pl-10"
            >
              <option value={12}>12 Meses (1 Año · ~52 Semanas)</option>
              <option value={24}>24 Meses (2 Años · ~104 Semanas)</option>
              <option value={36}>36 Meses (3 Años · ~156 Semanas)</option>
              <option value={48}>48 Meses (4 Años · ~208 Semanas)</option>
              <option value={60}>60 Meses (5 Años · 250 Semanas Completas)</option>
            </Select>
          </div>
          <span className="mt-1 block text-xs text-muted">
            El promedio de pensión toma las últimas 250 semanas
          </span>
        </div>

        {/* Edad de Retiro */}
        <div>
          <label htmlFor="m40-edad" className="block text-sm font-medium text-ink">
            Edad Proyectada de Jubilación *
          </label>
          <Select
            id="m40-edad"
            value={params.edadJubilacion}
            onChange={(e) =>
              onChange({ ...params, edadJubilacion: parseInt(e.target.value, 10) || 65 })
            }
            className="mt-1.5"
          >
            <option value={60}>60 Años (75% de Cuantía)</option>
            <option value={61}>61 Años (80% de Cuantía)</option>
            <option value={62}>62 Años (85% de Cuantía)</option>
            <option value={63}>63 Años (90% de Cuantía)</option>
            <option value={64}>64 Años (95% de Cuantía)</option>
            <option value={65}>65 Años o más (100% de Cuantía Plena)</option>
          </Select>
        </div>

        {/* Asignación Familiar */}
        <div className="flex flex-col justify-center pt-2">
          <Checkbox
            checked={params.asignacionFamiliar}
            onChange={(e) => onChange({ ...params, asignacionFamiliar: e.target.checked })}
            className="rounded-md border border-ds-hairline bg-ds-canvas p-3"
            label={
              <span className="flex items-center gap-2">
                <UserCheck size={16} className="text-ds-primary" />
                <span>Asignación Familiar / Soledad (+15% Art. 164)</span>
              </span>
            }
          />
          <span className="mt-1 block text-xs text-muted">
            Aplica 15% por cónyuge/concubina o ayuda asistencial por soledad
          </span>
        </div>
      </div>

      {/* Accesos Rápidos */}
      <div className="border-t border-ds-hairline pt-4">
        <span className="mb-2 block text-xs font-semibold text-muted">
          Escenarios Típicos de Despacho:
        </span>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => aplicarPreset(500, 2932.75, 1200, 36, 65)}>
            Baja $500 · 3 Años M40 · 65 Años
          </Button>
          <Button onClick={() => aplicarPreset(1200, 2932.75, 1500, 60, 65)}>
            Baja $1,200 · 5 Años M40 (250 Semanas)
          </Button>
          <Button onClick={() => aplicarPreset(350, 2932.75, 900, 24, 60)}>
            Salario Mínimo · Retiro a los 60 (75%)
          </Button>
        </div>
      </div>
    </Card>
  );
}
