/**
 * ARK LEDGER — Calculadora ISN 2026
 * Componente Principal
 *
 * Ensambla los 4 componentes del Día 3:
 *   1. EstadoSelector  — selección de entidad
 *   2. BaseInput       — input de base gravable
 *   3. PercepcionesTable — tabla editable
 *   4. ResumenISN      — card dorada con total
 *
 * Estado local:
 *   - estado: Estado seleccionado (default CDMX)
 *   - conceptos: ConceptoPercepcion[] (default del día 1)
 *   - baseGravable: string (input manual, sincronizado con tabla)
 *   - toast: mensaje temporal de confirmación
 */

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { AlertTriangle, ArrowLeft, Check } from 'lucide-react';
import { EstadoSelector, BaseInput, PercepcionesTable, ResumenISN } from './components';
import { Button, Card, Checkbox, Field, Select } from '@/components/ds';
import { useExpediente } from '@/context/ExpedienteContext';
import { ExpedienteToolBanner } from '@/components/ExpedienteToolBanner';
import { CONCEPTOS_DEFAULT, getEstadoById, ESTADO_DEFAULT_ID } from './data/estados';
import { calcularResultadoISN, formatearMXN } from './lib/calcularISN';
import { descargarCSV } from './lib/exportarCSV';
import { descargarCedulaAafy } from './lib/exportarCedulaAafy';
import type { ConceptoPercepcion, EjercicioISN, Estado, OpcionesISN } from './types';

interface CalculadoraISNProps {
  /** Callback al volver al dashboard (opcional) */
  onBack?: () => void;
}

