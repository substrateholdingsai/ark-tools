import { useEffect, useState } from 'react';
import type { ClientRecord } from '@/lib/apiClient';
import { Field } from '@/components/ds/Field';
import { Button } from '@/components/ds/Button';
import { Select } from '@/components/ds/Select';
import { useExpediente } from '@/context/ExpedienteContext';
import {
  leerFicha,
  ETIQUETAS_REGIMEN,
  ETIQUETAS_FORMA_FACTURACION,
} from '@/config/sectores/fichaFiscal';
import type { RegimenFicha, FormaFacturacion, FichaFiscal } from '@/config/sectores/fichaFiscal';

interface Props {
  client: ClientRecord;
  onClose: () => void;
}

function fechaLocal(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function FichaFiscalModal({ client, onClose }: Props) {
  const { updateClient } = useExpediente();
  const initial = leerFicha(client);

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
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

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
    const ficha: FichaFiscal = {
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
      actualizada: fechaLocal(),
    };
    try {
      const metadataActual = (client.metadata ?? {}) as Record<string, unknown>;
      await updateClient(client.id, { metadata: { ...metadataActual, fichaFiscal: ficha } });
      onClose();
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
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded p-1 text-muted hover:text-ink"
          >
            ×
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
          <Field htmlFor="regimen" label="Régimen" error={regimenError}>
            <Select
              id="regimen"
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
          </Field>

          <Field htmlFor="forma" label="Forma de facturación" error={formaError}>
            <Select
              id="forma"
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
          </Field>

          <div>
            <div className="mb-1 text-sm text-muted">Sedes</div>
            <div className="space-y-2">
              {sedes.map((sede, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    aria-label={`Sede ${idx + 1}`}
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
                    aria-label={`Quitar sede ${idx + 1}`}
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
                type="button"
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
                    aria-label={`Aseguradora ${idx + 1}`}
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
                    aria-label={`Quitar aseguradora ${idx + 1}`}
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
                type="button"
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
            <p role="alert" className="text-ds-error">
              {saveError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit">
              Guardar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
