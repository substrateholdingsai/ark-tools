import { useEffect, useState } from 'react';
import { Button } from '@/components/ds/Button';
import { Select } from '@/components/ds/Select';
import { useExpediente } from '@/context/ExpedienteContext';
import {
  leerFicha,
  ETIQUETAS_REGIMEN,
  ETIQUETAS_FORMA_FACTURACION,
} from '@/config/sectores/fichaFiscal';
import type { RegimenFicha, FormaFacturacion } from '@/config/sectores/fichaFiscal';

interface Props {
  client?: any;
  activeClient?: any;
  isOpen?: boolean;
  open?: boolean;
  show?: boolean;
  onClose?: () => void;
  onCancel?: () => void;
}

export function FichaFiscalModal({
  client,
  activeClient,
  isOpen,
  open,
  show,
  onClose,
  onCancel,
}: Props) {
  const c = client ?? activeClient;
  const { updateClient } = useExpediente();
  const visible = isOpen ?? open ?? show ?? true;
  const initial = leerFicha(c);

  const [regimen, setRegimen] = useState<RegimenFicha | null>(initial?.regimen ?? null);
  const [forma, setForma] = useState<FormaFacturacion | null>(initial?.formaFacturacion ?? null);
  const [sedes, setSedes] = useState<string[]>(
    initial?.sedes && initial.sedes.length ? [...initial.sedes] : ['']
  );
  const [aseguradoras, setAseguradoras] = useState<string[]>(
    initial?.aseguradoras && initial.aseguradoras.length ? [...initial.aseguradoras] : ['']
  );
  const [regimenError, setRegimenError] = useState<string | null>(null);
  const [formaError, setFormaError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        (onClose ?? onCancel)?.();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [visible, onClose, onCancel]);

  if (!visible) return null;

  const closer = onClose ?? onCancel;

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaveError(null);
    let hasError = false;
    if (regimen === null) {
      setRegimenError('Campo obligatorio');
      hasError = true;
    } else {
      setRegimenError(null);
    }
    if (forma === null) {
      setFormaError('Campo obligatorio');
      hasError = true;
    } else {
      setFormaError(null);
    }
    if (hasError) return;
    const ficha = {
      regimen,
      formaFacturacion: forma,
      sedes: sedes
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5),
      aseguradoras: aseguradoras
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10),
      actualizada: new Date().toISOString().slice(0, 10),
    };
    try {
      const metadataActual = (c?.metadata ?? {}) as Record<string, unknown>;
      await updateClient(c.id, { metadata: { ...metadataActual, fichaFiscal: ficha } });
      closer?.();
    } catch {
      setSaveError('No se pudo guardar la ficha fiscal.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-lg border border-ds-hairline bg-surface p-5 shadow-lg"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Ficha fiscal</h2>
          <button
            type="button"
            onClick={() => closer?.()}
            aria-label="Cerrar"
            className="rounded p-1 text-muted hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-muted">Régimen</label>
            <Select
              aria-label="Régimen"
              value={regimen ?? ''}
              onChange={(e) => setRegimen((e.target.value || null) as RegimenFicha | null)}
            >
              <option value="">Elige una opción</option>
              {(Object.keys(ETIQUETAS_REGIMEN) as RegimenFicha[]).map((key) => (
                <option key={key} value={key}>
                  {ETIQUETAS_REGIMEN[key]}
                </option>
              ))}
            </Select>
            {regimenError && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {regimenError}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm text-muted">Forma de facturación</label>
            <Select
              aria-label="Forma de facturación"
              value={forma ?? ''}
              onChange={(e) => setForma((e.target.value || null) as FormaFacturacion | null)}
            >
              <option value="">Elige una opción</option>
              {(Object.keys(ETIQUETAS_FORMA_FACTURACION) as FormaFacturacion[]).map((key) => (
                <option key={key} value={key}>
                  {ETIQUETAS_FORMA_FACTURACION[key]}
                </option>
              ))}
            </Select>
            {formaError && (
              <p role="alert" className="mt-1 text-xs text-red-600">
                {formaError}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 text-sm text-muted">Sedes</div>
            <div className="space-y-2">
              {sedes.map((sede, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Sede o consultorio"
                    value={sede}
                    maxLength={80}
                    onChange={(e) => {
                      const next = [...sedes];
                      next[idx] = e.target.value;
                      setSedes(next);
                    }}
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setSedes(sedes.filter((_, i) => i !== idx))}
                    className="rounded-md border border-ds-border-input px-3 text-sm text-ink"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  if (sedes.length < 5) setSedes([...sedes, '']);
                }}
                disabled={sedes.length >= 5}
              >
                Agregar
              </Button>
            </div>
          </div>

          <div>
            <div className="mb-1 text-sm text-muted">Aseguradoras</div>
            <div className="space-y-2">
              {aseguradoras.map((aseg, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Aseguradora"
                    value={aseg}
                    maxLength={80}
                    onChange={(e) => {
                      const next = [...aseguradoras];
                      next[idx] = e.target.value;
                      setAseguradoras(next);
                    }}
                    className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm text-ink"
                  />
                  <button
                    type="button"
                    onClick={() => setAseguradoras(aseguradoras.filter((_, i) => i !== idx))}
                    className="rounded-md border border-ds-border-input px-3 text-sm text-ink"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-2">
              <Button
                variant="secondary"
                onClick={() => {
                  if (aseguradoras.length < 10) setAseguradoras([...aseguradoras, '']);
                }}
                disabled={aseguradoras.length >= 10}
              >
                Agregar
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted">
            Ledger no guarda historial médico. El expediente clínico corresponde a su software
            certificado (NOM-004 y NOM-024).
          </p>

          {saveError && (
            <p role="alert" className="text-sm text-red-600">
              {saveError}
            </p>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button variant="primary" onClick={() => void handleSave()}>
            Guardar
          </Button>
        </div>
      </div>
    </div>
  );
}
