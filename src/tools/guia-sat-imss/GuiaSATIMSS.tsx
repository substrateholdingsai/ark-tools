/**
 * ARK LEDGER — Guía Interactiva SAT / IMSS (Fase D: Compliance)
 *
 * Guía de 8 pasos para responder requerimientos, exhortos y actos de fiscalización.
 * Incluye motor de checklists, clasificación de actos, plazos clave y generador de borradores.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Search,
  X,
  FileText,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ACTOS_IMSS,
  ACTOS_SAT,
  GUIA_PASOS,
  PLAZOS_CLAVE,
  NOTAS_PLAZOS,
  type ActoFiscal,
  type PasoGuia,
} from '@/data/actos';
import { cn } from '@/lib/cn';
import { useAuth } from '@/hooks';
import { apiClient } from '@/lib/apiClient';
import { Button, Card, Chip, Field, SegmentedControl, Select } from '@/components/ds';
import { generarBorrador } from './lib/generarBorrador';

const STORAGE_KEY = 'ark.guia-sat-imss.checklist.v1';

export type FiltroAutoridad = 'todos' | 'SAT' | 'IMSS';

interface GuiaSATIMSSProps {
  onBack?: () => void;
}

function claveCheck(pasoId: number, index: number): string {
  return `${pasoId}:${index}`;
}

async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
    throw new Error('Clipboard API no disponible');
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  }
}

function descargarArchivo(nombre: string, contenido: string, tipo: string): void {
  const blob = new Blob([contenido], { type: `${tipo};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nombre;
  link.click();
  URL.revokeObjectURL(url);
}

function RiesgoBadge({ riesgo }: { riesgo: ActoFiscal['riesgo'] }) {
  const styles: Record<ActoFiscal['riesgo'], string> = {
    Bajo: 'border-ds-hairline bg-surface text-ds-success',
    Medio: 'border-ds-hairline bg-ds-canvas text-ds-warning',
    Alto: 'border-ds-hairline bg-ds-canvas font-bold text-ds-warning',
    Crítico: 'border-ds-hairline bg-ds-canvas font-bold text-ds-error',
  };

  return (
    <span
      className={cn(
        'rounded-full border px-2.5 py-1 font-sans text-xs font-semibold',
        styles[riesgo]
      )}
    >
      {riesgo}
    </span>
  );
}

function ActoCard({
  acto,
  onUsarEnBorrador,
}: {
  acto: ActoFiscal;
  onUsarEnBorrador: (codigo: string) => void;
}) {
  return (
    <article className="rounded-lg border border-ds-hairline bg-surface p-4 transition-colors hover:border-ds-primary">
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-ds-hairline bg-ds-canvas font-sans text-xs font-bold text-ds-primary">
          {acto.codigo.slice(0, 2)}
        </div>

        <RiesgoBadge riesgo={acto.riesgo} />
      </div>

      <h3 className="mt-3 font-sans text-sm font-bold leading-snug text-ink">{acto.titulo}</h3>

      <p className="mt-1 font-sans text-xs leading-normal text-muted">{acto.descripcion}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-full border border-ds-hairline bg-surface px-2 py-1 font-sans text-xs text-muted">
          {acto.codigo}
        </span>

        <span className="rounded-full border border-ds-hairline bg-ds-canvas px-2 py-1 font-sans text-xs text-muted">
          {acto.fundamento}
        </span>
      </div>

      <p className="mt-3 font-sans text-xs text-ink">
        <span className="font-bold">Acción:</span> {acto.accion}
      </p>

      <Button
        variant="secondary"
        fullWidth
        onClick={() => onUsarEnBorrador(acto.codigo)}
        className="mt-4"
      >
        Usar en borrador
      </Button>
    </article>
  );
}

export function GuiaSATIMSS({ onBack }: GuiaSATIMSSProps) {
  const { tenantId, userId, tenantName } = useAuth();
  const [sincronizandoD1, setSincronizandoD1] = useState(false);
  const [errorD1, setErrorD1] = useState('');

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroAutoridad>('todos');
  const [estadoFiltro, setEstadoFiltro] = useState('');
  const [pasoActivoId, setPasoActivoId] = useState(1);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const [actoSeleccionado, setActoSeleccionado] = useState(
    ACTOS_SAT[0]?.codigo ?? ACTOS_IMSS[0]?.codigo ?? ''
  );

  // 1. Cargar progreso de D1 al montar o cuando cambie de tenant
  useEffect(() => {
    if (!tenantId) return;

    let isMounted = true;
    setSincronizandoD1(true);
    setErrorD1('');

    apiClient.guia
      .getProgress(tenantId)
      .then((progress) => {
        if (!isMounted || !progress || progress.length === 0) return;

        const loadedChecks: Record<string, boolean> = {};
        progress.forEach((p) => {
          try {
            const parsed =
              typeof p.checklist_state === 'string'
                ? JSON.parse(p.checklist_state)
                : p.checklist_state;
            Object.assign(loadedChecks, parsed);
          } catch {
            // Ignorar
          }
        });

        if (Object.keys(loadedChecks).length > 0) {
          setChecks((prev) => ({ ...prev, ...loadedChecks }));
        }
      })
      .catch((err) => {
        console.error('[GuiaD1] No se pudo cargar el progreso:', err);
        if (isMounted) {
          setErrorD1(err instanceof Error ? err.message : 'No se pudo sincronizar el progreso.');
        }
      })
      .finally(() => {
        if (isMounted) setSincronizandoD1(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tenantId]);

  // 2. Guardar en localStorage de respaldo
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
    } catch {
      // noop
    }
  }, [checks]);

  // 3. Auto-save en D1 con debounce para el tenant activo
  useEffect(() => {
    if (!tenantId || !userId) return;

    const timer = setTimeout(() => {
      apiClient.guia
        .saveStep({
          tenant_id: tenantId,
          step_id: pasoActivoId,
          checklist_state: checks,
        })
        .catch((err) => {
          console.error('[GuiaD1] No se pudo guardar el progreso:', err);
          setErrorD1(err instanceof Error ? err.message : 'No se pudo guardar el progreso.');
        });
    }, 800);

    return () => clearTimeout(timer);
  }, [checks, pasoActivoId, tenantId, userId]);

  useEffect(() => {
    if (!modalAbierto) return;

    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setModalAbierto(false);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [modalAbierto]);

  const actosTodos = useMemo<ActoFiscal[]>(() => [...ACTOS_SAT, ...ACTOS_IMSS], []);

  const q = busqueda.trim().toLowerCase();

  const pasosVisibles = useMemo<PasoGuia[]>(() => {
    if (!q) return GUIA_PASOS;

    return GUIA_PASOS.filter((paso) => {
      const texto = [
        paso.titulo,
        paso.corto,
        paso.descripcion,
        paso.fundamento,
        ...paso.canales,
        ...paso.checklist,
      ]
        .join(' ')
        .toLowerCase();

      return texto.includes(q);
    });
  }, [q]);

  const actosVisibles = useMemo<ActoFiscal[]>(() => {
    return actosTodos.filter((acto) => {
      const coincideAutoridad = filtro === 'todos' || acto.autoridad === filtro;

      if (!q) return coincideAutoridad;

      const texto = [acto.titulo, acto.descripcion, acto.codigo, acto.fundamento, acto.accion]
        .join(' ')
        .toLowerCase();

      return coincideAutoridad && texto.includes(q);
    });
  }, [actosTodos, filtro, q]);

  const actosSat = actosVisibles.filter((acto) => acto.autoridad === 'SAT');
  const actosImss = actosVisibles.filter((acto) => acto.autoridad === 'IMSS');

  const pasoActivo: PasoGuia =
    GUIA_PASOS.find((paso) => paso.id === pasoActivoId) ?? (GUIA_PASOS[0] as PasoGuia);

  const totalChecks = useMemo(
    () => GUIA_PASOS.reduce((acc, paso) => acc + paso.checklist.length, 0),
    []
  );

  const completados = useMemo(() => {
    return GUIA_PASOS.reduce((acc, paso) => {
      return acc + paso.checklist.filter((_, index) => checks[claveCheck(paso.id, index)]).length;
    }, 0);
  }, [checks]);

  const avance = Math.round((completados / totalChecks) * 100);

  const avancePorPaso = useMemo(() => {
    return GUIA_PASOS.map((paso) => {
      const done = paso.checklist.filter((_, index) => checks[claveCheck(paso.id, index)]).length;

      return {
        id: paso.id,
        porcentaje: Math.round((done / paso.checklist.length) * 100),
      };
    });
  }, [checks]);

  const actoActivo: ActoFiscal =
    actosTodos.find((acto) => acto.codigo === actoSeleccionado) ?? (actosTodos[0] as ActoFiscal);

  const borrador = useMemo(() => {
    if (!actoActivo || !pasoActivo) return '';

    const checklistActivo = pasoActivo.checklist.filter(
      (_, index) => checks[claveCheck(pasoActivo.id, index)]
    );

    return generarBorrador({
      acto: actoActivo,
      paso: pasoActivo,
      checklistActivo,
      avance,
    });
  }, [actoActivo, pasoActivo, checks, avance]);

  const toggleCheck = (pasoId: number, index: number) => {
    const key = claveCheck(pasoId, index);

    setChecks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const marcarTodo = () => {
    const nextState: Record<string, boolean> = {};

    GUIA_PASOS.forEach((paso) => {
      paso.checklist.forEach((_, index) => {
        nextState[claveCheck(paso.id, index)] = true;
      });
    });

    setChecks(nextState);
  };

  const reiniciar = () => {
    setChecks({});
  };

  const copiarBorrador = async () => {
    const ok = await copiarTexto(borrador);
    setCopiado(ok);

    window.setTimeout(() => {
      setCopiado(false);
    }, 2200);
  };

  const descargarBorrador = () => {
    const nombre = `borrador_${actoActivo?.codigo ?? 'acto'}.txt`;
    descargarArchivo(nombre, borrador, 'text/plain');
  };

  const usarActoEnBorrador = (codigo: string) => {
    setActoSeleccionado(codigo);
    setModalAbierto(true);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="mb-6 inline-flex items-center gap-2 font-sans text-sm font-semibold text-ds-body-strong transition-colors hover:text-ink"
        >
          <ArrowLeft size={14} strokeWidth={2.5} />
          Volver al dashboard
        </button>
      )}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Chip>Fase D • Compliance</Chip>

            <Chip className="border-ds-primary bg-ds-primary-tint font-semibold text-ds-primary">
              SAT • IMSS
            </Chip>

            <Chip>8 pasos</Chip>

            {tenantName && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ds-hairline bg-ds-canvas px-3 py-1 font-sans text-xs font-semibold text-ds-body-strong">
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    sincronizandoD1 ? 'animate-pulse bg-ds-warning' : 'bg-ds-success'
                  )}
                />
                <span>
                  {sincronizandoD1
                    ? 'Sincronizando...'
                    : errorD1
                      ? 'Error de sincronización'
                      : `Despacho: ${tenantName}`}
                </span>
              </span>
            )}
          </div>
          {errorD1 && (
            <p role="alert" className="mt-2 font-sans text-sm text-ds-error">
              No se pudo sincronizar con el servidor: {errorD1}
            </p>
          )}

          <h1 className="mt-4 font-sans text-4xl font-bold leading-tight text-ink sm:text-5xl">
            Guía interactiva
            <span className="mt-1 block text-ds-primary">SAT / IMSS</span>
          </h1>

          <p className="mt-4 max-w-xl font-sans text-sm leading-normal text-muted">
            Qué hacer ante un exhorto o requerimiento del SAT o del IMSS: clasifica el acto, valida
            plazos, integra evidencia, define estrategia y genera un borrador de respuesta legal.
          </p>

          <div className="mt-6 max-w-xl">
            <Field htmlFor="guia-busqueda" label="Buscar en la guía">
              <div className="relative">
                <input
                  id="guia-busqueda"
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                  placeholder="Busca paso, fundamento, tipo de acto..."
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface pl-11 pr-4 font-sans text-sm text-ink outline-none transition-colors focus:border-ds-primary"
                />
                <Search
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                />
              </div>
            </Field>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SegmentedControl<FiltroAutoridad>
              label="Filtro por autoridad"
              value={filtro}
              onChange={(valor) => {
                setFiltro(valor);
                setEstadoFiltro(
                  `Filtro ${valor.toUpperCase()} • ${new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
                );
              }}
              options={[
                { value: 'todos', label: 'Todos' },
                { value: 'SAT', label: 'SAT' },
                { value: 'IMSS', label: 'IMSS' },
              ]}
              className="flex flex-wrap gap-2"
            />

            {estadoFiltro ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-ds-hairline bg-ds-canvas px-3 py-1.5 font-sans text-xs text-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-ds-primary" />
                {estadoFiltro}
              </span>
            ) : null}
          </div>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="font-sans text-sm font-semibold text-ds-body-strong">Resumen ejecutivo</p>

            <span className="rounded-full border border-ds-hairline bg-ds-canvas px-2.5 py-1 font-sans text-xs font-bold text-ds-primary">
              ARK CHECK
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-4">
            <div>
              <p className="font-sans text-4xl font-bold tabular-nums leading-none text-ink">
                {completados}
              </p>
              <p className="mt-1 font-sans text-xs text-muted">Tareas</p>
            </div>

            <div className="border-l border-ds-hairline pl-4">
              <p className="font-sans text-4xl font-bold tabular-nums leading-none text-ds-primary">
                {pasosVisibles.length}
              </p>
              <p className="mt-1 font-sans text-xs text-muted">Pasos</p>
            </div>

            <div className="border-l border-ds-hairline pl-4">
              <p className="font-sans text-4xl font-bold tabular-nums leading-none text-ink">
                {avance}%
              </p>
              <p className="mt-1 font-sans text-xs text-muted">Avance</p>
            </div>
          </div>

          <div className="mt-6 rounded-md border border-ds-hairline bg-ds-primary-tint p-4">
            <p className="flex items-center gap-1.5 font-sans text-sm font-semibold text-ink">
              <Sparkles size={14} className="text-ds-primary" />
              Regla de oro ARK
            </p>
            <p className="mt-1 font-sans text-xs leading-normal text-ds-body-strong">
              Nunca contestes sin clasificar. Contesta exacto, prueba pertinente y conserva acuse.
            </p>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button variant="secondary" fullWidth onClick={reiniciar}>
              <RotateCcw size={14} />
              Reiniciar sesión
            </Button>

            <Button variant="secondary" fullWidth onClick={() => setModalAbierto(true)}>
              <FileText size={14} />
              Generar borrador
            </Button>
          </div>

          <p className="mt-3 text-center font-sans text-xs text-muted">
            Estado local • Exporta el borrador para conservar evidencia
          </p>
        </Card>
      </section>

      <section className="mt-10">
        <div className="grid gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {pasosVisibles.map((paso) => {
            const done = paso.checklist.filter(
              (_, index) => checks[claveCheck(paso.id, index)]
            ).length;

            const isActive = paso.id === pasoActivoId;

            return (
              <button
                key={paso.id}
                type="button"
                onClick={() => setPasoActivoId(paso.id)}
                aria-current={isActive ? 'step' : undefined}
                className={cn(
                  'rounded-lg border p-4 text-left transition-colors',
                  isActive
                    ? 'border-ds-primary bg-ds-primary-tint'
                    : 'border-ds-hairline bg-surface hover:border-ds-primary'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'grid h-7 w-7 place-items-center rounded-full font-sans text-xs font-bold tabular-nums',
                      isActive
                        ? 'border border-ds-primary bg-surface text-ds-primary'
                        : 'border border-ds-hairline bg-ds-canvas text-ds-body-strong'
                    )}
                  >
                    {paso.id}
                  </span>

                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 font-sans text-xs font-semibold tabular-nums',
                      isActive ? 'bg-surface text-ds-primary' : 'bg-ds-canvas text-muted'
                    )}
                  >
                    {done}/{paso.checklist.length}
                  </span>
                </div>

                <p
                  className={cn(
                    'mt-3 font-sans text-sm font-semibold leading-snug',
                    isActive ? 'text-ds-primary' : 'text-ink'
                  )}
                >
                  {paso.titulo}
                </p>

                <p
                  className={cn(
                    'mt-1 font-sans text-xs leading-normal',
                    isActive ? 'text-ds-body-strong' : 'text-muted'
                  )}
                >
                  {paso.corto}
                </p>
              </button>
            );
          })}
        </div>

        {pasosVisibles.length === 0 ? (
          <div className="mt-4 rounded-md border border-ds-hairline bg-ds-canvas p-4 font-sans text-sm text-muted">
            Sin resultados para la búsqueda actual en los 8 pasos.
          </div>
        ) : null}
      </section>

      <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-sans text-xs font-semibold text-muted">
                  PASO {pasoActivo.id} / 08
                </span>

                <span className="h-1 w-1 rounded-full bg-ds-border-input" />

                <Chip>{pasoActivo.fundamento}</Chip>
              </div>

              <h2 className="mt-2 font-sans text-3xl font-bold leading-tight text-ink">
                {pasoActivo.titulo}
              </h2>

              <p className="mt-3 max-w-xl font-sans text-sm leading-normal text-muted">
                {pasoActivo.descripcion}
              </p>
            </div>

            <div className="hidden text-right sm:block">
              <p className="font-sans text-5xl font-bold tabular-nums leading-none text-ds-primary">
                {String(pasoActivo.id).padStart(2, '0')}
              </p>
              <p className="mt-1 font-sans text-xs text-muted">ARK STEP</p>
            </div>
          </div>

          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {pasoActivo.canales.map((canal) => (
              <div
                key={canal}
                className="flex items-center gap-2 rounded-md border border-ds-hairline bg-surface px-3 py-2.5 font-sans text-sm text-ink"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-ds-primary" />
                {canal}
              </div>
            ))}
          </div>

          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-4">
              <h3 className="font-sans text-sm font-semibold text-ink">Checklist operativo</h3>

              <span className="font-sans text-xs tabular-nums text-muted">
                {
                  pasoActivo.checklist.filter(
                    (_, index) => checks[claveCheck(pasoActivo.id, index)]
                  ).length
                }
                /{pasoActivo.checklist.length} completadas
              </span>
            </div>

            <div className="space-y-2.5">
              {pasoActivo.checklist.map((item, index) => {
                const key = claveCheck(pasoActivo.id, index);
                const checked = Boolean(checks[key]);

                return (
                  <label
                    key={key}
                    className={cn(
                      'group flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3.5 transition-colors',
                      checked
                        ? 'border-ds-primary bg-ds-primary-tint'
                        : 'border-ds-hairline bg-surface hover:bg-ds-canvas'
                    )}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={checked}
                      onChange={() => toggleCheck(pasoActivo.id, index)}
                    />

                    <span
                      className={cn(
                        'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors',
                        checked
                          ? 'border-ds-primary bg-surface text-ds-primary'
                          : 'border-ds-border-input bg-surface text-transparent'
                      )}
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>

                    <span className="font-sans text-sm leading-normal text-ink">{item}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
              <p className="font-sans text-sm font-semibold text-ink">Tip ARK</p>
              <p className="mt-2 font-sans text-xs leading-normal text-muted">{pasoActivo.tip}</p>
            </div>

            <div className="rounded-md border border-ds-hairline bg-surface p-4">
              <p className="font-sans text-sm font-semibold text-ink">Acción rápida</p>

              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setModalAbierto(true)}>
                  Usar en borrador
                </Button>

                <Button
                  variant="secondary"
                  onClick={() => setPasoActivoId(Math.min(8, pasoActivo.id + 1))}
                >
                  Siguiente paso
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <aside className="space-y-6">
          <div
            data-testid="guia-plazos-clave"
            className="rounded-lg border border-ds-hairline bg-ds-canvas p-6"
          >
            <p className="font-sans text-sm font-semibold text-ink">
              Plazos clave • no negociables
            </p>

            <div className="mt-4 space-y-3">
              {PLAZOS_CLAVE.map((plazo) => (
                <div
                  key={plazo.id}
                  className={cn(
                    'flex items-center justify-between rounded-md border px-4 py-3',
                    plazo.destacado
                      ? 'border-ds-primary bg-surface'
                      : 'border-ds-hairline bg-surface'
                  )}
                >
                  <div>
                    <p className="font-sans text-sm font-bold text-ink">
                      {plazo.autoridad} • {plazo.concepto}
                    </p>
                    <p className="font-sans text-xs text-muted">{plazo.fundamento}</p>
                  </div>

                  <div className="text-right">
                    <p className="font-sans text-xl font-bold tabular-nums leading-none text-ink">
                      {plazo.prefijo ?? ''}
                      {plazo.cantidad}
                    </p>
                    <p className="font-sans text-xs text-ds-body-strong">{plazo.unidad}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1">
              {NOTAS_PLAZOS.map((nota) => (
                <p key={nota} className="font-sans text-xs leading-normal text-muted">
                  * {nota}
                </p>
              ))}
            </div>
          </div>

          <Card className="p-6">
            <p className="font-sans text-sm font-semibold text-ink">Progreso por fase</p>

            <div className="mt-4 space-y-3">
              {avancePorPaso.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <span className="w-6 font-sans text-xs tabular-nums text-muted">
                    {String(item.id).padStart(2, '0')}
                  </span>

                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ds-hairline">
                    <div
                      className="h-full rounded-full bg-ds-primary transition-all"
                      style={{ width: `${item.porcentaje}%` }}
                    />
                  </div>

                  <span className="w-8 text-right font-sans text-xs tabular-nums text-muted">
                    {item.porcentaje}%
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" fullWidth onClick={reiniciar}>
                Reiniciar
              </Button>

              <Button variant="secondary" fullWidth onClick={marcarTodo}>
                Marcar todo
              </Button>
            </div>

            <p className="mt-3 text-center font-sans text-xs text-muted">
              El avance se guarda localmente en este navegador.
            </p>
          </Card>
        </aside>
      </section>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-sans text-2xl font-bold text-ink">Tipos de actos más comunes</h2>
            <p className="mt-2 max-w-xl font-sans text-sm leading-normal text-muted">
              Clasifica antes de contestar. Cada acto tiene riesgo, fundamento y respuesta distinta.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ds-hairline bg-surface px-3 py-1.5 font-sans text-xs text-ds-body-strong">
              <span className="h-2 w-2 rounded-full bg-ds-success" />
              Bajo
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-ds-hairline bg-surface px-3 py-1.5 font-sans text-xs text-ds-body-strong">
              <span className="h-2 w-2 rounded-full bg-ds-warning" />
              Medio / Alto
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-ds-hairline bg-surface px-3 py-1.5 font-sans text-xs text-ds-body-strong">
              <span className="h-2 w-2 rounded-full bg-ds-error" />
              Crítico
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filtro !== 'IMSS' && actosSat.length > 0 ? (
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md bg-ds-primary-tint font-sans text-xs font-bold text-ds-primary">
                    SAT
                  </div>

                  <div>
                    <p className="font-sans text-base font-bold leading-none text-ink">SAT</p>
                    <p className="mt-1 font-sans text-xs text-muted">CFF • 4 actos críticos</p>
                  </div>
                </div>

                <Chip>Vigilancia profunda</Chip>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {actosSat.map((acto) => (
                  <ActoCard key={acto.codigo} acto={acto} onUsarEnBorrador={usarActoEnBorrador} />
                ))}
              </div>
            </Card>
          ) : null}

          {filtro !== 'SAT' && actosImss.length > 0 ? (
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md border border-ds-hairline bg-ds-canvas font-sans text-xs font-bold text-ink">
                    IMSS
                  </div>

                  <div>
                    <p className="font-sans text-base font-bold leading-none text-ink">IMSS</p>
                    <p className="mt-1 font-sans text-xs text-muted">LSS • 4 actos críticos</p>
                  </div>
                </div>

                <Chip>Seguridad social</Chip>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {actosImss.map((acto) => (
                  <ActoCard key={acto.codigo} acto={acto} onUsarEnBorrador={usarActoEnBorrador} />
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        {actosVisibles.length === 0 ? (
          <div className="mt-4 rounded-md border border-ds-hairline bg-ds-canvas p-4 font-sans text-sm text-muted">
            Sin resultados para la búsqueda o filtro actual en actos SAT / IMSS.
          </div>
        ) : null}
      </section>

      <section className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div
          data-testid="guia-regla-oro"
          className="rounded-lg border border-ds-hairline bg-surface p-6"
        >
          <span className="inline-flex rounded-full border border-ds-hairline bg-ds-primary-tint px-3 py-1 font-sans text-xs font-semibold text-ds-primary">
            Regla de oro ARK Systems
          </span>

          <h3 className="mt-4 max-w-xl font-sans text-2xl font-bold leading-tight text-ink">
            Contesta exacto, prueba pertinente, conserva acuse.
          </h3>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
              <p className="font-sans text-sm font-bold text-ink">1. Exacto</p>
              <p className="mt-1 font-sans text-xs leading-normal text-muted">
                Solo lo pedido. Nada de anexos voluntarios que amplíen la revisión.
              </p>
            </div>

            <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
              <p className="font-sans text-sm font-bold text-ink">2. Pertinente</p>
              <p className="mt-1 font-sans text-xs leading-normal text-muted">
                Prueba que desvirtúa directamente. Papeles de trabajo, no capturas sueltas.
              </p>
            </div>

            <div className="rounded-md border border-ds-primary bg-ds-primary-tint p-4">
              <p className="font-sans text-sm font-bold text-ink">3. Acuse</p>
              <p className="mt-1 font-sans text-xs leading-normal text-ds-body-strong">
                Sin acuse, no exististe. Guarda folio, sello y fecha en expediente único.
              </p>
            </div>
          </div>
        </div>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-md border border-ds-hairline bg-ds-canvas font-sans text-xs font-bold text-ds-primary">
              TXT
            </div>

            <div>
              <p className="font-sans text-base font-bold text-ink">Genera tu borrador</p>
              <p className="font-sans text-xs text-muted">
                Sin backend • Copiar, exportar y compartir
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <Field htmlFor="acto-seleccionado" label="Tipo de acto seleccionado">
              <Select
                id="acto-seleccionado"
                value={actoSeleccionado}
                onChange={(event) => setActoSeleccionado(event.target.value)}
              >
                {actosTodos.map((acto) => (
                  <option key={acto.codigo} value={acto.codigo}>
                    {acto.autoridad} — {acto.titulo}
                  </option>
                ))}
              </Select>
            </Field>

            <Button variant="primary" fullWidth onClick={() => setModalAbierto(true)}>
              <FileText size={16} />
              Generar borrador
            </Button>

            <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3 font-sans text-xs leading-normal text-ds-body-strong">
              Al generar, se usa tu avance actual ({avance}%) y el paso {pasoActivo.id}. El borrador
              se abre como vista previa local para copiar o descargar TXT. Sin envío automático.
            </div>
          </div>
        </Card>
      </section>

      {modalAbierto ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guia-borrador-titulo"
        >
          <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-lg border border-ds-hairline bg-surface sm:rounded-lg">
            <div className="flex items-start justify-between gap-4 border-b border-ds-hairline p-6">
              <div>
                <p id="guia-borrador-titulo" className="font-sans text-base font-bold text-ink">
                  Borrador de respuesta • Vista previa local
                </p>

                <p className="mt-1 font-sans text-xs text-muted">
                  Basado en Paso {pasoActivo.id}: {pasoActivo.titulo} •{' '}
                  {actoActivo?.titulo ?? 'Acto seleccionado'} • Progreso {avance}%
                </p>
              </div>

              <Button
                variant="secondary"
                onClick={() => setModalAbierto(false)}
                aria-label="Cerrar borrador"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full p-0"
              >
                <X size={16} />
              </Button>
            </div>

            <div className="overflow-auto p-6">
              <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
                <pre className="select-all whitespace-pre-wrap font-sans text-sm leading-normal text-ink">
                  {borrador}
                </pre>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <Button variant="secondary" fullWidth onClick={copiarBorrador}>
                  {copiado ? (
                    <>
                      <Check size={16} className="text-ds-success" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy size={16} />
                      <span>Copiar borrador</span>
                    </>
                  )}
                </Button>

                <Button variant="secondary" fullWidth onClick={descargarBorrador}>
                  <Download size={16} />
                  <span>Descargar TXT</span>
                </Button>

                <Button variant="secondary" fullWidth onClick={() => setModalAbierto(false)}>
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default GuiaSATIMSS;
