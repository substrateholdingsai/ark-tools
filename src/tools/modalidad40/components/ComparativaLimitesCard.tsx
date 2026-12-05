import { AlertTriangle, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { Card, Chip } from '@/components/ds';
import type { LimitesModalidad40 } from '../types';
import {
  CITACION_ACUERDO_MODALIDAD40,
  NOTA_ALCANCE_ACUERDO_MODALIDAD40,
  URL_ACUERDO_MODALIDAD40,
} from '../mensajes';

interface Props {
  limites: LimitesModalidad40;
  ultimoSbc: number;
  sbcDeseado: number;
}

export function ComparativaLimitesCard({ limites, ultimoSbc, sbcDeseado }: Props) {
  const { umaDiaria, topeHistorico25Umas, limitePermitidoDof2026, sbcEfectivo, excedeLimiteDof } =
    limites;

  return (
    <Card className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ds-hairline pb-3">
        <div>
          <span className="block font-sans text-xs font-semibold text-muted">
            Auditoría de criterio normativo
          </span>
          <h2 className="mt-0.5 font-sans text-xl font-semibold text-ink">
            Límite aplicado · Acuerdo DOF 21/10/2026
          </h2>
        </div>
        <Chip className={`gap-1.5 ${excedeLimiteDof ? 'text-ds-warning' : 'text-ds-success'}`}>
          {excedeLimiteDof ? (
            <>
              <AlertTriangle size={14} /> Supera límite aplicado
            </>
          ) : (
            <>
              <CheckCircle2 size={14} /> Dentro del límite aplicado
            </>
          )}
        </Chip>
      </div>

      {/* Banner Explicativo del Acuerdo */}
      {excedeLimiteDof && (
        <div className="rounded-md border border-ds-warning bg-surface p-4 text-xs leading-relaxed text-ink">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 shrink-0 text-ds-warning" size={18} />
            <div>
              <strong className="font-bold">
                Proyección — medida temporal del Acuerdo ACDO.AS2.HCT.101026/302.P.DG:
              </strong>{' '}
              El SBC deseado (${sbcDeseado.toFixed(2)} MXN) supera el límite que el simulador aplica
              para nuevas incorporaciones conforme al Punto Cuarto, publicado el 21 de octubre de
              2026. El modelo lo acota a tu último SBC (${ultimoSbc.toFixed(2)}) más 1 UMA diaria ($
              {umaDiaria.toFixed(2)}), con límite aplicado de{' '}
              <span className="font-sans font-bold underline">
                ${limitePermitidoDof2026.toFixed(2)} MXN/día
              </span>
              . Este resultado no determina por sí solo la admisibilidad de un caso individual.
            </div>
          </div>
        </div>
      )}

      {/* Tarjetas Comparativas de 3 Columnas */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Col 1: Último SBC */}
        <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
          <span className="block text-xs font-semibold text-muted">1. Salario Base Previo</span>
          <div className="mt-1 font-sans text-lg font-bold text-ink">
            ${ultimoSbc.toFixed(2)} <span className="text-xs font-normal text-muted">MXN/día</span>
          </div>
          <span className="mt-1 block text-xs text-muted">Último registro patronal</span>
        </div>

        {/* Col 2: Nuevo Límite Legal */}
        <div
          className={`rounded-md border bg-surface p-3.5 ${
            excedeLimiteDof ? 'border-ds-warning' : 'border-ds-success'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="block text-xs font-semibold text-ink">2. Límite aplicado 2026</span>
            <span className="font-sans text-xs font-semibold text-ds-primary">+1 UMA</span>
          </div>
          <div className="mt-1 font-sans text-lg font-bold text-ink">
            ${limitePermitidoDof2026.toFixed(2)}{' '}
            <span className="text-xs font-normal text-muted">MXN/día</span>
          </div>
          <span className="mt-1 block text-xs text-muted">SBC Previo + 1 UMA ($117.31)</span>
        </div>

        {/* Col 3: Tope Absoluto 25 UMAs */}
        <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3.5 opacity-80">
          <span className="block text-xs font-semibold text-muted">
            3. Tope Histórico (25 UMAs)
          </span>
          <div className="mt-1 font-sans text-lg font-bold text-muted line-through">
            ${topeHistorico25Umas.toFixed(2)} <span className="text-xs font-normal">MXN</span>
          </div>
          <span className="mt-1 block text-xs font-medium text-ds-warning">
            Restringido salvo salarios altos previos
          </span>
        </div>
      </div>

      {/* Barra de Progresión Visual del Salario */}
      <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-ink">
          <span>SBC Efectivo Aplicado:</span>
          <span className="font-sans font-bold text-ink">
            ${sbcEfectivo.toFixed(2)} MXN diarios
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-ds-hairline">
          <div
            className="h-full rounded-full bg-ds-primary transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(5, (sbcEfectivo / topeHistorico25Umas) * 100))}%`,
            }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-1 font-sans text-xs text-muted">
          <span>Min: ${limites.salarioMinimo.toFixed(2)}</span>
          <span className="flex items-center gap-1 font-bold text-ink">
            SBC Calculado: ${sbcEfectivo.toFixed(2)} <ArrowRight size={10} />
          </span>
          <span>Tope: ${topeHistorico25Umas.toFixed(2)}</span>
        </div>
      </div>

      {/* Nota técnica */}
      <div className="flex items-center gap-2 text-xs text-muted">
        <Info size={14} className="shrink-0 text-ds-primary" />
        <span>
          {limites.mensajeCriterio} {CITACION_ACUERDO_MODALIDAD40}{' '}
          {NOTA_ALCANCE_ACUERDO_MODALIDAD40}{' '}
          <a href={URL_ACUERDO_MODALIDAD40} target="_blank" rel="noreferrer" className="underline">
            Fuente SIDOF
          </a>
        </span>
      </div>
    </Card>
  );
}
