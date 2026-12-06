// src/tools/mapa-activos/MapaActivos.tsx

import { useState, useMemo } from 'react';
import {
  CONDUCTAS_AV,
  AUTORIDADES_AV,
  TIMELINE_REGULATORIO_AV,
  UMBRALES_REPORTE_AV,
  FRONTERA_LEGAL_AV,
  MARCOS_LEGALES_AV,
  GRAVEDADES_AV,
  RESUMEN_MAPA_AV,
  AVISO_LEGAL_AV,
  FILOSOFIA_AV,
  FUENTES_AV,
} from '@/data/conductas';
import type { GravedadAV, MarcoLegalAV } from '@/data/conductas';
import { BadgeGold } from '@/components/ui';
import { Button, Select } from '@/components/ds';

interface MapaActivosProps {
  onBack?: () => void;
}

type FiltroMarco = MarcoLegalAV | 'TODOS';
type FiltroGravedad = GravedadAV | 'TODAS';

function estiloGravedad(gravedad: GravedadAV): string {
  switch (gravedad) {
    case 'CRITICA_MAX':
      return 'bg-ds-primary text-white ring-2 ring-ds-primary-tint';
    case 'CRITICA':
      return 'bg-ds-primary text-white';
    case 'ALTA':
      return 'bg-ds-primary-tint text-ds-primary';
    case 'MEDIA':
      return 'bg-ds-canvas text-muted';
    case 'FUTURA':
      return 'bg-ds-canvas text-muted border border-dashed border-line';
    default:
      return 'bg-ds-canvas text-muted';
  }
}

function etiquetaGravedad(gravedad: GravedadAV): string {
  switch (gravedad) {
    case 'CRITICA_MAX':
      return 'CRÍTICA MAX';
    case 'CRITICA':
      return 'CRÍTICA';
    case 'ALTA':
      return 'ALTA';
    case 'MEDIA':
      return 'MEDIA';
    case 'FUTURA':
      return 'FUTURA';
    default:
      return gravedad;
  }
}

function ConductaCard({
  conducta,
  expandido,
  onToggle,
}: {
  conducta: (typeof CONDUCTAS_AV)[number];
  expandido: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="w-full rounded-lg border border-line bg-surface p-5 text-left transition-colors hover:border-ds-primary/30"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ds-canvas font-sans text-xs font-bold text-ds-primary">
            {String(conducta.id).padStart(2, '0')}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-sans text-xs font-bold ${estiloGravedad(conducta.gravedad)}`}
          >
            {etiquetaGravedad(conducta.gravedad)}
          </span>
        </div>
        {conducta.noIgnorable && (
          <span className="rounded-full bg-ds-primary px-2 py-0.5 font-sans text-xs font-bold text-white">
            NO IGNORAR
          </span>
        )}
      </div>

      <h3 className="mt-3 font-sans text-sm font-semibold leading-normal text-ink">
        {conducta.conducta}
      </h3>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-full bg-ds-canvas px-2 py-1 font-sans text-xs text-muted">
          {conducta.marcoLegal}
        </span>
        <span className="rounded-full bg-ds-canvas px-2 py-1 font-sans text-xs text-muted">
          {conducta.articulo}
        </span>
        {conducta.relevanteParaContador && (
          <span className="rounded-full bg-ds-primary-tint px-2 py-1 font-sans text-xs font-semibold text-ds-primary">
            📋 Contador
          </span>
        )}
      </div>

      <div className="mt-3 rounded-lg border border-line bg-ds-canvas p-3">
        <p className="font-sans text-xs font-bold text-muted">SANCIÓN</p>
        <p className="mt-1 font-sans text-sm font-bold text-ink">{conducta.sancionCorta}</p>
      </div>

      <p className="mt-3 font-sans text-sm leading-normal text-muted">
        <span className="font-semibold text-ink">Calificación:</span> {conducta.calificacion}
      </p>

      {expandido && (
        <div className="mt-4 animate-[fadeUp_0.3s_ease] rounded-lg border border-line bg-ds-canvas p-4">
          <p className="font-sans text-xs font-bold text-muted">DETALLE COMPLETO</p>
          <p className="mt-2 font-sans text-sm leading-normal text-ink">
            {conducta.sancionDetalle}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {conducta.anosPrision && (
              <span className="rounded-full bg-surface px-2 py-1 font-sans text-xs text-ds-primary">
                ⚖ {conducta.anosPrision}
              </span>
            )}
            {conducta.multaUMA && (
              <span className="rounded-full bg-surface px-2 py-1 font-sans text-xs text-ds-primary">
                💰 {conducta.multaUMA}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-end">
        <span className="font-sans text-xs text-muted">
          {expandido ? 'Cerrar ↑' : 'Ver detalle ↓'}
        </span>
      </div>
    </button>
  );
}

function AutoridadCard({ autoridad }: { autoridad: (typeof AUTORIDADES_AV)[number] }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4 transition-colors hover:shadow-sm">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-ds-primary text-white">
          <span className="font-sans text-xs font-bold">{autoridad.sigla.slice(0, 2)}</span>
        </div>
        <div className="min-w-0">
          <p className="font-sans text-sm font-bold text-ink">{autoridad.sigla}</p>
          <p className="truncate font-sans text-xs text-muted">{autoridad.nombre}</p>
        </div>
      </div>
      <p className="mt-3 font-sans text-xs leading-normal text-muted">{autoridad.funcion}</p>
    </div>
  );
}

function TimelineHito({ hito }: { hito: (typeof TIMELINE_REGULATORIO_AV)[number] }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className={`h-4 w-4 rounded-full border-2 ${
            hito.esCritico ? 'border-ds-primary bg-ds-primary' : 'border-line bg-ds-canvas'
          }`}
        />
        <div className="w-px flex-1 bg-line" />
      </div>

      <div className="pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-ds-primary px-2.5 py-0.5 font-sans text-xs font-bold text-white">
            {hito.fecha}
          </span>
          {hito.esCritico && (
            <span className="rounded-full bg-ds-primary-tint px-2 py-0.5 font-sans text-xs font-bold text-ds-primary">
              CRÍTICO
            </span>
          )}
        </div>
        <h4 className="mt-2 font-sans text-sm font-bold text-ink">{hito.titulo}</h4>
        <p className="mt-1 font-sans text-xs leading-normal text-muted">{hito.descripcion}</p>
      </div>
    </div>
  );
}

function FronteraCard({ regla }: { regla: (typeof FRONTERA_LEGAL_AV)[number] }) {
  const esLegal = regla.estatus === 'LEGAL';
  return (
    <div
      className={`rounded-lg border p-4 ${
        esLegal ? 'border-ds-primary/20 bg-surface' : 'border-ds-primary bg-ds-primary-tint'
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`grid h-7 w-7 place-items-center rounded-full font-sans text-sm font-bold ${
            esLegal ? 'bg-ds-primary-tint text-ds-primary' : 'bg-ds-primary text-white'
          }`}
        >
          {esLegal ? '✓' : '✕'}
        </span>
        <p className="font-sans text-sm font-bold text-ink">{regla.titulo}</p>
      </div>
      <p className="mt-2 font-sans text-xs leading-normal text-muted">{regla.descripcion}</p>
    </div>
  );
}