export function CalculadoraISN({ onBack }: CalculadoraISNProps) {
  // ─────────────────────────────────────────────────────────────
  // ESTADO
  // ─────────────────────────────────────────────────────────────
  const [estado, setEstado] = useState<Estado>(() => getEstadoById(ESTADO_DEFAULT_ID));
  const [conceptos, setConceptos] = useState<ConceptoPercepcion[]>(CONCEPTOS_DEFAULT);
  const [ejercicio, setEjercicio] = useState<EjercicioISN>(2026);
  const [numEmpleados, setNumEmpleados] = useState<number>(15);
  const [esMicroPequena2026, setEsMicroPequena2026] = useState<boolean>(true);
  const [esGobiernoEstatal, setEsGobiernoEstatal] = useState<boolean>(false);
  const [aplica27A, setAplica27A] = useState<boolean>(false);

  // Base gravable como string para permitir edición libre
  const [baseGravableStr, setBaseGravableStr] = useState<string>(() => {
    const suma = CONCEPTOS_DEFAULT.reduce((s, c) => s + c.gravado, 0);
    return String(suma);
  });

  // Toast de confirmación (para "Copiado" o "Excel generado")
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const opcionesISN: OpcionesISN = useMemo(
    () =>
      estado.id === 'YUC'
        ? {
            ejercicio,
            numEmpleados,
            esMicroPequena2026,
            esGobiernoEstatal,
            aplica27A,
          }
        : { ejercicio, numEmpleados },
    [estado.id, ejercicio, numEmpleados, esMicroPequena2026, esGobiernoEstatal, aplica27A]
  );

  // Cálculo del resultado usando el hook useMemo
  const resultado = useMemo(
    () => calcularResultadoISN(conceptos, estado, opcionesISN),
    [conceptos, estado, opcionesISN]
  );

  const { activeClient } = useExpediente();

  // Auto-hidratar con datos del cliente/empresa activa
  useEffect(() => {
    if (activeClient && activeClient.salario_diario > 0) {
      const nominaMensual = Math.round(activeClient.salario_diario * 30 * 100) / 100;
      setConceptos([
        {
          id: 1,
          concepto: `Nómina (${activeClient.nombre})`,
          gravado: nominaMensual,
          exento: 0,
        },
      ]);
      setBaseGravableStr(String(nominaMensual));
    }
  }, [activeClient]);

  // ─────────────────────────────────────────────────────────────
  // EFECTOS
  // ─────────────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) {
        window.clearTimeout(toastTimer.current);
      }
    };
  }, []);

  // ─────────────────────────────────────────────────────────────
  // HANDLERS
  // ─────────────────────────────────────────────────────────────

  /**
   * Muestra un toast temporal.
   */
  const mostrarToast = useCallback((mensaje: string) => {
    setToast(mensaje);
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      toastTimer.current = null;
    }, 3000);
  }, []);

  /**
   * Actualiza un monto (gravado o exento) de un concepto.
   * También actualiza la base gravable si estamos editando gravados.
   */
  const handleMontoChange = useCallback(
    (id: number, campo: 'gravado' | 'exento', valor: number) => {
      setConceptos((prev) => {
        const nuevos = prev.map((c) => (c.id === id ? { ...c, [campo]: valor } : c));
        // Si cambió el gravado, sincronizamos la base gravable
        if (campo === 'gravado') {
          const suma = nuevos.reduce((s, c) => s + c.gravado, 0);
          setBaseGravableStr(String(suma));
        }
        return nuevos;
      });
    },
    []
  );

  /**
   * Actualiza el nombre de un concepto.
   */
  const handleConceptoChange = useCallback((id: number, concepto: string) => {
    setConceptos((prev) => prev.map((c) => (c.id === id ? { ...c, concepto } : c)));
  }, []);

  /**
   * Añade un nuevo concepto vacío.
   */
  const handleAddConcepto = useCallback(() => {
    setConceptos((prev) => {
      const nuevoId = Math.max(0, ...prev.map((c) => c.id)) + 1;
      return [...prev, { id: nuevoId, concepto: 'Nuevo concepto', gravado: 0, exento: 0 }];
    });
  }, []);

  /**
   * Elimina un concepto por ID.
   * No permite eliminar el último (debe quedar al menos uno).
   */
  const handleRemoveConcepto = useCallback((id: number) => {
    setConceptos((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((c) => c.id !== id);
    });
  }, []);

  /**
   * Cambia el estado y actualiza la base gravable.
   */
  const handleEstadoChange = useCallback((nuevoEstado: Estado) => {
    setEstado(nuevoEstado);
  }, []);

  /**
   * Exporta el resultado actual a CSV.
   */
  const handleExport = useCallback(() => {
    descargarCSV({ estado, conceptos, resultado });
    mostrarToast(`✓ Excel generado: ISN ${estado.corto} ${formatearMXN(resultado.isn)}`);
  }, [estado, conceptos, resultado, mostrarToast]);

  /**
   * Exporta la Cédula Oficial AAFY (Yucatán 3.75% bruto / 3.0% neto MIPyME 2026).
   */
  const handleExportAafy = useCallback(() => {
    // Worker count REQUIRED for Decreto 147/2025 stimulus claim in 2026 micro/pequeña
    if (
      ejercicio === 2026 &&
      resultado.regimen === 'micro_pequena' &&
      (!numEmpleados || numEmpleados <= 0)
    ) {
      mostrarToast('Worker count is required for Decreto 147 stimulus — enter number of employees');
      return;
    }
    descargarCedulaAafy({
      estado,
      conceptos,
      resultado,
      ejercicio,
      razonSocial: activeClient?.nombre || undefined,
      rfc: activeClient?.rfc || undefined,
      numEmpleados,
      numEmpleadosSubordinados: undefined,
      numEmpleadosAsimilados: undefined,
    });
    mostrarToast(
      `✓ Cédula AAFY generada: Yucatán 3.75% bruto / 3.0% neto MIPyME 2026 (${formatearMXN(resultado.isnNeto)})`
    );
  }, [estado, conceptos, resultado, ejercicio, activeClient, numEmpleados, mostrarToast]);

  const handleCargarDemoYucatan = useCallback(() => {
    setEstado(getEstadoById('YUC'));
    setEjercicio(2026);
    setNumEmpleados(15);
    setEsMicroPequena2026(true);
    setEsGobiernoEstatal(false);
    setAplica27A(false);
    setConceptos([
      {
        id: 1,
        concepto: 'Nómina gravada (15 empleados Pequeña Empresa)',
        gravado: 250000,
        exento: 0,
      },
    ]);
    setBaseGravableStr('250000');
    mostrarToast('✓ Demo Yucatán 2026 cargada: 15 empleados, $250,000 → $7,500 neto');
  }, [mostrarToast]);

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10 md:px-10">
      {/* Botón de volver (opcional) */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex min-h-10 items-center gap-2 font-sans text-sm font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft size={14} strokeWidth={2.5} />
          Volver al dashboard
        </button>
      )}

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-sans text-2xl font-semibold leading-[1.3] text-ink">
            Calculadora ISN 2026
          </h1>
          <p className="mt-1 max-w-[64ch] font-sans text-sm leading-normal text-muted">
            Impuesto Sobre Nómina en los 32 estados. Tasas oficiales 2026, cálculo en tiempo real y
            exportación a Excel.
          </p>
        </div>
        <Button onClick={handleCargarDemoYucatan}>Demo YUC 15 emp ($250k)</Button>
      </header>

      {/* Sincronización con Expediente Único (Sprint 9) */}
      <div className="mb-8">
        <ExpedienteToolBanner
          toolId="isn"
          titulo={`Determinación de ISN — ${estado.nombre}`}
          inputs={{ estado: estado.id, baseGravable: baseGravableStr, conceptos }}
          outputs={resultado as unknown as Record<string, unknown>}
        />
      </div>

      {/* Grid de dos columnas: entrada + resultado */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,460px)]">
        {/* COLUMNA IZQUIERDA: Entradas */}
        <div className="min-w-0 space-y-6">
          <EstadoSelector value={estado} onChange={handleEstadoChange} />

          {estado.id === 'YUC' && (
            <Card title="Ejercicio, Plantilla y Estímulos Fiscales" step={2}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field htmlFor="isn-ejercicio" label="Ejercicio Fiscal">
                  <Select
                    id="isn-ejercicio"
                    value={ejercicio}
                    onChange={(e) => setEjercicio(Number(e.target.value) as EjercicioISN)}
                  >
                    <option value={2026}>2026 (vigente)</option>
                    <option value={2025}>2025 (histórico)</option>
                  </Select>
                </Field>

                <Field htmlFor="isn-empleados" label="Número de empleados (0–999)">
                  <input
                    id="isn-empleados"
                    type="number"
                    min={0}
                    max={999}
                    value={numEmpleados}
                    onChange={(e) =>
                      setNumEmpleados(Math.max(0, Math.min(999, Number(e.target.value) || 0)))
                    }
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-right font-sans text-sm tabular-nums text-ink"
                  />
                  <div className="mt-1 font-sans text-xs text-muted">
                    {numEmpleados >= 1 && numEmpleados <= 10
                      ? 'Microempresa (1–10 trabajadores)'
                      : numEmpleados >= 11 && numEmpleados <= 50
                        ? 'Pequeña empresa (11–50 trabajadores)'
                        : numEmpleados > 50
                          ? 'Mediana / Grande (>50 trabajadores — sin estímulo Decreto 147/2025)'
                          : 'Sin empleados capturados'}
                  </div>
                </Field>
              </div>

              <div className="mt-4 space-y-3 border-t border-ds-hairline pt-4">
                <Checkbox
                  id="isn-micro-pequena"
                  checked={esMicroPequena2026}
                  onChange={(e) => setEsMicroPequena2026(e.target.checked)}
                  disabled={ejercicio !== 2026 || esGobiernoEstatal}
                  label="Micro / pequeña empresa 2026"
                  help="(1–50 empleados, Decreto 147/2025: estímulo −0.75%, tasa neta 3.0%)"
                />

                <Checkbox
                  id="isn-gobierno-estatal"
                  checked={esGobiernoEstatal}
                  onChange={(e) => setEsGobiernoEstatal(e.target.checked)}
                  label="Empleado de gobierno estatal"
                  help="(+1% adicional Art. 24 párr. 2 LGHY → 4.75% bruto; estímulo no confirmado)"
                />

                <Checkbox
                  id="isn-27a"
                  checked={aplica27A}
                  onChange={(e) => setAplica27A(e.target.checked)}
                  label="Exención 1er año Art. 27-A LGHY"
                  help="(no acumulable con Decreto 147/2025)"
                />

                {esGobiernoEstatal && (
                  <div className="flex items-start gap-2 rounded-md border border-ds-warning bg-ds-canvas p-3 font-sans text-[13px] text-ds-warning">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      <strong>Estímulo no confirmado para gobierno estatal:</strong> Se aplica la
                      tasa bruta del 4.75% (3.75% + 1% Art. 24) sin descuento del Decreto 147/2025
                      hasta confirmación de la AAFY.
                    </span>
                  </div>
                )}
              </div>
            </Card>
          )}

          <BaseInput
            value={baseGravableStr}
            onChange={setBaseGravableStr}
            sumaTabla={resultado.baseGravable}
            totalExento={resultado.totalExento}
            step={estado.id === 'YUC' ? 3 : 2}
          />

          <PercepcionesTable
            conceptos={conceptos}
            onChange={handleMontoChange}
            onConceptoChange={handleConceptoChange}
            onAdd={handleAddConcepto}
            onRemove={handleRemoveConcepto}
            step={estado.id === 'YUC' ? 4 : 3}
          />
        </div>

        {/* COLUMNA DERECHA: Resultado (sticky en desktop) */}
        <div className="space-y-4 lg:sticky lg:top-[88px]">
          <ResumenISN
            resultado={resultado}
            estado={estado}
            onExport={handleExport}
            onExportAafy={handleExportAafy}
          />

          {/* Nota informativa */}
          <div className="rounded-lg border border-ds-hairline bg-surface p-4 font-sans text-xs leading-normal text-muted">
            <strong className="text-ink">Nota:</strong> Cálculo informativo. Las tasas pueden
            incluir sobretasas estatales (ej. BC, CHIH). Verifica retención y fecha de pago en el
            portal tributario estatal. No sustituye asesoría fiscal.
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-6 z-40 flex items-center gap-3 rounded-lg bg-ink px-4 py-3 text-white"
        >
          <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ds-success">
            <Check size={14} strokeWidth={3} className="text-white" />
          </div>
          <div className="font-sans text-xs font-medium">{toast}</div>
        </div>
      )}
    </div>
  );
}

export default CalculadoraISN;
