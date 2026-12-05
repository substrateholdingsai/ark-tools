/**
 * ARK LEDGER — Tool 21: Retención 2% Clínicas y Hospitales (Yucatán)
 * Art. 20-Bis a 20-Quinquies LGHY (D.O. 26-dic-2025)
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { ArrowLeft, AlertTriangle, CalendarClock, Download, Stethoscope } from 'lucide-react';
import { useExpediente } from '@/context/ExpedienteContext';
import { ExpedienteToolBanner } from '@/components/ExpedienteToolBanner';
import { ESTADOS } from '@/tools/isn/data/estados';
import { formatearMXN } from '@/tools/isn/lib/calcularISN';
import { Button, Card, Chip, Select } from '@/components/ds';
import { calcularRetencionClinicas, MENSAJE_SOLO_YUCATAN } from './lib/calcularRetencionClinicas';
import {
  descargarAafy30,
  descargarAafy31,
  descargarCotejoAafy,
  camposIdentidadFaltantes,
} from './lib/exportarAafyRetencion';
import type { RetencionClinicasInput, TipoPersonaRetencion } from './types';

interface RetencionClinicasProps {
  onBack?: () => void;
}

export function RetencionClinicas({ onBack }: RetencionClinicasProps) {
  const { activeClient } = useExpediente();

  const [estadoId, setEstadoId] = useState<string>('YUC');
  const [montoHonorarios, setMontoHonorarios] = useState<number>(10000);
  const [fechaPago, setFechaPago] = useState<string>('2026-03-15');
  const [folioConstancia, setFolioConstancia] = useState<string>('AAFY30-202603-001');

  const [retenedorNombre, setRetenedorNombre] = useState<string>(
    'Clínica Médica Peninsular S.A. de C.V.'
  );
  const [retenedorRfc, setRetenedorRfc] = useState<string>('CMP200101AB1');
  const [retenedorRec, setRetenedorRec] = useState<string>('REC-MID-2026');
  const [retenedorCiee, setRetenedorCiee] = useState<string>('');

  const [prestadorNombre, setPrestadorNombre] = useState<string>('Dr. Fernando Pech Várguez');
  const [prestadorRfc, setPrestadorRfc] = useState<string>('PEVF850412XYZ');
  const [prestadorRec, setPrestadorRec] = useState<string>('');
  const [prestadorDomicilio, setPrestadorDomicilio] = useState<string>(
    'Calle 60 #450, Centro, Mérida, Yuc.'
  );
  const [prestadorTipo, setPrestadorTipo] = useState<TipoPersonaRetencion>('fisica');
  const [calcError, setCalcError] = useState<string | null>(null);
  const [exportGuard, setExportGuard] = useState<{
    kind: 'aafy30' | 'aafy31' | 'cotejo';
    missing: string[];
  } | null>(null);

  useEffect(() => {
    if (activeClient) {
      setRetenedorNombre(activeClient.nombre);
      if (activeClient.rfc) setRetenedorRfc(activeClient.rfc);
      const meta = activeClient.metadata as Record<string, unknown> | undefined;
      if (typeof meta?.registro_estatal_aafy === 'string' && meta.registro_estatal_aafy) {
        setRetenedorRec(meta.registro_estatal_aafy);
      }
      if (typeof meta?.ciee === 'string' && meta.ciee) {
        setRetenedorCiee(meta.ciee);
      }
    }
  }, [activeClient]);

  const esYucatan = estadoId.trim().toUpperCase() === 'YUC';

  const input: RetencionClinicasInput = useMemo(
    () => ({
      estadoId,
      montoHonorarios,
      fechaPago,
      folioConstancia,
      retenedor: {
        nombre: retenedorNombre,
        rfc: retenedorRfc,
        rec: retenedorRec || undefined,
        ciee: retenedorCiee || undefined,
      },
      prestador: {
        nombre: prestadorNombre,
        rfc: prestadorRfc,
        rec: prestadorRec || undefined,
        domicilioFiscal: prestadorDomicilio || undefined,
        tipoPersona: prestadorTipo,
      },
    }),
    [
      estadoId,
      montoHonorarios,
      fechaPago,
      folioConstancia,
      retenedorNombre,
      retenedorRfc,
      retenedorRec,
      retenedorCiee,
      prestadorNombre,
      prestadorRfc,
      prestadorRec,
      prestadorDomicilio,
      prestadorTipo,
    ]
  );

  const resultado = useMemo(() => {
    if (!esYucatan) return null;
    setCalcError(null);
    try {
      return calcularRetencionClinicas(input);
    } catch (e) {
      setCalcError(e instanceof Error ? e.message : 'Error de cálculo');
      return null;
    }
  }, [esYucatan, input]);

  const baseCero = resultado ? resultado.base === 0 : false;

  const handleExportAafy30 = useCallback(() => {
    if (!resultado) return;
    const faltantes = camposIdentidadFaltantes(input);
    if (faltantes.length > 0) {
      setExportGuard({ kind: 'aafy30', missing: faltantes });
      return;
    }
    descargarAafy30(input, resultado);
  }, [input, resultado]);

  const handleExportAafy31 = useCallback(() => {
    if (!resultado) return;
    const faltantes = camposIdentidadFaltantes(input);
    if (faltantes.length > 0) {
      setExportGuard({ kind: 'aafy31', missing: faltantes });
      return;
    }
    descargarAafy31(input, resultado);
  }, [input, resultado]);

  const handleExportCotejo = useCallback(() => {
    if (!resultado) return;
    const faltantes = camposIdentidadFaltantes(input);
    if (faltantes.length > 0) {
      setExportGuard({ kind: 'cotejo', missing: faltantes });
      return;
    }
    descargarCotejoAafy(input, resultado);
  }, [input, resultado]);

  const confirmarExportacionGuardada = useCallback(() => {
    if (!exportGuard || !resultado) return;
    if (exportGuard.kind === 'aafy30' && !baseCero) descargarAafy30(input, resultado);
    else if (exportGuard.kind === 'aafy31') descargarAafy31(input, resultado);
    else if (exportGuard.kind === 'cotejo') descargarCotejoAafy(input, resultado);
    setExportGuard(null);
  }, [exportGuard, input, resultado, baseCero]);

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 md:px-10">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 font-sans text-sm font-semibold text-muted transition hover:text-ink"
        >
          <ArrowLeft size={14} strokeWidth={2.5} />
          Volver al dashboard
        </button>
      )}

      {exportGuard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setExportGuard(null)}
          />
          <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 shadow-2xl">
            <div className="mb-3 font-sans text-sm font-semibold text-ink">
              Datos de identidad incompletos
            </div>
            <p className="mb-4 text-sm leading-normal text-ink">
              No se puede exportar sin estos campos de identidad:{' '}
              <strong>{exportGuard.missing.join(', ')}</strong>.{' '}
              {exportGuard.missing.length > 0
                ? 'Confirma para exportar con los campos en blanco.'
                : ''}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button onClick={() => setExportGuard(null)} className="flex-1">
                Cancelar
              </Button>
              <Button onClick={confirmarExportacionGuardada} variant="primary" className="flex-1">
                Confirmar exportación
              </Button>
            </div>
          </div>
        </div>
      )}

      <header className="mb-6">
        <div className="mb-2 inline-flex items-center gap-2 font-sans text-xs font-semibold text-ink">
          <Stethoscope size={12} />
          Yucatán · Art. 20-Bis a 20-Quinquies LGHY
        </div>
        <h1 className="font-sans text-3xl font-bold text-ink md:text-4xl">
          Retención 2% Clínicas y Hospitales
        </h1>
        <p className="mt-3 max-w-[68ch] font-sans text-sm leading-relaxed text-muted">
          Determinación de la retención del 2% sobre honorarios médicos al momento del pago (Art.
          20-Bis LGHY, D.O. 26-dic-2025) y emisión de formatos oficiales AAFY-30 y AAFY-31.
        </p>
      </header>

      <div className="mb-6">
        <ExpedienteToolBanner
          toolId="retencion-clinicas"
          titulo={`Retención 2% Clínicas — ${retenedorNombre}`}
          inputs={input as unknown as Record<string, unknown>}
          outputs={
            (resultado ?? { blocked: MENSAJE_SOLO_YUCATAN }) as unknown as Record<string, unknown>
          }
        />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
        {/* Entradas */}
        <div className="min-w-0 space-y-6">
          <Card>
            <h2 className="mb-4 font-sans text-base font-semibold text-ink">
              1. Entidad, Honorarios y Fecha de Pago
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="retencion-entidad"
                  className="mb-1 block text-sm font-medium text-ink"
                >
                  Entidad Federativa
                </label>
                <Select
                  id="retencion-entidad"
                  value={estadoId}
                  onChange={(e) => setEstadoId(e.target.value)}
                >
                  {ESTADOS.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.nombre} ({est.id})
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Monto Honorarios (MXN)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={montoHonorarios}
                  onChange={(e) => setMontoHonorarios(Math.max(0, Number(e.target.value) || 0))}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-ink">Fecha de Pago</label>
                <input
                  type="date"
                  value={fechaPago}
                  onChange={(e) => setFechaPago(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Folio Constancia AAFY-30
                </label>
                <input
                  type="text"
                  value={folioConstancia}
                  onChange={(e) => setFolioConstancia(e.target.value.toUpperCase())}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>
            </div>

            {!esYucatan && (
              <div className="mt-4 flex items-center gap-2.5 rounded-md border border-ds-warning bg-surface p-3 text-xs font-semibold text-ink">
                <AlertTriangle size={16} className="shrink-0 text-ds-warning" />
                <span>{MENSAJE_SOLO_YUCATAN} — Selecciona Yucatán (YUC) para calcular.</span>
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-sans text-base font-semibold text-ink">
              2. Datos del Retenedor (Clínica / Hospital)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink">
                  Nombre o Razón Social
                </label>
                <input
                  type="text"
                  value={retenedorNombre}
                  onChange={(e) => setRetenedorNombre(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">RFC Retenedor</label>
                <input
                  type="text"
                  value={retenedorRfc}
                  onChange={(e) => setRetenedorRfc(e.target.value.toUpperCase())}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm uppercase text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">REC AAFY</label>
                <input
                  type="text"
                  value={retenedorRec}
                  onChange={(e) => setRetenedorRec(e.target.value.toUpperCase())}
                  placeholder="Ej. REC-MID-2026"
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm uppercase text-ink"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink">
                  CIEE (Opcional — clients.metadata.ciee)
                </label>
                <input
                  type="text"
                  value={retenedorCiee}
                  onChange={(e) => setRetenedorCiee(e.target.value.toUpperCase())}
                  placeholder="Clave de Identificación Electrónica Estatal"
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm uppercase text-ink"
                />
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-sans text-base font-semibold text-ink">
              3. Datos del Prestador (Médico / Sociedad)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-ink">
                  Nombre o Razón Social
                </label>
                <input
                  type="text"
                  value={prestadorNombre}
                  onChange={(e) => setPrestadorNombre(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">RFC Prestador</label>
                <input
                  type="text"
                  value={prestadorRfc}
                  onChange={(e) => setPrestadorRfc(e.target.value.toUpperCase())}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm uppercase text-ink"
                />
              </div>
              <div>
                <label
                  htmlFor="retencion-persona"
                  className="mb-1 block text-sm font-medium text-ink"
                >
                  Tipo de Persona
                </label>
                <Select
                  id="retencion-persona"
                  value={prestadorTipo}
                  onChange={(e) => setPrestadorTipo(e.target.value as TipoPersonaRetencion)}
                >
                  <option value="fisica">Persona Física</option>
                  <option value="moral">Persona Moral</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  REC Prestador (si tiene)
                </label>
                <input
                  type="text"
                  value={prestadorRec}
                  onChange={(e) => setPrestadorRec(e.target.value.toUpperCase())}
                  placeholder="Opcional si captura domicilio"
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm uppercase text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  Domicilio Fiscal (si no tiene REC)
                </label>
                <input
                  type="text"
                  value={prestadorDomicilio}
                  onChange={(e) => setPrestadorDomicilio(e.target.value)}
                  className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* Resultado y Alertas */}
        <div className="space-y-4 lg:sticky lg:top-[88px]">
          {calcError ? (
            <div className="rounded-lg border border-ds-error bg-surface p-6 text-center text-sm font-bold text-ds-error">
              {calcError}
            </div>
          ) : resultado ? (
            <Card>
              {baseCero && (
                <div className="mb-4 flex items-center gap-2 rounded-md border border-ds-warning bg-surface p-3 text-xs font-bold text-ink">
                  <AlertTriangle size={16} className="shrink-0 text-ds-warning" />
                  <span>Base $0 — no hay retención que calcular</span>
                </div>
              )}
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <div className="font-sans text-xs font-semibold text-muted">
                    Art. 20-Bis LGHY · Yucatán
                  </div>
                  <div className="mt-1 font-sans text-lg font-semibold text-ink">
                    Retención 2% al Pago
                  </div>
                </div>
                <Chip>2.0%</Chip>
              </div>

              <div className="my-4 border-t border-ds-hairline" />

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Base (Contraprestaciones)</span>
                  <span className="font-sans font-semibold">{formatearMXN(resultado.base)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Retención 2% (AAFY-30 / 31)</span>
                  <span className="font-sans font-bold text-ink">
                    −{formatearMXN(resultado.retencion2Pct)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Impuesto Ejercicio Prof. 3% (Ref.)</span>
                  <span className="font-sans text-muted">
                    {formatearMXN(resultado.impuestoEjercicioProfesional3Pct)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Límite Entero (Art. 20-Bis)</span>
                  <span className="font-sans font-bold text-ink">
                    {resultado.fechaLimiteEntero}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Límite Constancia (5 días)</span>
                  <span className="font-sans text-ink">{resultado.fechaLimiteConstancia}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Límite Pago 3% (Art. 16-20)</span>
                  <span className="font-sans text-muted">{resultado.fechaLimitePagoImpuesto}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Declaración trimestral (Art. 20-Quinquies)</span>
                  <span className="font-sans text-ink">
                    {resultado.trimestreInformativo.periodo} →{' '}
                    {resultado.trimestreInformativo.mesLimite}
                  </span>
                </div>
              </div>

              <div className="my-4 border-t border-ds-hairline" />

              <div className="py-2 text-center">
                <div className="mb-2 font-sans text-xs font-semibold text-muted">
                  Neto a pagar al prestador
                </div>
                <div className="font-sans text-3xl font-bold tabular-nums text-ink">
                  {formatearMXN(resultado.netoPagar)}
                </div>
              </div>

              <div className="my-4 border-t border-ds-hairline" />

              <div className="space-y-2.5">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleExportAafy30}
                  disabled={baseCero}
                >
                  <Download size={14} />
                  Descargar AAFY-30 (constancia){baseCero ? ' — bloqueada (base $0)' : ''}
                </Button>
                <Button fullWidth onClick={handleExportAafy31}>
                  <Download size={14} />
                  Descargar AAFY-31 (entero)
                </Button>
                <Button fullWidth onClick={handleExportCotejo}>
                  <Download size={13} />
                  CSV cotejo portal AAFY
                </Button>
              </div>
            </Card>
          ) : (
            <div className="rounded-lg border border-ds-warning bg-surface p-6 text-center text-sm font-bold text-ink">
              {MENSAJE_SOLO_YUCATAN}
            </div>
          )}

          {/* Recordatorios Regulatorios Art. 20-Bis a 20-Quinquies */}
          <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-4 text-xs leading-relaxed text-muted">
            <div className="mb-2 flex items-center gap-1.5 font-sans text-sm font-semibold text-ink">
              <CalendarClock size={13} />
              Alertas y Plazos AAFY 2026
            </div>
            <ul className="list-disc space-y-1 pl-4">
              <li>
                <strong>Entero mensual (Art. 20-Bis):</strong> Día 10 del mes siguiente (Enero 2026
                prorrogado al <strong>20-feb-2026</strong> por Acuerdo AAFY 12/2026 (III.1.5)).
              </li>
              <li>
                <strong>Constancia AAFY-30 (Art. 20-Ter):</strong> Dentro de los 5 días siguientes
                al pago (Art. 20-Ter LGHY). Acumulación mensual no confirmada en reglas oficiales.
              </li>
              <li>
                <strong>Informativa trimestral (Art. 20-Quinquies):</strong> 1er y 2do trimestre
                2026 acumulados en <strong>julio 2026</strong>.
              </li>
              <li>
                <strong>Responsabilidad solidaria (Art. 20-Quater):</strong> La clínica responde
                solidariamente si omite retener o enterar el 2%.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RetencionClinicas;
