/**
 * ARK LEDGER — Simulador de Modalidad 40 (Herramienta #19)
 *
 * Módulo para la proyección actuarial de pensión bajo el Régimen 1973 de la LSS
 * y el límite temporal aplicado por el Acuerdo ACDO.AS2.HCT.101026/302.P.DG (DOF 21/10/2026).
 *
 * Características:
 * - Proyección del límite aplicado: SBC previo + hasta 1 UMA diaria (máx 25 UMAs).
 * - Proyección de inversión acumulada con la cuota vigente a la fecha (catálogo por fecha).
 * - Estimación de pensión Ley 73 con cuantía básica, incrementos anuales, edad, asignaciones y factor Fox.
 * - Análisis de retorno de inversión (ROI) vs. no aportar en Modalidad 40.
 * - Expediente Único D1 y emisión de una proyección con folio determinista y QR de referencia.
 */

import { useState, useMemo, useEffect } from 'react';
import { ArrowLeft, Sparkles, ShieldAlert } from 'lucide-react';
import { Chip } from '@/components/ds';
import { useExpediente } from '@/context/ExpedienteContext';
import { ExpedienteToolBanner } from '@/components/ExpedienteToolBanner';
import {
  ParametrosModalidad40Card,
  ComparativaLimitesCard,
  ResultadoPensionCard,
  CedulaModalidad40Modal,
} from './components';
import {
  evaluarLimitesModalidad40,
  calcularInversionModalidad40,
  calcularPensionLey73,
  analizarRoi,
  generarSelloSha256,
  validarParametrosModalidad40,
} from './lib/calcularModalidad40';
import { ADVERTENCIAS_MODALIDAD40, advertenciaSemanasMinimasModalidad40 } from './mensajes';
import type { ParametrosModalidad40, ResultadoModalidad40 } from './types';

interface Modalidad40Props {
  onBack?: () => void;
}

const PARAMETROS_INICIALES: ParametrosModalidad40 = {
  ultimoSbc: 650,
  sbcDeseado: 2932.75, // Intentará el tope histórico de 25 UMAs
  semanasPrevias: 1250,
  mesesAportacion: 36, // 3 años
  edadJubilacion: 65,
  asignacionFamiliar: true,
};

