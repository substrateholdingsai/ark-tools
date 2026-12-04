/**
 * ARK LEDGER — Calculadora de Actualización y Recargos Fiscales (Herramienta #18)
 *
 * Módulo nativo en la nube para el cálculo exacto y determinista de:
 * - Efecto Inflacionario (INPC) conforme al Art. 17-A del Código Fiscal de la Federación (CFF)
 * - Recargos por mora en concepto de indemnización conforme al Art. 21 del CFF y Ley de Ingresos de la Federación (LIF)
 * - Papel de trabajo auditable con desglose mes a mes, Folio de Integridad y Cédula Oficial
 *   (exportación CSV con BOM UTF-8 y resumen para WhatsApp)
 */

import { useState, useMemo } from 'react';
import { ArrowLeft, Sparkles, Scale } from 'lucide-react';
import { Button, Chip } from '@/components/ds';
import { useExpediente } from '@/context/ExpedienteContext';
import { ExpedienteToolBanner } from '@/components/ExpedienteToolBanner';
import {
  ParametrosRecargosCard,
  DesgloseActualizacionTable,
  ResultadoRecargosCard,
  CedulaRecargosModal,
} from './components';
import { calcularRecargosYActualizacion } from './lib/calcularRecargos';
import type { EntradaRecargos, ResultadoRecargos } from './types';
import { TASA_RECARGOS_MORA_PCT } from './data/constantes';
import { currentBrand, type BrandConfig } from '@/config/brand';

interface CalculadoraRecargosProps {
  onBack?: () => void;
  brand?: BrandConfig;
}

function crearEntradaInicial(brand: BrandConfig): EntradaRecargos {
  return {
    importeHistorico: 45000,
    fechaVencimiento: '2024-05-17',
    fechaPago: '2024-09-20',
    tasaRecargosMensual: TASA_RECARGOS_MORA_PCT,
    tipoRecargo: brand.id === 'canaco_merida' ? 'estatal_yucatan' : 'federal',
  };
}

export function CalculadoraRecargos({ onBack, brand = currentBrand }: CalculadoraRecargosProps) {
  const { activeClient } = useExpediente();
  const [entrada, setEntrada] = useState<EntradaRecargos>(() => crearEntradaInicial(brand));
  const [showCedulaModal, setShowCedulaModal] = useState<boolean>(false);
  const tipoRecargo = entrada.tipoRecargo ?? 'federal';

  // Cálculo en tiempo real reactivo y determinista
  const resultado: ResultadoRecargos = useMemo(() => {
    return calcularRecargosYActualizacion(entrada, tipoRecargo);
  }, [entrada, tipoRecargo]);

  const inputsActuales = useMemo(() => {
    return entrada as unknown as Record<string, unknown>;
  }, [entrada]);

  const outputsActuales = useMemo(() => {
    return resultado as unknown as Record<string, unknown>;
  }, [resultado]);

  const nombreCliente = activeClient?.nombre || 'Contribuyente General';
  const rfcCliente = activeClient?.rfc || 'XAXX010101000';

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Encabezado y Navegación */}
      <div className="flex flex-col gap-4 border-b border-ds-hairline pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button onClick={onBack} className="h-10 w-10 px-0" title="Volver al Catálogo">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-sans text-xs font-medium text-muted">
                HERRAMIENTA #18 · MOTOR FISCAL CLOUD
              </span>
              <Chip className="text-ds-success">
                <Scale className="h-3 w-3" />
                {tipoRecargo === 'estatal_yucatan'
                  ? 'LEY DE INGRESOS YUCATÁN 2026'
                  : 'CFF ARTS. 17-A Y 21'}
              </Chip>
            </div>
            <h1 className="mt-1 font-sans text-2xl font-semibold text-ink sm:text-4xl">
              Calculadora de Actualización y Recargos Fiscales
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 font-sans text-xs text-muted">
          <Sparkles className="h-4 w-4 flex-shrink-0 text-ds-primary" />
          <span>
            {tipoRecargo === 'estatal_yucatan'
              ? 'INPC Oficial DOF · Ley de Ingresos Yucatán 2026 · Decreto 140/2025'
              : `INPC Oficial DOF · Tasa LIF ${TASA_RECARGOS_MORA_PCT}% Mensual · Cero Mantenimiento`}
          </span>
        </div>
      </div>

      {/* Sello Digital & Expediente Único (Cloudflare D1) */}
      <ExpedienteToolBanner
        toolId="recargos"
        titulo={`Actualización y Recargos Fiscales — ${entrada.fechaVencimiento} a ${entrada.fechaPago}`}
        inputs={inputsActuales}
        outputs={outputsActuales}
      />

      {/* Grid Principal: Formulario a la izquierda + Resultados y Desglose a la derecha */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Columna Izquierda: Parámetros de Entrada (5 de 12) */}
        <div className="space-y-6 lg:col-span-5">
          <ParametrosRecargosCard entrada={entrada} onChange={setEntrada} brand={brand} />
        </div>

        {/* Columna Derecha: Resultado Liquidación y Cédula Analítica (7 de 12) */}
        <div className="space-y-6 lg:col-span-7">
          <ResultadoRecargosCard
            resultado={resultado}
            clienteNombre={nombreCliente}
            clienteRfc={rfcCliente}
            onVerCedula={() => setShowCedulaModal(true)}
          />

          <DesgloseActualizacionTable resultado={resultado} />
        </div>
      </div>

      {/* Modal de Cédula Oficial Imprimible (Folio de Integridad) */}
      <CedulaRecargosModal
        isOpen={showCedulaModal}
        onClose={() => setShowCedulaModal(false)}
        resultado={resultado}
        clienteNombre={nombreCliente}
        clienteRfc={rfcCliente}
      />
    </div>
  );
}

export default CalculadoraRecargos;
