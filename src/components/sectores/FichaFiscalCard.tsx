import { useState } from 'react';
import { Card } from '@/components/ds/Card';
import { Button } from '@/components/ds/Button';
import { SummaryRow } from '@/components/ds/SummaryRow';
import {
  leerFicha,
  fichaCompleta,
  ETIQUETAS_REGIMEN,
  ETIQUETAS_FORMA_FACTURACION,
} from '@/config/sectores/fichaFiscal';
import { FichaFiscalModal } from './FichaFiscalModal';

interface Props {
  client?: any;
  activeClient?: any;
  onEdit?: () => void;
  onCompletar?: () => void;
  onComplete?: () => void;
}

function formatFecha(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function FichaFiscalCard({ client, activeClient, onEdit, onCompletar, onComplete }: Props) {
  const c = client ?? activeClient;
  const ficha = leerFicha(c);
  const completa = fichaCompleta(ficha);
  const [open, setOpen] = useState(false);

  const handleEdit = () => {
    if (onEdit) onEdit();
    else if (onCompletar) onCompletar();
    else if (onComplete) onComplete();
    else setOpen(true);
  };

  const handleCompletar = () => {
    if (onCompletar) onCompletar();
    else if (onComplete) onComplete();
    else if (onEdit) onEdit();
    else setOpen(true);
  };

  return (
    <>
      <Card title="Ficha fiscal">
        {completa && ficha ? (
          <>
            <SummaryRow label="RFC" value={c?.rfc ? c.rfc : 'Sin RFC'} />
            <SummaryRow
              label="Régimen"
              value={ETIQUETAS_REGIMEN[ficha.regimen as keyof typeof ETIQUETAS_REGIMEN]}
            />
            <SummaryRow
              label="Forma de facturación"
              value={
                ETIQUETAS_FORMA_FACTURACION[
                  ficha.formaFacturacion as keyof typeof ETIQUETAS_FORMA_FACTURACION
                ]
              }
            />
            <SummaryRow
              label="Sedes"
              value={ficha.sedes.length ? ficha.sedes.join(', ') : 'Ninguna'}
            />
            <SummaryRow
              label="Aseguradoras"
              value={ficha.aseguradoras.length ? ficha.aseguradoras.join(', ') : 'Ninguna'}
            />
            <SummaryRow label="Actualizada" value={formatFecha(ficha.actualizada)} />
            <div className="mt-3">
              <Button variant="secondary" onClick={handleEdit}>
                Editar
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted">
              Contesta estas preguntas una vez y Ledger las usará en las calculadoras del sector.
            </p>
            <div className="mt-3">
              <Button variant="primary" onClick={handleCompletar}>
                Completa la ficha fiscal
              </Button>
            </div>
          </>
        )}
        <p className="mt-3 text-xs text-muted">
          Ledger no guarda historial médico. El expediente clínico corresponde a su software
          certificado (NOM-004 y NOM-024).
        </p>
      </Card>
      {open && <FichaFiscalModal client={c} isOpen={true} onClose={() => setOpen(false)} />}
    </>
  );
}
