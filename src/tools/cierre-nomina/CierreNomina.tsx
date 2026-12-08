/**
 * ARK LEDGER — Cierre de Nómina Masivo & Cédula Concentradora (Sprint 11)
 *
 * Pantalla principal del procesador de nómina en lote:
 * 1. Parámetros del período (Semanal, Quincenal, Mensual) y Entidad Federativa (ISN).
 * 2. Ingesta de plantilla vía Drag & Drop, archivo CSV o carga de muestra (1-click).
 * 3. Pre-visualización y edición de la nómina con validaciones en tiempo real.
 * 4. Motor de cálculo de retenciones SAT, cuotas IMSS obreras e ISN estatal.
 * 5. Cédula Concentradora Oficial con Sello QR y layout de dispersión bancaria.
 * 6. Vinculación y archivado en el Expediente Único de la empresa cliente activa.
 */

import { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  UploadCloud,
  AlertTriangle,
  Play,
  Printer,
  ArrowDownToLine,
  Trash2,
  Sparkles,
  ShieldCheck,
  FolderKanban,
  Check,
  Scale,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Button, Select, SegmentedControl, Field, Card, DataTile, Chip } from '@/components/ds';
import { ESTADOS, getEstadoById } from '../isn/data/estados';
import type { Periodo } from '../nomina/types';
import type {
  TrabajadorFilaInput,
  ParametrosCierreNomina,
  CierreNominaCompleto,
  DictamenCruceJornada,
  ValidacionImportacion,
} from './types';
import {
  parsearPlantillaNomina,
  generarPlantillaEjemploCSV,
  esContenidoXLSX,
  parsearPlantillaXLSX,
} from './lib/parserPlantilla';
import { procesarCierreNomina } from './lib/calcularCierreNomina';
import { descargarArchivo } from './lib/exportarCierre';
import {
  parsearLoteXmlsNomina,
  parsearCsvChecador,
  ejecutarCruceNominaChecador,
  generarLoteMuestraCruce,
  generarPlantillaChecadorCSV,
  generarCsvDiscrepancias,
} from './lib/cruceNominaChecador';
import { CedulaConcentradoraModal } from './components/CedulaConcentradoraModal';
import { CedulaCruceJornadaModal } from './components/CedulaCruceJornadaModal';
import { descargarLayoutIdse } from './lib/layoutImssIdse';
import { useExpediente } from '@/context/ExpedienteContext';
import { useOptionalAuth } from '@/context/AuthContext';

interface CierreNominaProps {
  onBack: () => void;
}

