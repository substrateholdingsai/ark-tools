import React, { useState } from 'react';
import { Building2, Plus, UploadCloud, Sparkles } from 'lucide-react';
import type { Contribuyente } from '../types';
import { Button, Card, Select } from '@/components/ds';

interface GestionContribuyentesProps {
  contribuyenteActivo: Contribuyente;
  todosContribuyentes: Contribuyente[];
  onSeleccionarContribuyente: (c: Contribuyente) => void;
  onAgregarContribuyente: (c: Contribuyente) => void;
  onCargarDemo: () => void;
  onArchivosSeleccionados: (files: File[]) => void;
  cargando: boolean;
  progresoMensaje: string;
}

export const GestionContribuyentes: React.FC<GestionContribuyentesProps> = ({
  contribuyenteActivo,
  todosContribuyentes,
  onSeleccionarContribuyente,
  onAgregarContribuyente,
  onCargarDemo,
  onArchivosSeleccionados,
  cargando,
  progresoMensaje,
}) => {
  const [modalNuevo, setModalNuevo] = useState(false);
  const [nuevoRFC, setNuevoRFC] = useState('');
  const [nuevaRazon, setNuevaRazon] = useState('');
  const [nuevoRegimen, setNuevoRegimen] = useState('601 - General de Ley Personas Morales');
  const [nuevoEjercicio, setNuevoEjercicio] = useState(2026);
  const [nuevaActividad, setNuevaActividad] = useState('');

  const handleCrear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nuevoRFC.trim() || !nuevaRazon.trim()) return;

    onAgregarContribuyente({
      rfc: nuevoRFC.trim().toUpperCase(),
      razonSocial: nuevaRazon.trim().toUpperCase(),
      regimenFiscal: nuevoRegimen,
      ejercicio: nuevoEjercicio,
      actividadEconomica: nuevaActividad.trim(),
    });

    setModalNuevo(false);
    setNuevoRFC('');
    setNuevaRazon('');
    setNuevaActividad('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onArchivosSeleccionados(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onArchivosSeleccionados(Array.from(e.target.files));
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector de Contribuyente Activo y Carga Demo */}
      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-ds-hairline bg-ds-primary-tint text-ds-primary">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-muted">Contribuyente en Auditoría</div>
              <h2 className="text-lg font-bold text-ink">{contribuyenteActivo.razonSocial}</h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-ds-primary">
                  {contribuyenteActivo.rfc}
                </span>
                <span className="text-muted">•</span>
                <span className="text-ink">Ejercicio Fiscal {contribuyenteActivo.ejercicio}</span>
              </div>
            </div>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            <Select
              value={contribuyenteActivo.rfc}
              onChange={(e) => {
                const found = todosContribuyentes.find((c) => c.rfc === e.target.value);
                if (found) onSeleccionarContribuyente(found);
              }}
              className="max-w-full"
            >
              {todosContribuyentes.map((c) => (
                <option key={c.rfc} value={c.rfc}>
                  {c.rfc} — {c.razonSocial.slice(0, 30)}...
                </option>
              ))}
            </Select>

            <Button onClick={() => setModalNuevo(true)}>
              <Plus className="h-4 w-4 text-ds-primary" /> Nuevo RFC
            </Button>

            <Button variant="primary" onClick={onCargarDemo}>
              <Sparkles className="h-4 w-4" /> Cargar Datos Demo SAT
            </Button>
          </div>
        </div>
      </Card>

      {/* Zona Drag & Drop de Archivos XML y Metadata */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="group relative cursor-pointer rounded-lg border-2 border-dashed border-ds-hairline bg-surface p-8 text-center transition-colors hover:border-ds-primary"
      >
        <input
          type="file"
          multiple
          accept=".xml,.zip,.txt"
          onChange={handleFileInput}
          className="absolute inset-0 cursor-pointer opacity-0"
        />

        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-ds-hairline bg-ds-primary-tint text-ds-primary">
            <UploadCloud className="h-7 w-7" />
          </div>

          <div>
            <h3 className="text-base font-bold text-ink">
              Arrastra aquí paquetes .ZIP con CFDIs, XMLs sueltos o Metadata del SAT (.txt)
            </h3>
            <p className="mx-auto mt-1 max-w-xl text-xs text-muted">
              Todo el procesamiento ocurre <strong>100% en tu navegador</strong> vía Web Workers y
              memoria local IndexedDB. Ninguna factura ni dato fiscal sale de tu equipo.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-ds-hairline bg-ds-canvas px-3 py-1.5 text-xs font-semibold text-ds-primary">
            Explorar archivos en este equipo
          </span>
        </div>

        {cargando && (
          <div className="mt-4 flex animate-pulse items-center justify-center gap-2 rounded-lg border border-ds-hairline bg-ds-primary-tint p-3 text-xs text-ds-primary">
            <Sparkles className="h-4 w-4 animate-spin" />
            <span>{progresoMensaje || 'Procesando comprobantes y cruzando metadata...'}</span>
          </div>
        )}
      </div>

      {/* Modal para crear nuevo RFC */}
      {modalNuevo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card
            role="dialog"
            aria-modal="true"
            aria-labelledby="nuevo-contribuyente-title"
            className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto p-6"
          >
            <h3 id="nuevo-contribuyente-title" className="mb-4 text-base font-bold text-ink">
              Registrar Nuevo Contribuyente
            </h3>
            <form onSubmit={handleCrear} className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-muted">RFC</label>
                <input
                  type="text"
                  required
                  placeholder="AAA010101AAA"
                  value={nuevoRFC}
                  onChange={(e) => setNuevoRFC(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-mono uppercase text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-muted">Razón Social</label>
                <input
                  type="text"
                  required
                  placeholder="EMPRESA EJEMPLO S.A. DE C.V."
                  value={nuevaRazon}
                  onChange={(e) => setNuevaRazon(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-muted">Ejercicio Fiscal</label>
                <input
                  type="number"
                  required
                  value={nuevoEjercicio}
                  onChange={(e) => setNuevoEjercicio(parseInt(e.target.value) || 2026)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-mono text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-muted">Régimen Fiscal</label>
                <input
                  type="text"
                  value={nuevoRegimen}
                  onChange={(e) => setNuevoRegimen(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-muted">
                  Actividad Económica Declarada
                </label>
                <input
                  type="text"
                  placeholder="Ej: Comercio al por mayor de abarrotes"
                  value={nuevaActividad}
                  onChange={(e) => setNuevaActividad(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-ink focus:border-ds-primary focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button onClick={() => setModalNuevo(false)}>Cancelar</Button>
                <Button type="submit">Guardar Contribuyente</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