export default function MapaActivos({ onBack }: MapaActivosProps) {
  const [busqueda, setBusqueda] = useState('');
  const [filtroMarco, setFiltroMarco] = useState<FiltroMarco>('TODOS');
  const [filtroGravedad, setFiltroGravedad] = useState<FiltroGravedad>('TODAS');
  const [soloRelevantes, setSoloRelevantes] = useState(false);
  const [soloNoIgnorables, setSoloNoIgnorables] = useState(false);
  const [expandidoId, setExpandidoId] = useState<number | null>(null);

  const conductasFiltradas = useMemo(() => {
    let result = [...CONDUCTAS_AV];

    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      result = result.filter(
        (c) =>
          c.conducta.toLowerCase().includes(q) ||
          c.articulo.toLowerCase().includes(q) ||
          c.calificacion.toLowerCase().includes(q) ||
          c.sancionCorta.toLowerCase().includes(q) ||
          c.sancionDetalle.toLowerCase().includes(q) ||
          c.marcoLegal.toLowerCase().includes(q)
      );
    }

    if (filtroMarco !== 'TODOS') {
      result = result.filter((c) => c.marcoLegal === filtroMarco);
    }

    if (filtroGravedad !== 'TODAS') {
      result = result.filter((c) => c.gravedad === filtroGravedad);
    }

    if (soloRelevantes) {
      result = result.filter((c) => c.relevanteParaContador);
    }

    if (soloNoIgnorables) {
      result = result.filter((c) => c.noIgnorable);
    }

    return result;
  }, [busqueda, filtroMarco, filtroGravedad, soloRelevantes, soloNoIgnorables]);

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroMarco('TODOS');
    setFiltroGravedad('TODAS');
    setSoloRelevantes(false);
    setSoloNoIgnorables(false);
    setExpandidoId(null);
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <BadgeGold>MAPA ARK</BadgeGold>
          <span className="rounded-full bg-ds-primary px-3 py-1 font-sans text-xs font-bold text-white">
            Activos Virtuales
          </span>
          <span className="rounded-full border border-line bg-surface px-3 py-1 font-sans text-xs font-bold text-muted">
            {RESUMEN_MAPA_AV.totalConductas} conductas
          </span>
        </div>

        <h1 className="mt-4 font-sans text-3xl font-black leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
          Mapa de Activos <span className="text-ds-primary">Virtuales</span>
        </h1>

        <p className="mt-3 max-w-[640px] font-sans text-sm leading-normal text-muted">
          {FILOSOFIA_AV}. Matriz de consulta legal con {RESUMEN_MAPA_AV.totalConductas} conductas
          mapeadas en {MARCOS_LEGALES_AV.length} marcos normativos. Actualizado para el contador que
          asesora clientes con cripto.
        </p>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 font-sans text-sm font-semibold text-ink transition-colors hover:bg-ds-canvas"
          >
            ← Volver al dashboard
          </button>
        )}
      </header>

      <section className="mb-8 rounded-lg border border-line bg-surface p-6">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="text-center">
            <p className="font-sans text-3xl font-black leading-none text-ds-primary">
              {RESUMEN_MAPA_AV.totalConductas}
            </p>
            <p className="mt-1 font-sans text-xs text-muted">Conductas</p>
          </div>
          <div className="border-l border-line pl-4 text-center">
            <p className="font-sans text-3xl font-black leading-none text-ds-primary">
              {RESUMEN_MAPA_AV.conductasCriticas}
            </p>
            <p className="mt-1 font-sans text-xs text-muted">Críticas</p>
          </div>
          <div className="border-l border-line pl-4 text-center">
            <p className="font-sans text-3xl font-black leading-none text-ink">
              {RESUMEN_MAPA_AV.conductasRelevantesParaContador}
            </p>
            <p className="mt-1 font-sans text-xs text-muted">Para contador</p>
          </div>
          <div className="border-l border-line pl-4 text-center">
            <p className="font-sans text-3xl font-black leading-none text-ink">
              {RESUMEN_MAPA_AV.conductasNoIgnorables}
            </p>
            <p className="mt-1 font-sans text-xs text-muted">No ignorables</p>
          </div>
        </div>
      </section>

      <section className="mb-6 space-y-4">
        <div className="relative max-w-[520px]">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">⌕</span>
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar conducta, artículo, sanción..."
            className="h-12 w-full rounded-md border border-line bg-surface pl-11 pr-4 font-sans text-sm text-ink outline-none transition-colors focus:border-ds-primary focus:ring-2 focus:ring-ds-primary/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={filtroMarco}
            onChange={(e) => setFiltroMarco(e.target.value as FiltroMarco)}
            className="h-10 w-auto"
          >
            <option value="TODOS">Todos los marcos</option>
            {MARCOS_LEGALES_AV.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>

          <Select
            value={filtroGravedad}
            onChange={(e) => setFiltroGravedad(e.target.value as FiltroGravedad)}
            className="h-10 w-auto"
          >
            <option value="TODAS">Todas las gravedades</option>
            {GRAVEDADES_AV.map((g) => (
              <option key={g} value={g}>
                {etiquetaGravedad(g)}
              </option>
            ))}
          </Select>

          <button
            type="button"
            aria-pressed={soloRelevantes}
            onClick={() => setSoloRelevantes(!soloRelevantes)}
            className={`h-10 rounded-full border px-4 font-sans text-sm font-semibold transition-colors ${
              soloRelevantes
                ? 'border-ds-primary bg-ds-primary text-white'
                : 'border-line bg-surface text-muted hover:bg-ds-canvas'
            }`}
          >
            📋 Contador
          </button>

          <button
            type="button"
            aria-pressed={soloNoIgnorables}
            onClick={() => setSoloNoIgnorables(!soloNoIgnorables)}
            className={`h-10 rounded-full border px-4 font-sans text-sm font-semibold transition-colors ${
              soloNoIgnorables
                ? 'border-ds-primary bg-ds-primary text-white'
                : 'border-line bg-surface text-muted hover:bg-ds-canvas'
            }`}
          >
            ⚠ No ignorables
          </button>

          <Button variant="secondary" onClick={limpiarFiltros}>
            Limpiar
          </Button>
        </div>

        <p className="font-sans text-sm text-muted">
          {conductasFiltradas.length} de {CONDUCTAS_AV.length} conductas
        </p>
      </section>

      <section className="mb-16">
        {conductasFiltradas.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {conductasFiltradas.map((conducta) => (
              <ConductaCard
                key={conducta.id}
                conducta={conducta}
                expandido={expandidoId === conducta.id}
                onToggle={() => setExpandidoId(expandidoId === conducta.id ? null : conducta.id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-line bg-ds-canvas p-12 text-center">
            <p className="font-sans text-sm text-muted">Sin resultados para la búsqueda actual.</p>
            <button
              type="button"
              onClick={limpiarFiltros}
              className="mt-4 rounded-full border border-ds-primary px-6 py-2 font-sans text-sm font-semibold text-ds-primary transition-colors hover:bg-ds-primary-tint"
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </section>

      <section className="mb-16 scroll-mt-24" id="autoridades">
        <h2 className="font-sans text-2xl font-black tracking-tight text-ink">
          Autoridades regulatorias
        </h2>
        <p className="mt-2 max-w-[520px] font-sans text-sm text-muted">
          {RESUMEN_MAPA_AV.totalAutoridades} instituciones vigilan el ecosistema de activos
          virtuales en México.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {AUTORIDADES_AV.map((autoridad) => (
            <AutoridadCard key={autoridad.id} autoridad={autoridad} />
          ))}
        </div>
      </section>

      <section className="mb-16 scroll-mt-24" id="timeline">
        <h2 className="font-sans text-2xl font-black tracking-tight text-ink">
          Timeline regulatorio 2026–2029
        </h2>
        <p className="mt-2 max-w-[520px] font-sans text-sm text-muted">
          Los próximos hitos que todo contador debe tener en el radar para sus clientes con activos
          virtuales.
        </p>
        <div className="mt-6 max-w-[640px]">
          {TIMELINE_REGULATORIO_AV.map((hito) => (
            <TimelineHito key={hito.orden} hito={hito} />
          ))}
        </div>
      </section>

      <section className="mb-16 scroll-mt-24" id="umbrales">
        <h2 className="font-sans text-2xl font-black tracking-tight text-ink">
          Umbrales de reporte LFPIORPI
        </h2>
        <p className="mt-2 max-w-[520px] font-sans text-sm text-muted">
          Operaciones con activos virtuales = Actividad Vulnerable. Estos son los umbrales de
          reporte ante la UIF.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {UMBRALES_REPORTE_AV.map((umbral) => (
            <div key={umbral.id} className="rounded-lg border border-line bg-surface p-5">
              <p className="font-sans text-xs font-bold text-muted">
                {umbral.concepto.toUpperCase()}
              </p>
              <p className="mt-3 font-sans text-2xl font-bold text-ds-primary">
                {umbral.tipoUmbral === 'UMA' ? `${umbral.cantidadUMA} UMA` : 'Sin umbral'}
              </p>
              <p className="mt-2 font-sans text-sm font-semibold text-ink">{umbral.obligacion}</p>
              {umbral.nota && (
                <p className="mt-2 font-sans text-xs leading-normal text-muted">{umbral.nota}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mb-16 scroll-mt-24" id="frontera">
        <h2 className="font-sans text-2xl font-black tracking-tight text-ink">
          Frontera legal vs ilegal
        </h2>
        <p className="mt-2 max-w-[520px] font-sans text-sm text-muted">
          Guía práctica: qué pueden y qué no pueden hacer tus clientes con activos virtuales en
          México.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-4 flex items-center gap-2 font-sans text-sm font-bold text-ds-primary">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ds-primary-tint text-sm">
                ✓
              </span>
              Conductas legales
            </h3>
            <div className="space-y-3">
              {FRONTERA_LEGAL_AV.filter((r) => r.estatus === 'LEGAL').map((regla) => (
                <FronteraCard key={regla.id} regla={regla} />
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-4 flex items-center gap-2 font-sans text-sm font-bold text-ds-primary">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-ds-primary text-sm text-white">
                ✕
              </span>
              Conductas ilegales / restringidas
            </h3>
            <div className="space-y-3">
              {FRONTERA_LEGAL_AV.filter((r) => r.estatus === 'ILEGAL').map((regla) => (
                <FronteraCard key={regla.id} regla={regla} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line pb-12 pt-8">
        <div className="rounded-lg border border-line bg-ds-canvas p-6">
          <p className="font-sans text-xs font-bold text-muted">AVISO LEGAL</p>
          <p className="mt-2 font-sans text-xs leading-normal text-muted">{AVISO_LEGAL_AV}</p>
        </div>

        <div className="mt-6">
          <p className="font-sans text-xs font-bold text-muted">FUENTES</p>
          <ul className="mt-2 space-y-1">
            {FUENTES_AV.map((fuente, i) => (
              <li key={i} className="font-sans text-xs text-muted">
                • {fuente}
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 font-sans text-xs text-muted">
          ARK Tools • Mapa de Activos Virtuales v1.0 • {FILOSOFIA_AV}
        </p>
      </footer>
    </main>
  );
}

export { MapaActivos };
