import { useState } from 'react';
import { ArrowRight, Check, FileSpreadsheet, FileText, Share2, ShieldCheck } from 'lucide-react';
import { Button, Card, Chip, DataTile, TotalBlock } from '@/components/ds';
import {
  descargarArchivo,
  exportarRecargosCSV,
  generarResumenWhatsApp,
} from '../lib/exportarRecargos';
import type { ResultadoRecargos } from '../types';

interface Props {
  resultado: ResultadoRecargos;
  clienteNombre?: string;
  clienteRfc?: string;
  onVerCedula: () => void;
}

export function ResultadoRecargosCard({
  resultado,
  clienteNombre = 'Contribuyente General',
  clienteRfc = 'XAXX010101000',
  onVerCedula,
}: Props) {
  const [copied, setCopied] = useState(false);
  const handleCopyWhatsApp = () => {
    void navigator.clipboard
      .writeText(generarResumenWhatsApp(resultado, clienteNombre))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
  };
  const handleDescargarCSV = () => {
    descargarArchivo(
      exportarRecargosCSV(resultado, clienteNombre, clienteRfc),
      `Recargos_Actualizacion_${resultado.fechaVencimiento}_vs_${resultado.fechaPago}.csv`
    );
  };
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-sans text-xs font-medium text-muted">
            LIQUIDACIÓN FISCAL DETERMINADA
          </div>
          <h2 className="mt-1 font-sans text-xl font-semibold text-ink">
            Deuda Tributaria Actualizada
          </h2>
        </div>
        <Chip>FACTOR INPC: {resultado.factorActualizacion.toFixed(4)}</Chip>
      </div>
      <TotalBlock
        label="TOTAL DEUDA TRIBUTARIA A LIQUIDAR (CFF)"
        value={
          <>
            $
            <span>
              {resultado.totalPagar.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>{' '}
            <span className="text-sm">MXN</span>
          </>
        }
        formula={`“${resultado.totalEnLetras}”`}
      />
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <DataTile
          label="Impuesto Histórico"
          value={
            <>
              <span>
                $
                {resultado.importeHistorico.toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>{' '}
              <span className="block text-xs text-muted">Nominal adeudado</span>
              <span className="block text-xs text-muted">Base</span>
            </>
          }
        />
        <DataTile
          label="Actualización (INPC)"
          value={
            <>
              <span>
                +$
                {resultado.montoActualizacion.toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>{' '}
              <span className="block text-xs text-muted">
                Base act: $
                {resultado.impuestoActualizado.toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>
              <span className="block text-xs text-muted">Art. 17-A</span>
            </>
          }
        />
        <DataTile
          label="Recargos por Mora"
          value={
            <>
              <span>
                +$
                {resultado.montoRecargos.toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>{' '}
              <span className="block text-xs text-muted">
                {resultado.tasaRecargosTotal}% ({resultado.mesesMora} meses)
              </span>
              <span className="block text-xs text-muted">Art. 21 CFF</span>
            </>
          }
        />
      </div>
      <div className="mt-4 flex flex-col gap-3 border-t border-ds-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="primary" onClick={onVerCedula}>
          <FileText size={16} />
          Ver Papel de Trabajo Oficial (Folio de Integridad)
          <ArrowRight size={14} />
        </Button>
        <div className="flex gap-2">
          <Button onClick={handleDescargarCSV} title="Descargar archivo CSV compatible con Excel">
            <FileSpreadsheet size={15} />
            Excel CSV
          </Button>
          <Button onClick={handleCopyWhatsApp} title="Copiar resumen para WhatsApp">
            {copied ? (
              <>
                <Check size={15} />
                ¡Copiado!
              </>
            ) : (
              <>
                <Share2 size={15} />
                WhatsApp
              </>
            )}
          </Button>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-2 border-t border-ds-hairline pt-3 font-sans text-xs text-muted">
        <ShieldCheck size={14} />
        Cálculo determinista certificado · Sin redondeo en factor · Folio de Integridad (token
        determinista; no sellado fiscal)
      </div>
    </Card>
  );
}
