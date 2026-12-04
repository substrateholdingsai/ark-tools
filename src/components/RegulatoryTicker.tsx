/**
 * ARK LEDGER — Regulatory Ticker (Wall Street / Bloomberg Tape Style)
 *
 * Cinta horizontal compacta de alta densidad en el tope de la interfaz.
 * Comunica alertas regulatorias recibidas y referencias al catálogo de la suite.
 */

import { useState, useEffect } from 'react';
import { ShieldCheck, ExternalLink, X, Radio, Sparkles, ChevronRight, Info } from 'lucide-react';
import type { ToolId } from '@/App';
import { CATALOGO_2026, VALORES_POR_ID } from '@/data/valores-vigentes/catalogo';
import { TOTAL_HERRAMIENTAS } from '@/data/catalogo-herramientas';
import { Button, Chip } from './ds';

export interface RegulatoryEventItem {
  id: string;
  channel: string;
  source: string;
  source_url?: string;
  severity: 'critico' | 'alto' | 'medio' | 'bajo';
  title: string;
  summary: string;
  effective_date: string;
  laws_affected: string[];
  action_required?: string;
  created_at: string;
}

export interface RegulatoryTickerProps {
  onSelectTool?: (toolId: ToolId) => void;
  className?: string;
}

interface StaticToolGuarantee {
  id: string;
  type: 'tool_guarantee' | 'dof_catalog';
  label: string;
  headline: string;
  toolId?: ToolId;
  badgeText: string;
  badgeVariant: 'emerald' | 'gold' | 'blue';
  details?: {
    title: string;
    description: string;
    fundamento: string;
    cobertura: string;
  };
}

