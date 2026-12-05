/**
 * ARK LEDGER — Monitor de Actividades Vulnerables LFPIORPI (Herramienta #17)
 *
 * Módulo de Compliance y Prevención de Lavado de Dinero:
 * 1. Ingesta local de sábanas de cobranza (Zero-Data-Leak).
 * 2. Evaluación determinista contra umbrales oficiales en UMA 2026.
 * 3. Regla legal de acumulación móvil de 6 meses por cliente (LFPIORPI Art. 17).
 * 4. Semáforo preventivo (Verde / Identificación / Aviso SAT-UIF).
 * 5. Sellado criptográfico SHA-256 e integración con Expediente Único.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  UploadCloud,
  FileSpreadsheet,
  Sparkles,
  ArrowDownToLine,
  ShieldCheck,
  FolderKanban,
  Check,
  AlertTriangle,
  Printer,
  Trash2,
} from 'lucide-react';
import { Button, Chip } from '@/components/ds';
import { useExpediente } from '@/context/ExpedienteContext';
import { useOptionalAuth } from '@/context/AuthContext';
import { PapelDeTrabajoModal } from '@/components/PapelDeTrabajoModal';
import type { ExpedienteRecord } from '@/lib/apiClient';

import type { OperacionCobranza, FraccionLFPIORPI, EvaluacionLFPIORPI } from './types';
import {
  evaluarOperacionesLFPIORPI,
  obtenerUmaDiariaVigente,
} from './lib/evaluadorActividadesVulnerables';
import { parsearPlantillaCobranza, generarPlantillaEjemploCobranzaCSV } from './lib/parserCobranza';
import { PanelFiltrosVulnerables } from './components/PanelFiltrosVulnerables';
import { ResumenAuditoriaDome } from './components/ResumenAuditoriaDome';
import { TablaMonitorLFPIORPI } from './components/TablaMonitorLFPIORPI';

interface MonitorLFPIORPIProps {
  onBack?: () => void;
}

export function MonitorLFPIORPI({ onBack }: MonitorLFPIORPIProps) {
  const { activeClient, saveCalculoExpediente } = useExpediente();
  const auth = useOptionalAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fraccion, setFraccion] = useState<FraccionLFPIORPI>('FRACCION_XV');
  const [operaciones, setOperaciones] = useState<OperacionCobranza[]>([]);
  const [evaluacion, setEvaluacion] = useState<EvaluacionLFPIORPI | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [advertencias, setAdvertencias] = useState<string[]>([]);
  const [errores, setErrores] = useState<string[]>([]);

  // Estado de archivado en Expediente Único
  const [isArchiving, setIsArchiving] = useState(false);
  const [archivedRecord, setArchivedRecord] = useState<ExpedienteRecord | null>(null);
  const [showPapelModal, setShowPapelModal] = useState(false);

  const umaDiaria = obtenerUmaDiariaVigente();

  // Re-evaluar automáticamente si cambia la fracción seleccionada o la lista de operaciones
  useEffect(() => {
    let cancelado = false;
    async function reevaluar() {
      if (operaciones.length === 0) {
        setEvaluacion(null);
        return;
      }
      setIsProcessing(true);
      try {
        const res = await evaluarOperacionesLFPIORPI(operaciones, fraccion, umaDiaria);
        if (!cancelado) {
          setEvaluacion(res);
        }
      } catch (err) {
        console.error('Error al evaluar operaciones LFPIORPI:', err);
      } finally {
        if (!cancelado) {
          setIsProcessing(false);
        }
      }
    }
    void reevaluar();
    return () => {
      cancelado = true;
    };
  }, [operaciones, fraccion, umaDiaria]);

  // Manejador de carga de archivo (CSV / TSV)
  const handleProcesarArchivo = (contenidoTexto: string) => {
    setErrores([]);
    setAdvertencias([]);
    const res = parsearPlantillaCobranza(contenidoTexto);

    if (!res.esValido) {
      setErrores(res.errores);
      setAdvertencias(res.advertencias);
      return;
    }

    setOperaciones(res.operacionesValidas);
    setAdvertencias(res.advertencias);
    setArchivedRecord(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result;
      if (typeof text === 'string') {
        handleProcesarArchivo(text);
      }
    };
    reader.readAsText(file);
    // Limpiar input para permitir recargar el mismo archivo
    e.target.value = '';
  };

  // Cargar ejemplo precargado con casos representativos
  const handleCargarEjemplo = () => {
    const csv = generarPlantillaEjemploCobranzaCSV();
    handleProcesarArchivo(csv);
  };

  // Descargar plantilla CSV oficial
  const handleDescargarPlantilla = () => {
    const csv = generarPlantillaEjemploCobranzaCSV();
    const blob = new Blob([new Uint8Array([0xef, 0xbb, 0xbf]), csv], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Plantilla_Cobranza_LFPIORPI_ARK.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Archivar cálculo y emitir sello SHA-256 en D1 / Expediente
  const handleArchivarEnExpediente = async () => {
    if (!evaluacion || !activeClient) return;
    setIsArchiving(true);
    try {
      const inputs = {
        fraccion,
        actividad: evaluacion.resumen.actividadVulnerable,
        umaDiaria,
        totalOperaciones: operaciones.length,
      };
      const outputs = {
        resumen: evaluacion.resumen,
        clientes: evaluacion.clientes,
      };

      const titulo = `Auditoría Antilavado LFPIORPI — ${evaluacion.resumen.actividadVulnerable}`;
      const res = await saveCalculoExpediente('monitor-lfpiorpi', titulo, inputs, outputs, true);
      if (res?.expediente) {
        setArchivedRecord(res.expediente);
      }
    } catch (err) {
      console.error('Error archivando dictamen LFPIORPI:', err);
    } finally {
      setIsArchiving(false);
    }
  };

  const handleLimpiarDatos = () => {
    setOperaciones([]);
    setEvaluacion(null);
    setAdvertencias([]);
    setErrores([]);
    setArchivedRecord(null);
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-6 py-10 font-inter text-ink md:px-10">
      {/* ═══ ENCABEZADO Y ACCIONES PRINCIPALES ═══ */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <Button onClick={onBack} className="h-10 w-10 px-0" title="Volver al dashboard">
              <ArrowLeft size={18} />
            </Button>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-playfair text-2xl font-black tracking-tight text-ink sm:text-3xl">
                Monitor de Actividades Vulnerables LFPIORPI
              </h1>
              <Chip>HERRAMIENTA #17 · COMPLIANCE</Chip>
            </div>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Motor determinista contra topes en UMA 2026 con regla de acumulación móvil de 6 meses
              (Art. 17 LFPIORPI).
            </p>
          </div>
        </div>

        {/* Acciones de Plantilla */}
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handleDescargarPlantilla}>
            <ArrowDownToLine size={14} className="text-ds-primary" />
            Descargar Plantilla CSV
          </Button>
          <Button
            variant={evaluacion ? 'secondary' : 'primary'}
            disabled={isProcessing}
            onClick={handleCargarEjemplo}
          >
            <Sparkles size={14} className={evaluacion ? 'text-ds-primary' : undefined} />
            Cargar Muestra 1-Click
          </Button>
        </div>
      </div>

      {/* ═══ CONFIGURACIÓN Y SELECTOR DE FRACCIÓN ═══ */}
      <PanelFiltrosVulnerables
        fraccionSeleccionada={fraccion}
        onCambiarFraccion={setFraccion}
        umaDiaria={umaDiaria}
      />

      {/* ═══ ZONA DE INGESTA / DRAG & DROP ═══ */}
      {operaciones.length === 0 && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
              const text = evt.target?.result;
              if (typeof text === 'string') handleProcesarArchivo(text);
            };
            reader.readAsText(file);
          }}
          className="relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-ds-hairline bg-ds-canvas p-10 text-center transition-colors hover:border-ds-primary"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-ds-hairline bg-surface text-ds-primary">
            <UploadCloud size={32} />
          </div>
          <h3 className="mt-4 font-playfair text-xl font-bold text-ink">
            Cargar Sábana de Cobranza Mensual o Histórica
          </h3>
          <p className="mt-1 max-w-md text-xs text-muted">
            Arrastra tu archivo CSV o haz clic para seleccionarlo. Procesamiento 100% local en tu
            navegador sin filtración de datos financieros (Zero-Data-Leak).
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt,.tsv"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={() => fileInputRef.current?.click()}>
              <FileSpreadsheet size={15} className="mr-2" />
              Seleccionar Archivo CSV
            </Button>
            <Button onClick={handleCargarEjemplo}>
              <Sparkles size={14} className="text-ds-primary" />
              Probar con Datos de Ejemplo
            </Button>
          </div>

          <div className="mt-4 font-mono text-xs text-muted">
            Columnas requeridas: <strong>ID Cliente/RFC</strong>, <strong>Fecha de Pago</strong>,{' '}
            <strong>Monto Cobrado</strong>, <strong>Concepto</strong>.
          </div>
        </div>
      )}

      {/* ═══ MENSAJES DE ERROR O ADVERTENCIA ═══ */}
      {errores.length > 0 && (
        <div className="rounded-lg border border-ds-error bg-surface p-4 text-xs text-ds-error">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle size={15} />
            <span>Errores de importación:</span>
          </div>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {errores.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {advertencias.length > 0 && (
        <div className="rounded-lg border border-ds-warning bg-surface p-4 text-xs text-ink">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle size={15} className="text-ds-warning" />
            <span>Avisos de validación ({advertencias.length}):</span>
          </div>
          <ul className="mt-1 max-h-28 list-inside list-disc space-y-0.5 overflow-y-auto text-xs">
            {advertencias.map((adv, idx) => (
              <li key={idx}>{adv}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ═══ RESULTADOS Y MONITOREO DETERMINISTA ═══ */}
      {evaluacion && (
        <div className="animate-[fadeIn_0.3s_ease] space-y-6">
          {/* Barra de estado con resumen y botón de reset */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-ink">Resultados del Monitoreo</span>
              <Chip>
                {evaluacion.resumen.totalOperaciones} pagos agrupados en{' '}
                {evaluacion.resumen.totalClientes} clientes
              </Chip>
            </div>

            <div className="flex items-center gap-2">
              <Button onClick={handleLimpiarDatos} className="text-ds-error">
                <Trash2 size={13} />
                Limpiar datos
              </Button>
            </div>
          </div>

          {/* Resumen Ejecutivo KPI Dome */}
          <ResumenAuditoriaDome resumen={evaluacion.resumen} />

          {/* Tabla Semáforo con badges y avance */}
          <TablaMonitorLFPIORPI clientes={evaluacion.clientes} />

          {/* Sello SHA-256 y Barra de Expediente Único */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ds-hairline bg-ds-canvas p-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-ink">
                <ShieldCheck size={16} className="text-ds-primary" />
                <span>FOLIO DE INTEGRIDAD (SHA-256):</span>
              </div>
              <div className="break-all font-mono text-xs text-muted">
                {evaluacion.resumen.hashAuditoria}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {archivedRecord && (
                <Button onClick={() => setShowPapelModal(true)}>
                  <Printer size={14} className="text-ds-primary" />
                  Ver Papel de Trabajo Oficial
                </Button>
              )}

              {activeClient ? (
                <Button
                  variant={archivedRecord ? 'secondary' : 'primary'}
                  disabled={isArchiving || Boolean(archivedRecord)}
                  onClick={handleArchivarEnExpediente}
                >
                  {archivedRecord ? (
                    <>
                      <Check size={14} className="text-ds-success" />
                      Archivado en Expediente
                    </>
                  ) : isArchiving ? (
                    'Archivando...'
                  ) : (
                    <>
                      <FolderKanban size={14} />
                      Archivar Dictamen en {activeClient.nombre.slice(0, 20)}
                    </>
                  )}
                </Button>
              ) : (
                <span className="text-xs italic text-muted">
                  Selecciona un cliente arriba para archivar el dictamen en su expediente.
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═══ MODAL PAPEL DE TRABAJO OFICIAL ═══ */}
      {archivedRecord && activeClient && (
        <PapelDeTrabajoModal
          isOpen={showPapelModal}
          onClose={() => setShowPapelModal(false)}
          despachoName={auth?.tenantName || 'Despacho Contable Especializado'}
          client={activeClient}
          expediente={archivedRecord}
        />
      )}
    </div>
  );
}

export default MonitorLFPIORPI;