export function Modalidad40({ onBack }: Modalidad40Props) {
  const { activeClient } = useExpediente();
  const [params, setParams] = useState<ParametrosModalidad40>(PARAMETROS_INICIALES);
  const [showCedulaModal, setShowCedulaModal] = useState<boolean>(false);
  const [selloHash, setSelloHash] = useState<string>('');
  const [errorParametros, setErrorParametros] = useState('');

  const actualizarParametros = (siguientes: ParametrosModalidad40) => {
    const validacion = validarParametrosModalidad40(siguientes);
    if (!validacion.ok) {
      setErrorParametros(`${validacion.error} La proyección conserva los últimos valores válidos.`);
      return;
    }
    setErrorParametros('');
    setParams(validacion.valor);
  };

  // 1. Evaluación de límites del nuevo acuerdo DOF 21/10/2026
  const limites = useMemo(() => {
    return evaluarLimitesModalidad40(params.ultimoSbc, params.sbcDeseado);
  }, [params.ultimoSbc, params.sbcDeseado]);

  // 2. Inversión mensual y total proyectada
  const inversion = useMemo(() => {
    return calcularInversionModalidad40(limites.sbcEfectivo, params.mesesAportacion);
  }, [limites.sbcEfectivo, params.mesesAportacion]);

  const tasaCuotaVigente = inversion.tasaCuotaPct;

  // 3. Proyección actuarial de Pensión Ley 73
  const pension = useMemo(() => {
    return calcularPensionLey73(
      params.ultimoSbc,
      limites.sbcEfectivo,
      params.semanasPrevias,
      params.mesesAportacion,
      params.edadJubilacion,
      params.asignacionFamiliar
    );
  }, [
    params.ultimoSbc,
    limites.sbcEfectivo,
    params.semanasPrevias,
    params.mesesAportacion,
    params.edadJubilacion,
    params.asignacionFamiliar,
  ]);

  // 4. Retorno de inversión (ROI)
  const roi = useMemo(() => {
    return analizarRoi(
      pension.pensionMensualEstimada,
      params.ultimoSbc,
      params.semanasPrevias,
      params.edadJubilacion,
      params.asignacionFamiliar,
      inversion.inversionTotal
    );
  }, [
    pension.pensionMensualEstimada,
    params.ultimoSbc,
    params.semanasPrevias,
    params.edadJubilacion,
    params.asignacionFamiliar,
    inversion.inversionTotal,
  ]);

  const advertencias = useMemo(
    () => [
      ...ADVERTENCIAS_MODALIDAD40,
      ...(pension.semanasTotales < 500
        ? [advertenciaSemanasMinimasModalidad40(pension.semanasTotales)]
        : []),
    ],
    [pension.semanasTotales]
  );

  // Generación asíncrona del folio determinista
  useEffect(() => {
    let cancel = false;
    const payload = {
      params,
      sbcEfectivo: limites.sbcEfectivo,
      pensionEstimada: pension.pensionMensualEstimada,
      inversionTotal: inversion.inversionTotal,
      mesesRoi: roi.mesesRecuperacionRoi,
      advertencias,
    };
    void generarSelloSha256(payload).then((h) => {
      if (!cancel) setSelloHash(h);
    });
    return () => {
      cancel = true;
    };
  }, [
    params,
    limites.sbcEfectivo,
    pension.pensionMensualEstimada,
    inversion.inversionTotal,
    roi.mesesRecuperacionRoi,
    advertencias,
  ]);

  const resultadoCompleto: ResultadoModalidad40 = useMemo(() => {
    return {
      parametros: params,
      limites,
      inversion,
      pension,
      roi,
      advertencias,
      selloSha256: selloHash,
      fechaCalculoIso: new Date().toISOString(),
    };
  }, [params, limites, inversion, pension, roi, advertencias, selloHash]);

  const inputsActuales = useMemo(() => {
    return params as unknown as Record<string, unknown>;
  }, [params]);

  const outputsActuales = useMemo(() => {
    return {
      limites,
      cuotaMensual: inversion.cuotaMensual,
      inversionTotal: inversion.inversionTotal,
      pensionMensualEstimada: pension.pensionMensualEstimada,
      roiMeses: roi.mesesRecuperacionRoi,
      advertencias,
      folioIntegridad: selloHash,
    };
  }, [limites, inversion, pension, roi, advertencias, selloHash]);

  const nombreAsegurado = activeClient?.nombre || 'Asegurado Proyectado';
  const nssAsegurado = activeClient?.rfc || '0000-00-0000';

  return (
    <div className="animate-fadeIn mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Encabezado y Navegación */}
      <div className="flex flex-col gap-4 border-b border-ds-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex h-10 w-10 items-center justify-center rounded-md border border-ds-border-input bg-surface text-muted transition hover:border-ds-primary hover:text-ink"
              title="Volver al Catálogo"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-sans text-xs font-semibold text-muted">
                Herramienta #19 · Fiscal & Nómina
              </span>
              <Chip className="gap-1">
                <ShieldAlert className="h-3 w-3" /> Acuerdo DOF 21/10/2026
              </Chip>
            </div>
            <h1 className="mt-1 font-sans text-2xl font-bold text-ink sm:text-4xl">
              Simulador de Modalidad 40 (Criterio DOF 2026)
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 font-sans text-sm text-muted">
          <Sparkles className="h-4 w-4 flex-shrink-0 text-ds-primary" />
          <span>
            Medida temporal: SBC previo + 1 UMA · Cuota {tasaCuotaVigente}% · Proyección Ley 73
          </span>
        </div>
      </div>

      {/* Expediente Único (Cloudflare D1) */}
      <ExpedienteToolBanner
        toolId="modalidad40"
        titulo={`Modalidad 40 Ley 73 — Pensión Proyectada $${pension.pensionMensualEstimada.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN`}
        inputs={inputsActuales}
        outputs={outputsActuales}
      />

      {/* Grid Principal: Parámetros a la izquierda + Límites y Resultados a la derecha */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Columna Izquierda: Parámetros del Asegurado (5 de 12) */}
        <div className="space-y-6 lg:col-span-5">
          <ParametrosModalidad40Card params={params} onChange={actualizarParametros} />
          {errorParametros && (
            <p
              role="alert"
              className="rounded-md border border-ds-error bg-surface px-4 py-3 text-sm text-ds-error"
            >
              {errorParametros}
            </p>
          )}
        </div>

        {/* Columna Derecha: Comparativa de Límites DOF y Resultado (7 de 12) */}
        <div className="space-y-6 lg:col-span-7">
          <ComparativaLimitesCard
            limites={limites}
            ultimoSbc={params.ultimoSbc}
            sbcDeseado={params.sbcDeseado}
          />

          <ResultadoPensionCard
            resultado={resultadoCompleto}
            nombreAsegurado={nombreAsegurado}
            nssAsegurado={nssAsegurado}
            onVerCedula={() => setShowCedulaModal(true)}
          />
        </div>
      </div>

      {/* Modal de Cédula Oficial Imprimible (Carta / QR) */}
      <CedulaModalidad40Modal
        isOpen={showCedulaModal}
        onClose={() => setShowCedulaModal(false)}
        resultado={resultadoCompleto}
        nombreAsegurado={nombreAsegurado}
        nssAsegurado={nssAsegurado}
      />
    </div>
  );
}

export default Modalidad40;