function valorCatalogado(id: string): string {
  const valor = VALORES_POR_ID.get(id)?.valor;
  if (typeof valor !== 'number') {
    throw new Error(`Falta el valor fiscal "${id}" en el catálogo vigente.`);
  }
  return valor.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const RESUMEN_FISCAL_2026 =
  `UMA $${valorCatalogado('UMA_DIARIA_2026')} · ` +
  `SMG $${valorCatalogado('SALARIO_MINIMO_GENERAL_2026')} · ` +
  `FRONTERA $${valorCatalogado('SALARIO_MINIMO_FRONTERA_2026')} · ` +
  `TOPE SBC $${valorCatalogado('TOPE_SBC_25_UMA_2026')} · ` +
  `RECARGOS ${valorCatalogado('TASA_RECARGOS_MORA_2026')}% · RESICO PF (consulte tarifa vigente)`;

const STATIC_SUITE_GUARANTEES: StaticToolGuarantee[] = [
  {
    id: 'tool_18_recargos',
    type: 'tool_guarantee',
    label: 'HERRAMIENTA #18',
    headline: `RECARGOS CFF ART. 17-A & 21: FACTOR INPC TRUNCADO A 4 DECIMALES (TASA LIF ${valorCatalogado('TASA_RECARGOS_MORA_2026')}% SIN DEFLACIÓN)`,
    toolId: 'recargos',
    badgeText: 'CFF VIGENTE',
    badgeVariant: 'gold',
    details: {
      title: 'Actualización y Recargos Fiscales (CFF Art. 17-A y 21)',
      description: `Motor determinista con tablas INPC oficiales del INEGI. Aplica factor truncado a cuatro decimales sin redondeo y respeta el principio de no deflación con recargos por mora al ${valorCatalogado('TASA_RECARGOS_MORA_2026')}% mensual.`,
      fundamento:
        'Art. 17-A y 21 del Código Fiscal de la Federación; Art. 8 Fracc. I penúltimo párrafo LIF.',
      cobertura: 'Herramienta de cálculo; verifica el resultado y su vigencia antes de usarlo.',
    },
  },
  {
    id: 'tool_19_modalidad40',
    type: 'tool_guarantee',
    label: 'HERRAMIENTA #19',
    headline: 'MODALIDAD 40 LSS 1973: MEDIDA TEMPORAL ACUERDO DOF 21/10/2026',
    toolId: 'modalidad40',
    badgeText: 'DOF 21/10/2026',
    badgeVariant: 'emerald',
    details: {
      title: 'Simulador Actuarial de Modalidad 40 IMSS',
      description:
        'Para nuevas incorporaciones aplica la medida temporal del Punto Cuarto del Acuerdo ACDO.AS2.HCT.101026/302.P.DG (DOF 21/10/2026): permite último SBC o hasta último SBC + 1 UMA, sujeto al mínimo SMG general. Conserva periodos contratados y excluye trabajadores independientes Art. 13-I; el alcance frente a la LSS y su Reglamento es materia de discusión jurídica.',
      fundamento:
        'LSS 1973 Arts. 167 y 171; LSS 1997 Arts. 168 y 218 a 221; Acuerdo ACDO.AS2.HCT.101026/302.P.DG, Punto Cuarto (DOF 21/10/2026).',
      cobertura: `Simulación actuarial con desglose mes a mes de cuota 2026 (${valorCatalogado('CUOTA_MODALIDAD_40_2026')}%) y análisis de ROI.`,
    },
  },
  {
    id: 'tool_20_atipicos_cfdi',
    type: 'tool_guarantee',
    label: 'HERRAMIENTA #20',
    headline: 'AUDITOR CFDI ATÍPICOS: BENFORD + METADATA SAT 4.0 SIN CONTINGENCIAS EFOS 69-B',
    toolId: 'auditor-cfdi-atipico',
    badgeText: 'METADATA SAT',
    badgeVariant: 'emerald',
    details: {
      title: 'Detector Forense de Comportamientos Atípicos en CFDI',
      description:
        'Análisis masivo de comprobantes 4.0/3.3 con verificación de la Ley de Benford en primeros dígitos, Z-Score de dispersión mensual, fraccionamiento de efectivo (Art. 27 LISR) y cotejo EFOS Art. 69-B.',
      fundamento: 'Art. 29, 29-A y 69-B del CFF; Art. 27 Fracc. III de la LISR.',
      cobertura: 'Dictamen pericial exportable a Excel y PDF con matriz de riesgo 5×5.',
    },
  },
  {
    id: 'tool_12_cruce_checador',
    type: 'tool_guarantee',
    label: 'HERRAMIENTA #12',
    headline: 'CRUCE LABORAL-FISCAL: LFT ART. 132 FRACC. VIII BIS (CHECADOR VS CFDI NÓMINA 1.2)',
    toolId: 'cierre-nomina',
    badgeText: 'LFT 132 VIGENTE',
    badgeVariant: 'blue',
    details: {
      title: 'Cruce Laboral-Fiscal Checador vs CFDI Nómina 1.2',
      description:
        'Cruce automático de registros biométricos/asistencia contra los comprobantes de nómina para blindar deducciones ante revisiones simultáneas SAT, IMSS y STPS.',
      fundamento: 'Art. 132 Fracción VIII Bis de la LFT; Guía de Llenado CFDI de Nómina SAT.',
      cobertura:
        'Detección de horas extras no timbradas, inconsistencias en faltas e incapacidades.',
    },
  },
  {
    id: 'tool_16_anexo24',
    type: 'tool_guarantee',
    label: 'HERRAMIENTA #16',
    headline:
      'CONCILIACIÓN ANEXO 24: GENERADOR DE PÓLIZAS CONTABLES CERO-CAPTURA (LAYOUT CONTPAQI/COI)',
    toolId: 'anexo24',
    badgeText: 'CFF ART. 28',
    badgeVariant: 'gold',
    details: {
      title: 'Conciliación Anexo 24 y Generación de Pólizas',
      description:
        'Procesamiento masivo de XML con filtrado estricto de facturas canceladas mediante Metadata SAT oficial y auto-asociación de cuentas para balanza mensual.',
      fundamento: 'Art. 28 del CFF y Anexo 24 de la Resolución Miscelánea Fiscal vigente.',
      cobertura: 'Exportación directa en CSV BOM UTF-8 compatible con Contpaqi y Aspel COI.',
    },
  },
  {
    id: 'catalogo_dof_oficial',
    type: 'dof_catalog',
    label: 'CATÁLOGO FISCAL 2026',
    headline: RESUMEN_FISCAL_2026,
    badgeText: `${CATALOGO_2026.length} VALORES`,
    badgeVariant: 'emerald',
    details: {
      title: 'Catálogo de Vigencias Fiscales y Laborales 2026',
      description:
        'Los valores enlazados al catálogo incluyen organismo, publicación y vigencia. Verifica cada fuente oficial antes de aplicar un cálculo.',
      fundamento:
        'DOF 10/01/2026 (UMA), DOF 19/12/2025 (Salarios Mínimos), RMF 2026 (Tarifas ISR).',
      cobertura: 'Consulta las fuentes y vigencias del catálogo fiscal central.',
    },
  },
];

export function RegulatoryTicker({ onSelectTool, className = '' }: RegulatoryTickerProps) {
  const [liveEvents, setLiveEvents] = useState<RegulatoryEventItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<{
    title: string;
    source: string;
    sourceUrl?: string;
    severity?: string;
    date?: string;
    summary: string;
    lawsAffected?: string[];
    actionRequired?: string;
    toolId?: ToolId;
  } | null>(null);

  // Ingesta asíncrona de eventos regulatorios de Sentinela Legal
  useEffect(() => {
    let isMounted = true;

    async function fetchEvents() {
      try {
        const res = await fetch('/api/regulatory/events?limit=8');
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; events?: RegulatoryEventItem[] };
        if (isMounted && data.ok && Array.isArray(data.events)) {
          setLiveEvents(data.events);
        }
      } catch {
        // En caso de modo offline o error de red, el ticker cicla con las garantías estáticas de la suite
      }
    }

    fetchEvents();
    // Refresco cada 3 minutos en producción/navegador para mantener el pulso en vivo
    let timer: any;
    if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'test') {
      timer = setInterval(fetchEvents, 180000);
    }
    return () => {
      isMounted = false;
      if (timer) clearInterval(timer);
    };
  }, []);

  const handleOpenEvent = (ev: RegulatoryEventItem) => {
    setSelectedItem({
      title: ev.title,
      source: ev.source,
      sourceUrl: ev.source_url,
      severity: ev.severity,
      date: ev.effective_date || ev.created_at,
      summary: ev.summary,
      lawsAffected: ev.laws_affected,
      actionRequired: ev.action_required,
    });
  };

  const handleOpenGuarantee = (g: StaticToolGuarantee) => {
    setSelectedItem({
      title: g.details?.title || g.headline,
      source: 'ARK LEDGER — Garantía de Blindaje Normativo',
      severity: 'vigente',
      summary: g.details?.description || g.headline,
      lawsAffected: g.details?.fundamento ? [g.details.fundamento] : undefined,
      actionRequired: g.details?.cobertura,
      toolId: g.toolId,
    });
  };

  const renderBadge = (variant: 'emerald' | 'gold' | 'blue' | 'rose', text: string) => {
    const classes =
      variant === 'rose'
        ? 'text-ds-error'
        : variant === 'gold'
          ? 'text-ds-warning'
          : variant === 'blue'
            ? 'text-ds-primary'
            : 'text-ds-success';

    return <Chip className={classes}>{text}</Chip>;
  };

  const renderItemsList = (isClone: boolean) => (
    <div
      className="flex shrink-0 items-center gap-8 pr-8"
      aria-hidden={isClone ? 'true' : undefined}
    >
      {/* 1. Alertas en vivo recibidas de Sentinela Legal */}
      {liveEvents.map((ev) => {
        const isCrit = ev.severity === 'critico';
        const isHigh = ev.severity === 'alto';
        const badgeVar = isCrit ? 'rose' : isHigh ? 'gold' : 'emerald';

        return (
          <button
            key={`${isClone ? 'clone' : 'orig'}-live-${ev.id}`}
            type="button"
            onClick={() => handleOpenEvent(ev)}
            className="group flex cursor-pointer items-center gap-2.5 text-left font-sans text-sm text-muted transition-colors hover:text-ink"
          >
            {renderBadge(badgeVar, `SENTINELA ${ev.channel.toUpperCase()}`)}
            <span className="text-xs group-hover:underline">{ev.title}</span>
            <span className="text-xs text-muted">●</span>
          </button>
        );
      })}

      {/* 2. Garantías de Blindaje y Actualización de la Suite */}
      {STATIC_SUITE_GUARANTEES.map((g) => (
        <button
          key={`${isClone ? 'clone' : 'orig'}-g-${g.id}`}
          type="button"
          onClick={() => handleOpenGuarantee(g)}
          className="group flex cursor-pointer items-center gap-2.5 text-left font-sans text-sm text-muted transition-colors hover:text-ink"
        >
          {renderBadge(g.badgeVariant, g.badgeText)}
          <span className="text-xs transition-colors group-hover:text-ds-primary">
            <span className="font-semibold text-muted">{g.label}:</span> {g.headline}
          </span>
          <span className="text-xs text-muted">●</span>
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div
        className={`relative z-40 flex h-8 w-full select-none items-center overflow-hidden border-b border-ds-hairline bg-surface text-muted ${className}`}
        role="region"
        aria-label="Cinta de inteligencia regulatoria en vivo DOF y SAT"
      >
        {/* Pin izquierdo: Radar DOF / SAT en vivo con pulso LED */}
        <div className="z-10 flex h-full shrink-0 items-center gap-2 border-r border-ds-hairline bg-surface px-3.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ds-success opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ds-success" />
          </span>
          <div className="flex items-center gap-1.5 font-sans text-xs font-semibold text-ds-success">
            <Radio size={11} className="animate-pulse text-ds-success" />
            <span>RADAR REGTECH</span>
          </div>
          <span className="hidden border-l border-ds-hairline pl-2 font-sans text-xs text-muted md:inline">
            DOF · SAT EN VIVO
          </span>
        </div>

        {/* Área de la cinta marquee infinita (Pausa suave al hover) */}
        <div className="relative flex h-full flex-1 items-center overflow-hidden">
          <div className="animate-ticker-marquee flex h-full cursor-pointer items-center py-0.5">
            {renderItemsList(false)}
            {renderItemsList(true)}
          </div>
        </div>

        {/* Pin derecho: Conteo de herramientas blindadas */}
        <div className="z-10 hidden h-full shrink-0 items-center gap-1.5 border-l border-ds-hairline bg-surface px-3 font-sans text-xs text-muted lg:flex">
          <ShieldCheck size={12} className="text-ds-success" />
          <span className="font-semibold text-ds-success">{TOTAL_HERRAMIENTAS}</span>
          <span>HERRAMIENTAS EN SUITE</span>
        </div>
      </div>

      {/* Modal / Detalle de la Alerta Normativa o Garantía */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="relative max-h-[calc(100dvh-2rem)] w-full max-w-lg space-y-4 overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-5 text-ink"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera del Modal */}
            <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-ds-canvas text-ds-success">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-xs font-semibold text-muted">
                      {selectedItem.source}
                    </span>
                    {selectedItem.severity && <Chip>{selectedItem.severity}</Chip>}
                  </div>
                  <h3 className="mt-0.5 font-sans text-base font-semibold leading-snug text-ink">
                    {selectedItem.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Cerrar ventana de alerta regulatoria"
                className="rounded-md p-2 text-muted transition-colors hover:bg-ds-canvas hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>

            {/* Contenido */}
            <div className="space-y-3 font-sans text-sm leading-normal text-muted">
              <p className="font-medium text-ink">{selectedItem.summary}</p>

              {selectedItem.lawsAffected && selectedItem.lawsAffected.length > 0 && (
                <div className="space-y-1 rounded-md border border-ds-hairline bg-ds-canvas p-3">
                  <span className="flex items-center gap-1.5 font-sans text-xs font-semibold text-ink">
                    <Info size={12} />
                    Fundamento Jurídico / Leyes Afectadas:
                  </span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedItem.lawsAffected.map((law, idx) => (
                      <span
                        key={idx}
                        className="rounded-md border border-ds-hairline bg-surface px-2 py-1 font-sans text-xs font-medium text-ink"
                      >
                        {law}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.actionRequired && (
                <div className="space-y-1 rounded-md border border-ds-warning bg-ds-canvas p-3">
                  <span className="flex items-center gap-1.5 font-sans text-xs font-semibold text-ds-warning">
                    <Sparkles size={12} />
                    Acción o Cobertura en la Suite:
                  </span>
                  <p className="text-sm text-ink">{selectedItem.actionRequired}</p>
                </div>
              )}

              {selectedItem.date && (
                <div className="text-right font-sans text-xs text-muted">
                  Vigencia / Registro: {selectedItem.date}
                </div>
              )}
            </div>

            {/* Botones de acción */}
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2">
              {selectedItem.sourceUrl ? (
                <a
                  href={selectedItem.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ds-primary hover:underline"
                >
                  <span>Consultar DOF / Fuente Oficial</span>
                  <ExternalLink size={13} />
                </a>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2">
                {selectedItem.toolId && onSelectTool && (
                  <Button
                    variant="primary"
                    onClick={() => {
                      const tId = selectedItem.toolId!;
                      setSelectedItem(null);
                      onSelectTool(tId);
                    }}
                  >
                    <span>Abrir Herramienta</span>
                    <ChevronRight size={14} />
                  </Button>
                )}

                <Button onClick={() => setSelectedItem(null)}>Cerrar</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