export function CierreNomina({ onBack }: CierreNominaProps) {
  const { activeClient, saveCalculoExpediente } = useExpediente();
  const auth = useOptionalAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parámetros de la corrida
  const [periodo, setPeriodo] = useState<Periodo>('quincenal');
  const [diasPeriodo, setDiasPeriodo] = useState<number>(15);
  const [fechaInicio, setFechaInicio] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [fechaFin, setFechaFin] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-15`;
  });
  const [fechaCorte, setFechaCorte] = useState<string>(() => {
    return new Date().toISOString().split('T')[0] || '';
  });

  const [empresaNombre, setEmpresaNombre] = useState<string>(() => {
    return activeClient?.tipo === 'empresa' ? activeClient.nombre : 'Mi Empresa S.A. de C.V.';
  });
  const [empresaRfc, setEmpresaRfc] = useState<string>(() => {
    return activeClient?.rfc || '';
  });

  const [estadoIsnId, setEstadoIsnId] = useState<string>('CDMX');
  const [estadoIsnNombre, setEstadoIsnNombre] = useState<string>('Ciudad de México');
  const [tasaIsn, setTasaIsn] = useState<number>(getEstadoById('CDMX').tasa);

  // Opciones de ISN versionado (Decreto 147/2025, Art. 27-A, gobierno estatal)
  const [ejercicioIsn, setEjercicioIsn] = useState<2025 | 2026>(2026);
  const [numEmpleadosIsn, setNumEmpleadosIsn] = useState<number>(15);
  const [esMicroPequena2026, setEsMicroPequena2026] = useState<boolean>(true);
  const [esGobiernoEstatal, setEsGobiernoEstatal] = useState<boolean>(false);
  const [aplica27A, setAplica27A] = useState<boolean>(false);
  const [advertenciasIsn, setAdvertenciasIsn] = useState<string[]>([]);

  // Trabajadores y estado del lote
  const [trabajadores, setTrabajadores] = useState<TrabajadorFilaInput[]>([]);
  const [cierreCalculado, setCierreCalculado] = useState<CierreNominaCompleto | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showCedulaModal, setShowCedulaModal] = useState(false);
  const [advertenciasImport, setAdvertenciasImport] = useState<string[]>([]);
  const [erroresImport, setErroresImport] = useState<string[]>([]);
  const [idseNssSkipped, setIdseNssSkipped] = useState<string[]>([]);
  const [isArchiving, setIsArchiving] = useState(false);
  const [archivedHash, setArchivedHash] = useState<string | null>(null);

  // Sincronizar con el cliente activo si cambia en la barra superior
  useEffect(() => {
    if (activeClient && activeClient.tipo === 'empresa') {
      setEmpresaNombre(activeClient.nombre);
      if (activeClient.rfc) setEmpresaRfc(activeClient.rfc);
    }
  }, [activeClient]);

  // Actualizar días de período
  const handlePeriodoChange = (newPeriodo: Periodo) => {
    setPeriodo(newPeriodo);
    if (newPeriodo === 'semanal') setDiasPeriodo(7);
    else if (newPeriodo === 'quincenal') setDiasPeriodo(15);
    else if (newPeriodo === 'mensual') setDiasPeriodo(30);
  };

  // Actualizar estado ISN
  const handleEstadoChange = (id: string) => {
    const est = ESTADOS.find((e) => e.id === id);
    if (est) {
      setEstadoIsnId(est.id);
      setEstadoIsnNombre(est.nombre);
      setTasaIsn(est.tasa);
    }
  };

  // Cargar plantilla de muestra
  const handleCargarEjemplo = () => {
    const csv = generarPlantillaEjemploCSV();
    const resultado = parsearPlantillaNomina(csv);
    setTrabajadores(resultado.trabajadoresValidos);
    setNumEmpleadosIsn(resultado.trabajadoresValidos.length);
    setAdvertenciasImport(resultado.advertencias);
    setErroresImport(resultado.errores);
    setCierreCalculado(null);
    setArchivedHash(null);
    setAdvertenciasIsn([]);
  };

  // Descargar plantilla vacía
  const handleDescargarPlantilla = () => {
    const csv = generarPlantillaEjemploCSV();
    descargarArchivo(csv, 'Plantilla_Nomina_ARK_TOOLS.csv');
  };

  // Procesar archivo subido (CSV/TSV o Excel .xlsx vía SheetJS)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const arrayBuffer = await file.arrayBuffer();
    let validacion: ValidacionImportacion;
    const esXlsx = file.name.toLowerCase().endsWith('.xlsx') || esContenidoXLSX(arrayBuffer);

    if (esXlsx) {
      validacion = parsearPlantillaXLSX(arrayBuffer);
    } else {
      const contenido = new TextDecoder().decode(arrayBuffer);
      validacion = parsearPlantillaNomina(contenido);
    }

    setTrabajadores(validacion.trabajadoresValidos);
    setNumEmpleadosIsn(validacion.trabajadoresValidos.length);
    setAdvertenciasImport(validacion.advertencias);
    setErroresImport(validacion.errores);
    setCierreCalculado(null);
    setArchivedHash(null);
    setAdvertenciasIsn([]);
  };

  // Ejecutar cálculo
  const handleEjecutarCierre = async () => {
    if (trabajadores.length === 0) return;

    setIsProcessing(true);
    const parametros: ParametrosCierreNomina = {
      periodo,
      diasPeriodo,
      fechaInicio,
      fechaFin,
      fechaCorte,
      empresaNombre,
      empresaRfc,
      estadoIsnId,
      estadoIsnNombre,
      tasaIsn,
      opcionesIsn: {
        ejercicio: ejercicioIsn,
        numEmpleados: numEmpleadosIsn,
        esMicroPequena2026,
        esGobiernoEstatal,
        aplica27A,
      },
      diasAguinaldo: 15,
      primaVacacionalPct: 25,
    };

    try {
      const resultado = await procesarCierreNomina(trabajadores, parametros);
      setCierreCalculado(resultado);
      setAdvertenciasIsn(resultado.advertencias);
      setShowCedulaModal(true);
    } catch (err) {
      console.error('Error calculando nómina:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Archivar en expediente
  const handleArchivarEnExpediente = async () => {
    if (!cierreCalculado || !activeClient) return;
    setIsArchiving(true);
    try {
      const inputs = {
        parametros: cierreCalculado.parametros,
        totalTrabajadores: cierreCalculado.trabajadores.length,
      };
      const outputs = {
        resumen: cierreCalculado.resumen,
        trabajadores: cierreCalculado.trabajadores,
      };

      const titulo = `Cierre de Nómina ${periodo.toUpperCase()} — ${empresaNombre}`;
      const res = await saveCalculoExpediente('cierre-nomina', titulo, inputs, outputs, true);
      if (res?.expediente) {
        setArchivedHash(res.expediente.input_hash);
      }
    } catch (err) {
      console.error('Error archivando cierre:', err);
    } finally {
      setIsArchiving(false);
    }
  };

  // Eliminar un trabajador de la lista
  const handleEliminarTrabajador = (index: number) => {
    setTrabajadores((prev) => prev.filter((_, idx) => idx !== index));
    setCierreCalculado(null);
  };

  // ═══ ESTADO DEL SELECTOR DE MÓDULO ═══
  const [activeTab, setActiveTab] = useState<'batch' | 'cruce'>('batch');

  // ═══ ESTADO DEL MÓDULO DE CRUCE LABORAL-FISCAL ═══
  const [xmlsCruce, setXmlsCruce] = useState<string[]>([]);
  const [xmlFileNames, setXmlFileNames] = useState<string[]>([]);
  const [csvChecadorCruce, setCsvChecadorCruce] = useState<string>('');
  const [csvChecadorFileName, setCsvChecadorFileName] = useState<string>('');
  const [dictamenCruce, setDictamenCruce] = useState<DictamenCruceJornada | null>(null);
  const [isProcessingCruce, setIsProcessingCruce] = useState(false);
  const [showCedulaCruceModal, setShowCedulaCruceModal] = useState(false);
  const [archivedCruceHash, setArchivedCruceHash] = useState<string | null>(null);
  const [isArchivingCruce, setIsArchivingCruce] = useState(false);

  const xmlInputRef = useRef<HTMLInputElement>(null);
  const checadorInputRef = useRef<HTMLInputElement>(null);

  // Cargar caso de demostración del cruce
  const handleCargarMuestraCruce = async () => {
    setIsProcessingCruce(true);

    try {
      const muestra = generarLoteMuestraCruce();
      setXmlsCruce(muestra.xmls);
      setXmlFileNames([
        'CFDI_Nomina_Roberto_HEGR850101AB1.xml',
        'CFDI_Nomina_Mariana_LOMA900202CD2.xml',
        'CFDI_Nomina_Carlos_RACA920303EF3.xml',
        'CFDI_Nomina_Sofia_SATO950404GH4.xml',
        'CFDI_Nomina_Daniel_MORA880505IJ5.xml',
      ]);
      setCsvChecadorCruce(muestra.csvChecador);
      setCsvChecadorFileName('Checador_Biometrico_Quincena.csv');
      setArchivedCruceHash(null);

      const cfdis = parsearLoteXmlsNomina(muestra.xmls);
      const checador = parsearCsvChecador(muestra.csvChecador);
      const dictamen = await ejecutarCruceNominaChecador(cfdis, checador, {
        empresaNombre,
        empresaRfc,
      });
      setDictamenCruce(dictamen);
    } catch (err) {
      console.error('Error cargando muestra de cruce:', err);
    } finally {
      setIsProcessingCruce(false);
    }
  };

  // Descargar plantilla de checador
  const handleDescargarPlantillaChecador = () => {
    const csv = generarPlantillaChecadorCSV();
    descargarArchivo(csv, 'Plantilla_Reloj_Checador_ARK.csv');
  };

  // Subir XMLs de Nómina
  const handleXmlFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const xmlContents: string[] = [];
    const names: string[] = [];

    for (const f of files) {
      if (f.name.toLowerCase().endsWith('.xml')) {
        const text = await f.text();
        xmlContents.push(text);
        names.push(f.name);
      }
    }

    setXmlsCruce((prev) => [...prev, ...xmlContents]);
    setXmlFileNames((prev) => [...prev, ...names]);
    setDictamenCruce(null);
    setArchivedCruceHash(null);
  };

  // Subir CSV del Checador
  const handleChecadorCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvChecadorCruce(text);
    setCsvChecadorFileName(file.name);
    setDictamenCruce(null);
    setArchivedCruceHash(null);
  };

  // Ejecutar cruce
  const handleEjecutarCruce = async () => {
    if (xmlsCruce.length === 0 && !csvChecadorCruce) return;
    setIsProcessingCruce(true);
    try {
      const cfdis = parsearLoteXmlsNomina(xmlsCruce);
      const checador = parsearCsvChecador(csvChecadorCruce);
      const dictamen = await ejecutarCruceNominaChecador(cfdis, checador, {
        empresaNombre,
        empresaRfc,
      });
      setDictamenCruce(dictamen);
    } catch (err) {
      console.error('Error procesando cruce:', err);
    } finally {
      setIsProcessingCruce(false);
    }
  };

  // Descargar auditoría CSV del cruce
  const handleDescargarCsvDiscrepancias = () => {
    if (!dictamenCruce) return;
    const csv = generarCsvDiscrepancias(dictamenCruce);
    const nombre = `Auditoria_Jornada_Nomina_${empresaNombre.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
    descargarArchivo(csv, nombre);
  };

  // Archivar cruce en Expediente Único
  const handleArchivarCruceEnExpediente = async () => {
    if (!dictamenCruce || !activeClient) return;
    setIsArchivingCruce(true);
    try {
      const titulo = `Cruce Laboral-Fiscal Jornada vs Nómina — ${empresaNombre}`;
      const res = await saveCalculoExpediente(
        'cierre-nomina',
        titulo,
        {
          empresaNombre,
          empresaRfc,
          periodoAnalizado: dictamenCruce.periodoAnalizado,
          totalAuditados: dictamenCruce.totalColaboradoresAuditados,
        },
        dictamenCruce as unknown as Record<string, unknown>,
        true
      );
      if (res?.expediente) {
        setArchivedCruceHash(res.expediente.input_hash);
      }
    } catch (err) {
      console.error('Error archivando cruce:', err);
    } finally {
      setIsArchivingCruce(false);
    }
  };

  // Limpiar datos del cruce
  const handleLimpiarCruce = () => {
    setXmlsCruce([]);
    setXmlFileNames([]);
    setCsvChecadorCruce('');
    setCsvChecadorFileName('');
    setDictamenCruce(null);
    setArchivedCruceHash(null);
  };

  // Descargar archivo plano para IDSE / DISPMAG IMSS
  const handleDescargarLayoutIdse = () => {
    if (!cierreCalculado) return;
    const meta = activeClient?.metadata as Record<string, unknown> | undefined;
    const regPatronal = (meta?.registro_patronal_imss as string) || 'Y1234567101';
    const sinNss = cierreCalculado.trabajadores
      .filter((t) => !t.nss || !t.nss.trim())
      .map((t) => t.nombre);
    setIdseNssSkipped(sinNss);
    descargarLayoutIdse({
      registroPatronal: regPatronal,
      movimiento: '07', // Modificación de Salario (SBC)
      fechaMovimiento: fechaFin,
      trabajadores: cierreCalculado.trabajadores,
    });
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-6 py-10 md:px-10">
      {/* ═══ ENCABEZADO Y REGRESO ═══ */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            onClick={onBack}
            className="h-10 w-10 items-center justify-center rounded-lg border border-ds-hairline bg-surface-2 text-ink hover:bg-surface-2/80"
            title="Volver al catálogo de herramientas"
          >
            <ArrowLeft size={18} />
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
                Cierre de Nómina Masivo
              </h1>
              <span className="rounded-full border border-brass-wash/30 bg-brass-wash/15 px-2.5 py-0.5 text-sm font-bold text-ds-primary">
                BATCH DOF 2026
              </span>
            </div>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Procesamiento de plantilla completa, retenciones LISR Art. 96, cuotas obreras LSS, ISN
              estatal y Cédula Concentradora con Sello QR.
            </p>
          </div>
        </div>

        {/* Acciones de plantilla */}
        <div className="flex items-center gap-2">
          {activeTab === 'batch' ? (
            <>
              <Button
                type="button"
                variant="secondary"

                onClick={handleDescargarPlantilla}
                className="text-xs"
              >
                <ArrowDownToLine size={14} className="mr-1.5 text-ds-primary" />
                Descargar Plantilla CSV
              </Button>
              <Button
                type="button"
                variant="secondary"

                onClick={handleCargarEjemplo}
                className="text-xs"
              >
                <Sparkles size={14} className="mr-1.5 text-ds-primary" />
                Cargar 5 de Muestra
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"

                onClick={handleDescargarPlantillaChecador}
                className="text-xs"
              >
                <ArrowDownToLine size={14} className="mr-1.5 text-ds-primary" />
                Plantilla Checador CSV
              </Button>
              <Button
                type="button"
                variant="secondary"

                onClick={handleCargarMuestraCruce}
                className="text-xs"
              >
                <Sparkles size={14} className="mr-1.5 text-ds-primary" />
                Cargar Demo (CFDI + Checador)
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ═══ SELECTOR DE PESTAÑAS DEL MÓDULO ═══ */}
      <SegmentedControl
        label="Módulo activo"
        options={[
          { value: 'batch', label: 'Cierre de Nómina & Cédula (Batch DOF)' },
          { value: 'cruce', label: 'Cruce Laboral-Fiscal (CFDI vs Checador)' },
        ]}
        value={activeTab}
        onChange={setActiveTab}
        className="flex flex-wrap gap-2 border-b border-line pb-1"
      />
      <div className="flex justify-end">
        <Chip>LFT 132 · SAT 27</Chip>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          PESTAÑA 1: BATCH DOF — CIERRE DE NÓMINA MASIVO
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'batch' && (
        <div className="space-y-8">
          {/* ═══ SECCIÓN 1: PARÁMETROS DEL PERÍODO Y EMPRESA ═══ */}
          <Card
            title="Configuración del Cierre & Entidad Federativa"
            className="rounded-lg border border-line bg-surface p-6 shadow-sm"
          >
            <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              {/* Empresa */}
              <Field label="Empresa / Razón Social" htmlFor="empresa-nombre">
                <input
                  id="empresa-nombre"
                  type="text"
                  value={empresaNombre}
                  onChange={(e) => setEmpresaNombre(e.target.value)}
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 text-ink focus:border-ds-primary focus:outline-none"
                />
              </Field>

              {/* RFC Empresa */}
              <Field label="RFC de la Empresa" htmlFor="empresa-rfc">
                <input
                  id="empresa-rfc"
                  type="text"
                  value={empresaRfc}
                  onChange={(e) => setEmpresaRfc(e.target.value.toUpperCase())}
                  placeholder="OIN180425AB1"
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 font-mono text-ink focus:border-ds-primary focus:outline-none"
                />
              </Field>

              {/* Período */}
              <Field label="Periodicidad de Pago" htmlFor="periodo-select">
                <Select
                  id="periodo-select"
                  value={periodo}
                  onChange={(e) => handlePeriodoChange(e.target.value as Periodo)}
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 text-ink focus:border-ds-primary focus:outline-none"
                >
                  <option value="quincenal">Quincenal (15 días)</option>
                  <option value="semanal">Semanal (7 días)</option>
                  <option value="mensual">Mensual (30 días)</option>
                </Select>
              </Field>

              {/* Estado para ISN */}
              <Field label="Estado (Tasa ISN Estatal)" htmlFor="estado-isn-select">
                <Select
                  id="estado-isn-select"
                  value={estadoIsnId}
                  onChange={(e) => handleEstadoChange(e.target.value)}
                  aria-label="Estado ISN"
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 text-ink focus:border-ds-primary focus:outline-none"
                >
                  {ESTADOS.map((est) => (
                    <option key={est.id} value={est.id}>
                      {est.nombre} — {est.tasa}%
                    </option>
                  ))}
                </Select>
              </Field>

              {/* Ejercicio ISN */}
              <Field label="Ejercicio ISN" htmlFor="ejercicio-isn-select">
                <Select
                  id="ejercicio-isn-select"
                  value={ejercicioIsn}
                  onChange={(e) => setEjercicioIsn(Number(e.target.value) === 2025 ? 2025 : 2026)}
                  aria-label="Ejercicio ISN"
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 text-ink focus:border-ds-primary focus:outline-none"
                >
                  <option value={2026}>2026</option>
                  <option value={2025}>2025</option>
                </Select>
              </Field>

              {/* Número de trabajadores ISN */}
              <Field
                label="Número de Trabajadores (Decreto 147/2025 Art. 4, conforme a disposiciones AAFY)"
                htmlFor="num-empleados-isn"
              >
                <input
                  id="num-empleados-isn"
                  type="number"
                  min={0}
                  max={999}
                  value={numEmpleadosIsn}
                  onChange={(e) =>
                    setNumEmpleadosIsn(
                      Math.max(0, Math.min(999, Math.floor(Number(e.target.value) || 0)))
                    )
                  }
                  aria-label="Número de trabajadores ISN (Decreto 147/2025 Art. 4)"
                  className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-2 text-ink focus:border-ds-primary focus:outline-none"
                />
              </Field>
            </div>

            {/* Banderas de régimen ISN */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line/60 pt-3 text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-ds-body-strong">
                <input
                  type="checkbox"
                  checked={esMicroPequena2026}
                  onChange={(e) => setEsMicroPequena2026(e.target.checked)}
                  aria-label="Micro o pequeña empresa 2026"
                  className="h-4 w-4 accent-ds-primary"
                />
                Micro/Pequeña 2026 (Decreto 147/2025, 1-50 emp.)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-ds-body-strong">
                <input
                  type="checkbox"
                  checked={esGobiernoEstatal}
                  onChange={(e) => setEsGobiernoEstatal(e.target.checked)}
                  aria-label="Gobierno estatal"
                  className="h-4 w-4 accent-ds-primary"
                />
                Gobierno Estatal (+1%)
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-ds-body-strong">
                <input
                  type="checkbox"
                  checked={aplica27A}
                  onChange={(e) => setAplica27A(e.target.checked)}
                  aria-label="Artículo 27-A"
                  className="h-4 w-4 accent-ds-primary"
                />
                Art. 27-A (exención 1er año)
              </label>
            </div>

            {/* Fechas de corte */}
            <div className="grid grid-cols-1 gap-4 border-t border-line/60 pt-2 text-xs sm:grid-cols-3">
              <div>
                <Field label="Fecha Inicio del Período" htmlFor="fecha-inicio">
                  <input
                    id="fecha-inicio"
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                    className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-1.5 text-ink"
                  />
                </Field>
              </div>
              <div>
                <Field label="Fecha Fin del Período" htmlFor="fecha-fin">
                  <input
                    id="fecha-fin"
                    type="date"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                    className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-1.5 text-ink"
                  />
                </Field>
              </div>
              <div>
                <Field label="Fecha de Corte (Antigüedad LFT)" htmlFor="fecha-corte">
                  <input
                    id="fecha-corte"
                    type="date"
                    value={fechaCorte}
                    onChange={(e) => setFechaCorte(e.target.value)}
                    className="w-full rounded-lg border border-ds-border-input bg-surface-2 px-3 py-1.5 text-ink"
                  />
                </Field>
              </div>
            </div>
          </Card>

          {/* ═══ SECCIÓN 2: ZONA DE CARGA DE ARCHIVO ═══ */}
          {trabajadores.length === 0 && (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg border-2 border-dashed border-ds-hairline bg-surface-2 p-12 text-center hover:border-brass/60 hover:bg-surface-2/70"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.xlsx"
                onChange={handleFileUpload}
                className="hidden"
              />
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg bg-ds-primary-tint/10 text-ds-primary">
                <UploadCloud size={24} />
              </div>
              <h3 className="font-serif text-lg font-bold text-ink">
                Arrastra tu plantilla de nómina en formato CSV o haz clic aquí
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-muted">
                Acepta archivos exportados desde Excel, NOI, Compaq o tu ERP con columnas de Nombre,
                Salario Diario, Ingreso, RFC y Percepciones.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="secondary"

                  onClick={(e) => {
                    e.stopPropagation();
                    handleCargarEjemplo();
                  }}
                  className="text-xs"
                >
                  <Sparkles size={14} className="mr-1.5 text-ds-primary" />
                  Probar con 5 colaboradores de ejemplo
                </Button>
              </div>
            </div>
          )}

          {/* Errores o advertencias de importación */}
          {erroresImport.length > 0 && (
            <div className="space-y-1 rounded-lg border border-bad-wash bg-bad-wash p-4 text-xs text-bad">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle size={15} />
                Errores detectados en la plantilla:
              </div>
              <ul className="list-disc space-y-0.5 pl-5">
                {erroresImport.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {advertenciasImport.length > 0 && (
            <div className="space-y-1 rounded-lg border border-warn-wash bg-warn-wash p-3 text-xs text-warn">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle size={14} />
                Avisos de formato:
              </div>
              <ul className="list-disc pl-5">
                {advertenciasImport.map((adv, i) => (
                  <li key={i}>{adv}</li>
                ))}
              </ul>
            </div>
          )}

          {/* ═══ SECCIÓN 3: TABLA DE TRABAJADORES CARGADOS ═══ */}
          {trabajadores.length > 0 && (
            <Card className="rounded-lg border border-line bg-surface p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-ds-primary">
                    Colaboradores Listos ({trabajadores.length})
                  </span>
                  <span className="rounded border border-ok-wash bg-ok-wash px-2 py-0.5 text-sm font-semibold text-ok">
                    Plantilla Validada
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,.txt,.xlsx"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"

                    onClick={() => fileInputRef.current?.click()}
                    className="px-2 py-1 text-xs text-ds-primary hover:underline"
                  >
                    Reemplazar CSV
                  </Button>
                  <Button
                    type="button"

                    onClick={() => {
                      setTrabajadores([]);
                      setCierreCalculado(null);
                    }}
                    className="px-2 py-1 text-xs text-bad hover:underline"
                  >
                    Limpiar lista
                  </Button>
                </div>
              </div>

              <div className="max-h-[380px] overflow-x-auto overflow-y-auto rounded-lg border border-line">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 border-b border-line bg-surface-2 text-xs font-bold text-muted">
                    <tr>
                      <th className="px-3 py-2.5">No</th>
                      <th className="px-3 py-2.5">Nombre</th>
                      <th className="px-3 py-2.5">RFC / NSS</th>
                      <th className="px-3 py-2.5">Fecha Ingreso</th>
                      <th className="px-3 py-2.5 text-right">Salario Diario</th>
                      <th className="px-3 py-2.5 text-center">Días Trab.</th>
                      <th className="px-3 py-2.5 text-right">Bonos / Extras</th>
                      <th className="px-3 py-2.5 text-right">Otras Deduc.</th>
                      <th className="px-3 py-2.5 text-center">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60 font-mono text-sm">
                    {trabajadores.map((t, idx) => (
                      <tr key={t.id || idx} className="hover:bg-surface-2/40">
                        <td className="px-3 py-2 text-muted">{idx + 1}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-medium text-ink">
                          {t.nombre}
                        </td>
                        <td className="px-3 py-2 text-xs text-muted">
                          <div>{t.rfc || '—'}</div>
                          <div className="text-xs text-muted/70">{t.nss || ''}</div>
                        </td>
                        <td className="px-3 py-2 text-muted">{t.fechaIngreso || '—'}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-ink">
                          ${t.salarioDiario.toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-center tabular-nums">
                          {t.diasTrabajados ?? diasPeriodo}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-ok">
                          $
                          {(
                            (t.bonos || 0) +
                            (t.horasExtras || 0) +
                            (t.otrasPercepciones || 0)
                          ).toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-bad">
                          ${(t.otrasDeducciones || 0).toFixed(2)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Button
                            type="button"

                            variant="secondary"
                            onClick={() => handleEliminarTrabajador(idx)}
                            className="p-1 text-muted hover:text-bad"
                            title="Eliminar trabajador"
                          >
                            <Trash2 size={13} />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* BOTÓN CTA PRINCIPAL DE PROCESAMIENTO */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
                <div className="text-xs text-muted">
                  Se calculará la retención de ISR Art. 96, cuotas IMSS obreras y {tasaIsn}% de ISN
                  para los {trabajadores.length} colaboradores.
                </div>

                <Button
                  type="button"
                  variant="primary"

                  disabled={isProcessing}
                  onClick={handleEjecutarCierre}
                  className="text-xs"
                >
                  <Play size={15} className="mr-2 text-ds-primary" />
                  {isProcessing ? 'Procesando Lote...' : 'Procesar Cierre y Generar Cédula'}
                </Button>
              </div>
            </Card>
          )}

          {/* ═══ SECCIÓN 4: RESUMEN DEL CIERRE CALCULADO ═══ */}
          {cierreCalculado && (
            <Card className="rounded-lg border-2 border-ds-primary-tint/30 bg-surface p-6 shadow-xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <div className="text-xs font-bold text-brass">
                    Cierre Procesado & Folio de Integridad Generado
                  </div>
                  <h2 className="mt-0.5 text-xl font-black text-ink sm:text-2xl">
                    Resumen Ejecutivo — {empresaNombre}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {idseNssSkipped.length > 0 && (
                    <div className="rounded-lg border border-warn-wash bg-warn-wash p-3 text-xs text-warn">
                      <div className="mb-1 font-bold">⚠ Trabajadores sin NSS omitidos del IDSE</div>
                      <div className="text-xs">
                        Trabajadores sin NSS omitidos por decisión de Ledger, no por regla oficial
                        IMSS confirmada: {idseNssSkipped.join(', ')}
                      </div>
                      <div className="mt-1 text-xs italic text-warn">
                        Agregar NSS a estos trabajadores y volver a generar el cierre para
                        incluirlos en el archivo de transmisión IDSE / DISPMAG.
                      </div>
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="secondary"

                    onClick={handleDescargarLayoutIdse}
                    className="text-xs"
                    title="Exportar archivo de texto para transmisión de movimientos en IDSE / DISPMAG IMSS"
                  >
                    <FileText size={14} className="mr-1.5 text-ds-primary" />
                    Layout IDSE (IMSS)
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"

                    onClick={() => setShowCedulaModal(true)}
                    className="text-xs"
                  >
                    <Printer size={14} className="mr-1.5" />
                    Ver CÃ©dula Oficial (PDF & Sello)
                  </Button>
                </div>
              </div>

              {/* 5 KPIs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <DataTile
                  label="Nómina Bruta"
                  value={`$${cierreCalculado.resumen.totalPercepcionesBrutas.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                  className="rounded-lg border border-line bg-surface-2 p-4"
                />
                <DataTile
                  label="ISR Retenido SAT"
                  value={`$${cierreCalculado.resumen.totalISRRetenido.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                  className="rounded-lg border border-bad-wash bg-bad-wash p-4"
                />
                <DataTile
                  label="IMSS Obrero"
                  value={`$${cierreCalculado.resumen.totalIMSSObrero.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                  className="rounded-lg border border-info-wash bg-info-wash p-4"
                />
                <div className="rounded-lg border-2 border-warn bg-warn-wash p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-xs font-bold text-warn">IMSS Patrón (empleador)</span>
                    <span className="inline-flex items-center rounded-md border border-warn bg-warn-wash px-2 py-0.5 text-xs font-bold text-warn">
                      en verificación DOF
                    </span>
                  </div>
                  <div className="mt-1 font-bold tabular-nums text-warn">
                    $
                    {cierreCalculado.resumen.totalIMSSPatronal.toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                  <div className="mt-1 space-y-0.5 text-xs text-warn">
                    {cierreCalculado.resumen.imssPatronalDesglose.map((rama) => (
                      <div key={rama.ramo} className="flex justify-between">
                        <span>{rama.ramo}</span>
                        <span>
                          $ {rama.monto.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                    {!cierreCalculado.resumen.imssPatronalDesglose.length && (
                      <div className="italic opacity-70">Sin desglose de ramas disponible</div>
                    )}
                  </div>
                  <div className="mt-1 border-t border-warn-wash pt-1 text-xs font-medium text-warn">
                    INFONAVIT (línea separada, no incluida en el total): $
                    {cierreCalculado.resumen.totalInfONAVIT.toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}
                  </div>
                  <div className="mt-0.5 text-xs text-warn">
                    Todas las tasas en verificación contra DOF/IMSS oficial — no usar en vivo hasta
                    confirmación.
                  </div>
                </div>
                <DataTile
                  label="ISN Estatal"
                  value={
                    <>
                      $
                      {cierreCalculado.resumen.totalISNEstatal.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                      <p className="mt-0.5 text-xs text-muted">
                        {cierreCalculado.resumen.isnTasaEfectiva.toFixed(2)}% efectiva ·{' '}
                        {cierreCalculado.resumen.isnRegimen.replace('_', ' ')}
                      </p>
                    </>
                  }
                  className="rounded-lg border border-warn-wash bg-warn-wash p-4"
                />
                <DataTile
                  label="Neto a Dispersar"
                  value={`$${cierreCalculado.resumen.totalNetoDispersar.toLocaleString('es-MX', { minimumFractionDigits: 2 })}`}
                  className="col-span-2 rounded-lg border-2 border-ok-wash bg-ok-wash p-4 sm:col-span-1"
                />
              </div>

              {/* Desglose ISN */}
              <div className="rounded-lg border border-warn-wash bg-warn-wash p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-warn">
                    Desglose ISN — {estadoIsnNombre} ({ejercicioIsn})
                  </span>
                  <span className="rounded-full bg-warn-wash/70 px-2 py-0.5 text-xs font-bold text-warn">
                    Régimen: {cierreCalculado.resumen.isnRegimen.replace('_', ' ')}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  <div className="rounded-lg bg-surface/80 p-2">
                    <span className="text-xs font-bold text-muted">Base gravable</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      $
                      {cierreCalculado.resumen.isnBaseGravable.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="rounded-lg bg-surface/80 p-2">
                    <span className="text-xs font-bold text-muted">Tasa bruta</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {cierreCalculado.resumen.isnTasaBruta.toFixed(2)}%
                    </span>
                  </div>
                  <div className="rounded-lg bg-surface/80 p-2">
                    <span className="text-xs font-bold text-muted">ISN bruto</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      $
                      {cierreCalculado.resumen.isnBruto.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="rounded-lg bg-surface/80 p-2">
                    <span className="text-xs font-bold text-muted">Estímulo</span>
                    <span className="font-mono font-semibold tabular-nums text-ok">
                      −$
                      {cierreCalculado.resumen.isnEstimulo.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="rounded-lg bg-surface/80 p-2">
                    <span className="text-xs font-bold text-muted">Tasa efectiva</span>
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      {cierreCalculado.resumen.isnTasaEfectiva.toFixed(2)}%
                    </span>
                  </div>
                  <div className="rounded-lg border border-warn bg-warn-wash/80 p-2">
                    <span className="text-xs font-bold text-warn">ISN neto a pagar</span>
                    <span className="font-mono font-bold tabular-nums text-warn">
                      $
                      {cierreCalculado.resumen.totalISNEstatal.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                </div>
                {advertenciasIsn.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs font-semibold text-warn">
                    {advertenciasIsn.map((w) => (
                      <li key={w} className="flex items-start gap-1.5">
                        <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Folio de Integridad y Guardado en Expediente */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ds-primary-tint/15 bg-ds-primary-tint/5 p-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-ds-primary">
                    <ShieldCheck size={14} className="text-brass" />
                    <span>
                      Folio de Integridad: {cierreCalculado.resumen.hashLote.slice(0, 32)}...
                    </span>
                  </div>
                  <div className="font-mono text-xs text-muted">
                    {cierreCalculado.resumen.importeNetoEnLetras}
                  </div>
                </div>

                {activeClient ? (
                  <Button
                    type="button"
                    variant="secondary"

                    disabled={isArchiving || Boolean(archivedHash)}
                    onClick={handleArchivarEnExpediente}
                    className="text-xs"
                  >
                    {archivedHash ? (
                      <>
                        <Check size={14} className="mr-1.5 text-ok" />
                        Archivado en Expediente
                      </>
                    ) : isArchiving ? (
                      'Archivando...'
                    ) : (
                      <>
                        <FolderKanban size={14} className="mr-1.5 text-brass" />
                        Archivar Cédula en {activeClient.nombre.slice(0, 20)}
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-sm italic text-muted">
                    Selecciona un cliente arriba para archivar esta cédula en su historial.
                  </span>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          PESTAÑA 2: CRUCE LABORAL-FISCAL (CFDI NÓMINA VS RELOJ CHECADOR)
         ════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'cruce' && (
        <div className="space-y-8">
          {/* BANNER INFORMATIVO JURÍDICO */}
          <Card className="rounded-lg border border-line bg-surface p-6 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-ds-primary">
              <Scale size={16} className="text-brass" />
              <span>Marco Normativo: Registro de Jornada vs. Deducibilidad de Nómina</span>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              La reforma al{' '}
              <strong>Artículo 132 Fracción VIII Bis de la Ley Federal del Trabajo</strong>{' '}
              establece la obligatoriedad del registro electrónico y fehaciente de jornada. Aunque
              la <strong>STPS</strong> es la autoridad laboral sancionadora, el <strong>SAT</strong>{' '}
              y el <strong>IMSS</strong> emplean la información del reloj checador para auditorías
              cruzadas: discrepancias entre horas extras en CFDI y checador pueden motivar el
              rechazo de la deducción (<strong>Art. 27 Fracc. V LISR</strong> y{' '}
              <strong>Art. 28 CFF</strong>) o fincamientos por omisión de cuotas de seguridad
              social.
            </p>
          </Card>

          {/* ZONA DE CARGA DE ARCHIVOS (CFDI XMLs + CHECADOR CSV) */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* 1. CARGA DE XMLs DE CFDI NÓMINA */}
            <Card className="rounded-lg border border-line bg-surface p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-ds-primary" />
                  <span className="text-xs font-bold text-ds-primary">
                    1. CFDIs de Nómina (XML)
                  </span>
                </div>
                {xmlsCruce.length > 0 && (
                  <span className="rounded border border-ok-wash bg-ok-wash px-2 py-0.5 text-xs font-bold text-ok">
                    {xmlsCruce.length} CFDI(s) Listos
                  </span>
                )}
              </div>

              <input
                ref={xmlInputRef}
                type="file"
                multiple
                accept=".xml"
                onChange={handleXmlFilesUpload}
                className="hidden"
              />

              {xmlsCruce.length === 0 ? (
                <div
                  onClick={() => xmlInputRef.current?.click()}
                  className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-ds-hairline bg-surface-2 p-8 text-center hover:border-brass/60 hover:bg-surface-2/70"
                >
                  <UploadCloud size={28} className="mb-2 text-ds-primary/70" />
                  <div className="font-serif text-sm font-bold text-ink">
                    Selecciona o arrastra los XMLs de Nómina
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Soporta múltiples archivos XML de CFDI 4.0 / 3.3 con Complemento de Nómina 1.2
                  </p>
                  <div className="mt-4">
                    <Button type="button" variant="secondary" className="text-xs">
                      Explorar XMLs
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-ok">
                    <CheckCircle2 size={16} className="text-ok" />
                    <span>{xmlsCruce.length} archivo(s) XML cargado(s) correctamente</span>
                  </div>
                  <div className="max-h-32 overflow-y-auto rounded-lg border border-line bg-surface-2 p-3 font-mono text-xs text-muted">
                    {xmlFileNames.map((name, i) => (
                      <div key={i} className="truncate">
                        &bull; {name}
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <Button
                      type="button"

                      onClick={() => xmlInputRef.current?.click()}
                      className="text-xs text-ds-primary hover:underline"
                    >
                      + Agregar más XMLs
                    </Button>
                    <Button
                      type="button"

                      onClick={() => {
                        setXmlsCruce([]);
                        setXmlFileNames([]);
                        setDictamenCruce(null);
                      }}
                      className="text-xs text-bad hover:underline"
                    >
                      Limpiar XMLs
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* 2. CARGA DE CSV DEL RELOJ CHECADOR */}
            <Card className="rounded-lg border border-line bg-surface p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-ds-primary" />
                  <span className="text-xs font-bold text-ds-primary">2. Reloj Checador (CSV)</span>
                </div>
                {csvChecadorCruce && (
                  <span className="rounded border border-ok-wash bg-ok-wash px-2 py-0.5 text-xs font-bold text-ok">
                    CSV Cargado
                  </span>
                )}
              </div>

              <input
                ref={checadorInputRef}
                type="file"
                accept=".csv,.txt,.xlsx"
                onChange={handleChecadorCsvUpload}
                className="hidden"
              />

              {!csvChecadorCruce ? (
                <div
                  onClick={() => checadorInputRef.current?.click()}
                  className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-ds-hairline bg-surface-2 p-8 text-center hover:border-brass/60 hover:bg-surface-2/70"
                >
                  <FileSpreadsheet size={28} className="mb-2 text-ds-primary/70" />
                  <div className="font-serif text-sm font-bold text-ink">
                    Selecciona o arrastra el CSV del Checador
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Columnas: RFC, Fecha, Horas Trabajadas y Horas Extras (o Entrada y Salida)
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <Button type="button" variant="secondary" className="text-xs">
                      Explorar CSV
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-ok">
                    <CheckCircle2 size={16} className="text-ok" />
                    <span>Archivo cargado: {csvChecadorFileName || 'Asistencia_Checador.csv'}</span>
                  </div>
                  <div className="rounded-lg border border-line bg-surface-2 p-3 font-mono text-xs text-muted">
                    Registros procesados y consolidados listos para cotejo contra CFDI.
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <Button
                      type="button"

                      onClick={() => checadorInputRef.current?.click()}
                      className="text-xs text-ds-primary hover:underline"
                    >
                      Reemplazar CSV
                    </Button>
                    <Button
                      type="button"

                      onClick={() => {
                        setCsvChecadorCruce('');
                        setCsvChecadorFileName('');
                        setDictamenCruce(null);
                      }}
                      className="text-xs text-bad hover:underline"
                    >
                      Limpiar Checador
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* BOTÓN CTA PRINCIPAL DEL CRUCE */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface p-4 shadow-sm">
            <div className="text-xs text-muted">
              {xmlsCruce.length > 0 || csvChecadorCruce ? (
                <span>
                  {xmlsCruce.length} CFDI(s) y{' '}
                  {csvChecadorCruce ? '1 archivo de asistencia' : '0 checador'} listos para
                  auditoría cruzada.
                </span>
              ) : (
                <span>
                  Carga tus archivos de CFDI y Checador, o prueba con el caso de demostración con 1
                  clic.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {(xmlsCruce.length > 0 || csvChecadorCruce) && (
                <Button
                  type="button"

                  variant="secondary"
                  onClick={handleLimpiarCruce}
                  className="px-3 py-1.5 text-xs text-muted hover:text-bad"
                >
                  Limpiar Todo
                </Button>
              )}
              <Button
                type="button"
                variant="primary"

                disabled={isProcessingCruce || (xmlsCruce.length === 0 && !csvChecadorCruce)}
                onClick={handleEjecutarCruce}
                className="text-xs"
              >
                <Play size={15} className="mr-2 text-ds-primary" />
                {isProcessingCruce ? 'Auditando Cruce...' : 'Ejecutar Cruce de Jornada'}
              </Button>
            </div>
          </div>

          {/* ═══ RESULTADO: DICTAMEN DE CRUCE LABORAL-FISCAL ═══ */}
          {dictamenCruce && (
            <Card className="rounded-lg border-2 border-ds-primary-tint/30 bg-surface p-6 shadow-xl sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <div className="text-xs font-bold text-brass">
                    Dictamen de Consistencia Generado &bull; Folio de Integridad
                  </div>
                  <h2 className="mt-0.5 text-xl font-black text-ink sm:text-2xl">
                    Auditoría de Jornada — {dictamenCruce.empresaNombre}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"

                    onClick={handleDescargarCsvDiscrepancias}
                    className="text-xs"
                  >
                    <FileSpreadsheet size={14} className="mr-1.5 text-ds-primary" />
                    Descargar CSV
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"

                    onClick={() => setShowCedulaCruceModal(true)}
                    className="text-xs"
                  >
                    <Printer size={14} className="mr-1.5 text-brass" />
                    Ver Cédula Oficial (PDF & Sello)
                  </Button>
                </div>
              </div>

              {/* SEMÁFORO Y SCORE GLOBAL */}
              <div className="grid grid-cols-1 gap-4 rounded-lg border border-line bg-surface-2 p-4 sm:grid-cols-3">
                <div className="flex items-center gap-3">
                  <div className="text-3xl font-black text-ds-primary">
                    {dictamenCruce.scoreConsistencia}
                    <span className="text-xs font-normal text-muted">/100</span>
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-muted">
                      Score de Consistencia
                    </span>
                    <span className="text-xs text-muted">Materialidad LISR & LFT</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${dictamenCruce.nivelRiesgoGlobal === 'BAJO' ? 'border-ok-wash bg-ok-wash text-ok' : dictamenCruce.nivelRiesgoGlobal === 'MEDIO' ? 'border-warn-wash bg-warn-wash text-warn' : dictamenCruce.nivelRiesgoGlobal === 'ALTO' ? 'border-warn-wash bg-warn-wash text-warn' : 'border-bad-wash bg-bad-wash text-bad'}`}
                  >
                    RIESGO {dictamenCruce.nivelRiesgoGlobal}
                  </span>
                  <div className="text-xs text-muted">
                    {dictamenCruce.colaboradoresConDiscrepancia === 0
                      ? 'Sin inconsistencias observadas'
                      : `${dictamenCruce.colaboradoresConDiscrepancia} colaborador(es) con observación`}
                  </div>
                </div>

                <div className="flex items-center justify-end font-mono text-xs text-muted">
                  Auditoría cerrada al{' '}
                  {new Date(dictamenCruce.fechaEmision).toLocaleDateString('es-MX')}
                </div>
              </div>

              {/* 4 KPIS */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <DataTile
                  label="Auditados Totales"
                  value={
                    <>
                      {dictamenCruce.totalColaboradoresAuditados}
                      <p className="mt-1 text-xs text-muted">colaboradores en el lote</p>
                    </>
                  }
                  className="rounded-lg border border-line bg-surface-2 p-4"
                />
                <DataTile
                  label="Con Discrepancia"
                  value={
                    <>
                      {dictamenCruce.colaboradoresConDiscrepancia}
                      <p className="mt-1 text-xs text-rose-800">requieren aclaración</p>
                    </>
                  }
                  className="rounded-lg border border-bad-wash bg-bad-wash p-4"
                />
                <DataTile
                  label="Horas Extras Checador"
                  value={
                    <>
                      {dictamenCruce.totalHorasExtrasChecador} hrs
                      <p className="mt-1 text-xs text-amber-800">registradas en biométrico</p>
                    </>
                  }
                  className="rounded-lg border border-warn-wash bg-warn-wash p-4"
                />
                <DataTile
                  label="Horas Extras CFDI"
                  value={
                    <>
                      {dictamenCruce.totalHorasExtrasPagadasCfdi} hrs
                      <p className="mt-1 text-xs text-blue-800">
                        Dif: {dictamenCruce.diferenciaNetaHorasExtras > 0 ? '+' : ''}
                        {dictamenCruce.diferenciaNetaHorasExtras} hrs
                      </p>
                    </>
                  }
                  className="rounded-lg border border-info-wash bg-info-wash p-4"
                />
              </div>

              {/* ALERTAS JURÍDICAS */}
              <div className="space-y-2 rounded-lg border border-line bg-surface-2 p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-ds-primary">
                  <AlertTriangle size={15} className="text-brass" />
                  <span>Diagnóstico y Conclusiones de Auditoría Cruzada</span>
                </div>
                <ul className="space-y-1 text-xs leading-relaxed">
                  {dictamenCruce.alertasPrincipales.map((alerta, i) => (
                    <li key={i} className="flex items-start gap-1.5 font-medium text-ink">
                      <span>&bull;</span>
                      <span>{alerta}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* TABLA DE DISCREPANCIAS */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-ds-primary">
                  Detalle por Colaborador ({dictamenCruce.discrepancias.length})
                </span>
                <div className="max-h-[380px] overflow-x-auto overflow-y-auto rounded-lg border border-line">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 border-b border-line bg-surface-2 text-xs font-bold text-muted">
                      <tr>
                        <th className="px-3 py-2.5">No</th>
                        <th className="px-3 py-2.5">Colaborador / RFC</th>
                        <th className="px-3 py-2.5 text-center">Checador Tot / Ext</th>
                        <th className="px-3 py-2.5 text-center">CFDI Ord / Ext</th>
                        <th className="px-3 py-2.5 text-center">Diferencia</th>
                        <th className="px-3 py-2.5">Hallazgo & Fundamento Legal</th>
                        <th className="px-3 py-2.5 text-center">Riesgo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line/60 font-mono text-sm">
                      {dictamenCruce.discrepancias.map((d, idx) => (
                        <tr key={d.rfc} className="hover:bg-surface-2/40">
                          <td className="px-3 py-2 text-muted">{idx + 1}</td>
                          <td className="px-3 py-2 font-medium">
                            <div className="font-medium text-ink">{d.nombre}</div>
                            <div className="font-mono text-xs text-muted">{d.rfc}</div>
                          </td>
                          <td className="px-3 py-2 text-center tabular-nums">
                            <div>{d.horasChecadorTotal.toFixed(1)} hrs</div>
                            <div className="text-xs font-semibold text-warn">
                              {d.horasChecadorExtras > 0
                                ? `+${d.horasChecadorExtras.toFixed(1)} ext`
                                : '0 ext'}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center tabular-nums">
                            <div>{d.horasCfdiOrdinarias.toFixed(1)} hrs</div>
                            <div className="text-xs font-semibold text-info">
                              {d.horasCfdiExtras > 0
                                ? `+${d.horasCfdiExtras.toFixed(1)} ext`
                                : '0 ext'}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center font-bold tabular-nums">
                            <span
                              className={
                                d.diferenciaHorasExtras > 0
                                  ? 'text-bad'
                                  : d.diferenciaHorasExtras < 0
                                    ? 'text-warn'
                                    : 'text-ok'
                              }
                            >
                              {d.diferenciaHorasExtras > 0
                                ? `+${d.diferenciaHorasExtras.toFixed(1)}`
                                : d.diferenciaHorasExtras.toFixed(1)}
                            </span>
                          </td>
                          <td className="max-w-sm px-3 py-2 font-medium">
                            <div className="text-xs font-medium text-ink">{d.detalles}</div>
                            <div className="mt-0.5 text-xs font-semibold text-ds-primary">
                              {d.fundamentoLegal}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span
                              className={`rounded px-2 py-0.5 text-xs font-bold ${
                                d.nivelRiesgo === 'BAJO'
                                  ? 'border border-ok-wash bg-ok-wash text-ok'
                                  : d.nivelRiesgo === 'MEDIO'
                                    ? 'border border-warn-wash bg-warn-wash text-warn'
                                    : d.nivelRiesgo === 'ALTO'
                                      ? 'border border-warn-wash bg-warn-wash text-warn'
                                      : 'border border-bad-wash bg-bad-wash text-bad'
                              }`}
                            >
                              {d.nivelRiesgo}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* SELLO Y ARCHIVADO EN EXPEDIENTE */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ds-primary-tint/15 bg-ds-primary-tint/5 p-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-ds-primary">
                    <ShieldCheck size={14} className="text-brass" />
                    <span>Folio de Integridad: {dictamenCruce.selloSha256.slice(0, 32)}...</span>
                  </div>
                  <div className="text-xs text-muted">
                    Score {dictamenCruce.scoreConsistencia}/100 &bull; Nivel de Riesgo:{' '}
                    {dictamenCruce.nivelRiesgoGlobal} &bull; Auditoría CFF Art. 28
                  </div>
                </div>

                {activeClient ? (
                  <Button
                    type="button"
                    variant="secondary"

                    disabled={isArchivingCruce || Boolean(archivedCruceHash)}
                    onClick={handleArchivarCruceEnExpediente}
                    className="text-xs"
                  >
                    {archivedCruceHash ? (
                      <>
                        <Check size={14} className="mr-1.5 text-ok" />
                        Archivado en Expediente
                      </>
                    ) : isArchivingCruce ? (
                      'Archivando...'
                    ) : (
                      <>
                        <FolderKanban size={14} className="mr-1.5 text-brass" />
                        Archivar Dictamen en {activeClient.nombre.slice(0, 20)}
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-sm italic text-muted">
                    Selecciona un cliente arriba para archivar este dictamen en su historial.
                  </span>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ═══ MODAL CÉDULA CONCENTRADORA (IMPRESIÓN CARTA) ═══ */}
      {cierreCalculado && (
        <CedulaConcentradoraModal
          isOpen={showCedulaModal}
          onClose={() => setShowCedulaModal(false)}
          cierre={cierreCalculado}
          despachoName={auth?.tenantName || 'Despacho Contable Especializado'}
        />
      )}

      {/* ═══ MODAL CÉDULA CRUCE DE JORNADA (IMPRESIÓN CARTA) ═══ */}
      {dictamenCruce && (
        <CedulaCruceJornadaModal
          isOpen={showCedulaCruceModal}
          onClose={() => setShowCedulaCruceModal(false)}
          dictamen={dictamenCruce}
          despachoName={auth?.tenantName || 'Despacho Contable Especializado'}
        />
      )}
    </div>
  );
}
