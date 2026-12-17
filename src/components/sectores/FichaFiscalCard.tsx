import { useState } from 'react';
import type { ClientRecord } from '@/lib/apiClient';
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
  client: ClientRecord | null;
}

function formatFecha(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function FichaFiscalCard({ client }: Props) {
  const ficha = leerFicha(client);
  const completa = fichaCompleta(ficha);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Card title="Ficha fiscal">
        {completa && ficha ? (
          <>
            <SummaryRow label="RFC" value={client?.rfc ? client.rfc : 'Sin RFC'} />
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
              <Button variant="secondary" onClick={() => setOpen(true)}>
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
              <Button variant="primary" onClick={() => setOpen(true)}>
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
      {open && client && <FichaFiscalModal client={client} onClose={() => setOpen(false)} />}
    </>
  );
}
