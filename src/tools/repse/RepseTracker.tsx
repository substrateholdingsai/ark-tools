/**
 * ARK LEDGER — Tool 23: REPSE Tracker
 * Registro Público de Contratistas de Servicios Especializados u Obras Especializadas
 * LFT Arts. 13, 15; Acuerdo DOF 24/05/2021 (mod. 21/02/2024); Art. 1004-C LFT
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Plus,
  Edit,
  Trash2,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { useExpediente } from '@/context/ExpedienteContext';
import { ExpedienteToolBanner } from '@/components/ExpedienteToolBanner';
import { Button, Card, Chip, Field, Select } from '@/components/ds';
import {
  SEED_PROVEEDORES,
  ProveedorRepse,
  ProveedorFormData,
  EstatusRepse,
  NivelRiesgo,
  ESTATUS_REPSE_OPTIONS,
} from './types';
import {
  calcularNivelRiesgo,
  derivarEstatus,
  formDataToProveedor,
  generarAlertas,
  exportarCsv,
  exportarExcel,
  descargarArchivo,
  CITA_LEGAL_REPSE,
  validarRfc,
  validarFecha,
} from './lib/calcularRepse';

interface RepseTrackerProps {
  onBack?: () => void;
}

const ESTATUS_COLORS: Record<EstatusRepse, string> = {
  activo: 'text-ds-success',
  en_renovacion: 'text-ds-warning',
  suspendido: 'text-ds-error',
  vencido: 'text-ds-error',
};

const RIESGO_COLORS: Record<NivelRiesgo, string> = {
  bajo: 'text-ds-success',
  medio: 'text-ds-warning',
  alto: 'text-ds-warning',
  critico: 'text-ds-error',
};

const ESTATUS_LABELS: Record<EstatusRepse, string> = {
  activo: 'Activo',
  en_renovacion: 'En Renovación',
  suspendido: 'Suspendido',
  vencido: 'Vencido',
};

const RIESGO_LABELS: Record<NivelRiesgo, string> = {
  bajo: 'Bajo',
  medio: 'Medio',
  alto: 'Alto',
  critico: 'Crítico',
};

export function RepseTracker({ onBack }: RepseTrackerProps) {
  const { activeClient } = useExpediente();
  const [proveedores, setProveedores] = useState<ProveedorRepse[]>(() => [...SEED_PROVEEDORES]);
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState<ProveedorFormData>({
    rfc: '',
    razonSocial: '',
    actividadRepse: '',
    folioRepse: '',
    vigenciaRepse: '',
    estatusRepse: 'activo',
    ultimaVerificacion: new Date().toISOString().slice(0, 10),
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ProveedorFormData, string>>>({});

  useEffect(() => {
    if (activeClient) {
      setFormData((prev) => ({
        ...prev,
        rfc: activeClient.rfc || '',
        razonSocial: activeClient.nombre || '',
      }));
    }
  }, [activeClient]);

  const alertas = useMemo(() => generarAlertas(proveedores), [proveedores]);

  const validateForm = useCallback((): boolean => {
    const newErrors: Partial<Record<keyof ProveedorFormData, string>> = {};

    if (!formData.rfc.trim()) {
      newErrors.rfc = 'RFC requerido';
    } else if (!validarRfc(formData.rfc)) {
      newErrors.rfc = 'Formato RFC inválido (ej. ABC123456XYZ o PEPJ850412ABC)';
    }
    if (!formData.razonSocial.trim()) {
      newErrors.razonSocial = 'Razón social requerida';
    }
    if (!formData.actividadRepse.trim()) {
      newErrors.actividadRepse = 'Actividad REPSE requerida';
    }
    if (!formData.folioRepse.trim()) {
      newErrors.folioRepse = 'Folio REPSE requerido';
    }
    if (!formData.vigenciaRepse) {
      newErrors.vigenciaRepse = 'Fecha de vigencia requerida';
    } else if (!validarFecha(formData.vigenciaRepse)) {
      newErrors.vigenciaRepse = 'Fecha inválida (formato YYYY-MM-DD)';
    }
    if (!formData.ultimaVerificacion) {
      newErrors.ultimaVerificacion = 'Fecha de última verificación requerida';
    } else if (!validarFecha(formData.ultimaVerificacion)) {
      newErrors.ultimaVerificacion = 'Fecha inválida (formato YYYY-MM-DD)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  const handleSubmit = useCallback(() => {
    if (!validateForm()) return;
    const proveedor = formDataToProveedor(formData);

    if (editingIndex !== null) {
      const updated = [...proveedores];
      const existing = updated[editingIndex];
      if (existing) {
        updated[editingIndex] = { ...proveedor, esEjemplo: existing.esEjemplo };
        setProveedores(updated);
      }
    } else {
      setProveedores([...proveedores, proveedor]);
    }

    setShowForm(false);
    setEditingIndex(null);
    setFormData({
      rfc: '',
      razonSocial: '',
      actividadRepse: '',
      folioRepse: '',
      vigenciaRepse: '',
      estatusRepse: 'activo',
      ultimaVerificacion: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
  }, [formData, editingIndex, proveedores, validateForm]);

  const handleEdit = useCallback(
    (index: number) => {
      const p = proveedores[index];
      if (!p) return;
      setFormData({
        rfc: p.rfc,
        razonSocial: p.razonSocial,
        actividadRepse: p.actividadRepse,
        folioRepse: p.folioRepse,
        vigenciaRepse: p.vigenciaRepse,
        estatusRepse: p.estatusRepse,
        ultimaVerificacion: p.ultimaVerificacion,
      });
      setEditingIndex(index);
      setShowForm(true);
      setErrors({});
    },
    [proveedores]
  );

  const handleDelete = useCallback(
    (index: number) => {
      const p = proveedores[index];
      if (!p) return;
      if (p.esEjemplo) {
        alert('No se pueden eliminar los proveedores de ejemplo (datos de demostración).');
        return;
      }
      if (window.confirm('¿Eliminar este proveedor?')) {
        setProveedores(proveedores.filter((_, i) => i !== index));
      }
    },
    [proveedores]
  );

  const handleCancelForm = useCallback(() => {
    setShowForm(false);
    setEditingIndex(null);
    setFormData({
      rfc: '',
      razonSocial: '',
      actividadRepse: '',
      folioRepse: '',
      vigenciaRepse: '',
      estatusRepse: 'activo',
      ultimaVerificacion: new Date().toISOString().slice(0, 10),
    });
    setErrors({});
  }, []);

  const handleExportCsv = useCallback(() => {
    const csv = exportarCsv(proveedores);
    descargarArchivo(csv, `REPSE_Proveedores_${new Date().toISOString().slice(0, 10)}.csv`);
  }, [proveedores]);

  const handleExportExcel = useCallback(async () => {
    await exportarExcel(proveedores);
  }, [proveedores]);

  const StatusPill = ({ estatus }: { estatus: EstatusRepse }) => (
    <Chip className={ESTATUS_COLORS[estatus]}>
      <span className="mr-1 h-1.5 w-1.5 rounded-full bg-current" />
      {ESTATUS_LABELS[estatus]}
    </Chip>
  );

  const RiesgoPill = ({ riesgo }: { riesgo: NivelRiesgo }) => (
    <Chip className={RIESGO_COLORS[riesgo]}>
      <span className="mr-1 h-1.5 w-1.5 rounded-full bg-current" />
      {RIESGO_LABELS[riesgo]}
    </Chip>
  );

  const formVisible = showForm || editingIndex !== null;

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 md:px-10">
      {onBack && (
        <Button onClick={onBack} className="justify-start border-0 bg-transparent px-0">
          <ArrowLeft size={16} strokeWidth={2.5} />
          Volver al dashboard
        </Button>
      )}

      <header className="space-y-3 border-b border-ds-hairline pb-6">
        <Chip className="gap-2">
          <ShieldAlert size={14} className="text-ds-primary" />
          REPSE · LFT Arts. 13, 15 · Acuerdo DOF 24/05/2021
        </Chip>
        <h1 className="font-sans text-3xl font-bold text-ink md:text-5xl">Rastreador REPSE</h1>
        <p className="max-w-[68ch] text-sm leading-6 text-muted">
          Control de proveedores de servicios especializados con registro REPSE vigente. Identifica
          riesgos de deducibilidad fiscal por registros vencidos, suspendidos o en renovación.
        </p>
      </header>

      <ExpedienteToolBanner
        toolId="repse"
        titulo="Rastreador REPSE — Proveedores Especializados"
        inputs={proveedores as unknown as Record<string, unknown>}
        outputs={alertas as unknown as Record<string, unknown>}
      />

      {proveedores.some((p) => p.esEjemplo) && (
        <div className="flex items-start gap-3 rounded-lg border border-ds-warning bg-surface p-4 text-sm text-ink">
          <Info size={18} className="mt-0.5 shrink-0 text-ds-warning" />
          <span>
            <strong>Datos de ejemplo:</strong> Los 6 proveedores iniciales son datos de demostración
            (marcados con badge <em>Ejemplo</em>). No representan registros REPSE reales
            verificados. Agrega tus propios proveedores con el botón <em>Agregar Proveedor</em>.
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Total Proveedores</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{alertas.total}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Activos</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-success">
            {alertas.activos}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">En Renovación</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-warning">
            {alertas.enRenovacion}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Suspendidos</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-error">
            {alertas.suspendidos}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Vencidos</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-error">
            {alertas.vencidos}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Expiran ≤ 30 días</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-error">
            {alertas.expiran30Dias}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Expiran ≤ 60 días</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-warning">
            {alertas.expiran60Dias}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs font-medium text-muted">Expiran ≤ 90 días</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ds-warning">
            {alertas.expiran90Dias}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-sans text-base font-semibold text-ink">Proveedores Registrados</h2>
            <Button
              variant={formVisible ? 'secondary' : 'primary'}
              onClick={() => {
                setEditingIndex(null);
                setShowForm(true);
              }}
            >
              <Plus size={16} />
              Agregar Proveedor
            </Button>
          </div>

          <div className="overflow-hidden rounded-lg border border-ds-hairline bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ds-hairline bg-ds-canvas text-xs font-semibold text-muted">
                    <th scope="col" className="px-4 py-3 text-left">
                      RFC
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Razón Social
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Actividad REPSE
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Folio REPSE
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Vigencia
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Estatus
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Riesgo
                    </th>
                    <th scope="col" className="px-4 py-3 text-left">
                      Últ. Verificación
                    </th>
                    <th scope="col" className="px-4 py-3 text-left"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ds-hairline">
                  {proveedores.map((p, index) => (
                    <tr key={index} className="transition-colors hover:bg-ds-canvas">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink">
                        {p.rfc}
                      </td>
                      <td className="px-4 py-3 text-ink">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{p.razonSocial}</span>
                          {p.esEjemplo && <Chip>Ejemplo</Chip>}
                        </div>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-muted">
                        {p.actividadRepse}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink">
                        {p.folioRepse}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-ink">
                        {p.vigenciaRepse}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill estatus={p.estatusRepse} />
                      </td>
                      <td className="px-4 py-3">
                        <RiesgoPill riesgo={p.nivelRiesgo} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-muted">
                        {p.ultimaVerificacion}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {!p.esEjemplo && (
                            <>
                              <Button
                                onClick={() => handleEdit(index)}
                                className="min-h-8 px-2 py-1.5"
                                title="Editar"
                              >
                                <Edit size={14} />
                              </Button>
                              <Button
                                onClick={() => handleDelete(index)}
                                className="min-h-8 px-2 py-1.5 text-ds-error"
                                title="Eliminar"
                              >
                                <Trash2 size={14} />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {proveedores.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-muted">
                        No hay proveedores registrados. Agrega el primero con el botón superior.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-[88px]">
          {formVisible && (
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-sans text-base font-semibold text-ink">
                  {editingIndex !== null ? 'Editar Proveedor' : 'Agregar Proveedor'}
                </h3>
                <Button onClick={handleCancelForm} className="min-h-8 px-2 py-1.5">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </Button>
              </div>

              <div className="space-y-4">
                <Field htmlFor="repse-rfc" label="RFC *" error={errors.rfc}>
                  <input
                    id="repse-rfc"
                    type="text"
                    value={formData.rfc}
                    onChange={(e) =>
                      setFormData({ ...formData, rfc: e.target.value.toUpperCase() })
                    }
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-mono text-sm uppercase text-ink focus:border-ds-primary focus:outline-none"
                    placeholder="ABC123456XYZ"
                  />
                </Field>
                <Field
                  htmlFor="repse-razon-social"
                  label="Razón Social *"
                  error={errors.razonSocial}
                >
                  <input
                    id="repse-razon-social"
                    type="text"
                    value={formData.razonSocial}
                    onChange={(e) => setFormData({ ...formData, razonSocial: e.target.value })}
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm text-ink focus:border-ds-primary focus:outline-none"
                  />
                </Field>
                <Field
                  htmlFor="repse-actividad"
                  label="Actividad REPSE Registrada *"
                  error={errors.actividadRepse}
                >
                  <input
                    id="repse-actividad"
                    type="text"
                    value={formData.actividadRepse}
                    onChange={(e) => setFormData({ ...formData, actividadRepse: e.target.value })}
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm text-ink focus:border-ds-primary focus:outline-none"
                    placeholder="Ej. Servicios de seguridad y vigilancia"
                  />
                </Field>
                <Field htmlFor="repse-folio" label="Folio REPSE *" error={errors.folioRepse}>
                  <input
                    id="repse-folio"
                    type="text"
                    value={formData.folioRepse}
                    onChange={(e) =>
                      setFormData({ ...formData, folioRepse: e.target.value.toUpperCase() })
                    }
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-mono text-sm uppercase text-ink focus:border-ds-primary focus:outline-none"
                    placeholder="REPSE-2024-001234"
                  />
                </Field>
                <Field
                  htmlFor="repse-vigencia"
                  label="Vigencia REPSE * (YYYY-MM-DD)"
                  error={errors.vigenciaRepse}
                >
                  <input
                    id="repse-vigencia"
                    type="date"
                    value={formData.vigenciaRepse}
                    onChange={(e) => setFormData({ ...formData, vigenciaRepse: e.target.value })}
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm font-medium text-ink focus:border-ds-primary focus:outline-none"
                  />
                </Field>
                <Field htmlFor="repse-estatus" label="Estatus REPSE *">
                  <Select
                    id="repse-estatus"
                    value={formData.estatusRepse}
                    onChange={(e) =>
                      setFormData({ ...formData, estatusRepse: e.target.value as EstatusRepse })
                    }
                  >
                    {ESTATUS_REPSE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  htmlFor="repse-verificacion"
                  label="Última Verificación * (YYYY-MM-DD)"
                  error={errors.ultimaVerificacion}
                >
                  <input
                    id="repse-verificacion"
                    type="date"
                    value={formData.ultimaVerificacion}
                    onChange={(e) =>
                      setFormData({ ...formData, ultimaVerificacion: e.target.value })
                    }
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm font-medium text-ink focus:border-ds-primary focus:outline-none"
                  />
                </Field>

                <div className="border-t border-ds-hairline pt-4">
                  <div className="mb-2 text-xs font-semibold text-muted">
                    Nivel de Riesgo Calculado (Automático)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <RiesgoPill
                      riesgo={calcularNivelRiesgo(
                        derivarEstatus(formData.estatusRepse, formData.vigenciaRepse),
                        formData.vigenciaRepse
                      )}
                    />
                    <span className="text-xs text-muted">
                      Reglas: Suspendido/Vencido=Crítico · En Renovación=Alto · ≤30 días=Alto · ≤90
                      días=Medio · Resto=Bajo
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="primary" fullWidth onClick={handleSubmit}>
                    {editingIndex !== null ? 'Guardar Cambios' : 'Agregar Proveedor'}
                  </Button>
                  <Button fullWidth onClick={handleCancelForm}>
                    Cancelar
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <Card className="whitespace-pre-wrap bg-ds-canvas font-mono text-xs leading-6 text-muted">
            <div className="mb-2 flex items-center gap-2 font-sans text-sm font-semibold text-ink">
              <ShieldAlert size={16} className="text-ds-primary" />
              Fundamento Legal
            </div>
            {CITA_LEGAL_REPSE}
          </Card>

          <Card>
            <h3 className="mb-4 font-sans text-base font-semibold text-ink">Exportar Listado</h3>
            <div className="space-y-2">
              <Button fullWidth onClick={handleExportCsv}>
                <FileSpreadsheet size={16} className="text-ds-success" />
                <span>Descargar CSV (Excel compatible)</span>
              </Button>
              <Button fullWidth onClick={handleExportExcel}>
                <Download size={16} className="text-ds-primary" />
                <span>Descargar Excel (.xlsx)</span>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted">
              Exporta la lista completa con RFC, razón social, actividad, folio, vigencia, estatus,
              riesgo, última verificación y marca de ejemplo.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default RepseTracker;
