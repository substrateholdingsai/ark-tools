import { useState } from 'react';
import { Check, FileSpreadsheet, FileText, Share2, TrendingUp } from 'lucide-react';
import { Button, Card, Chip, DataTile, TotalBlock } from '@/components/ds';
import type { ResultadoResico } from '../types';
import { descargarArchivo, exportarResicoCSV, generarResumenWhatsApp } from '../lib/exportarResico';

interface Props {
  resultado: ResultadoResico;
  clienteNombre?: string;
  clienteRfc?: string;
  onVerCedula: () => void;
}

export function ResultadoResicoCard({
  resultado,
  clienteNombre = 'Contribuyente',
  clienteRfc = 'XAXX010101000',
  onVerCedula,
}: Props) {
  const [copied, setCopied] = useState(false);

  const handleCopyWhatsApp = () => {
    const texto = generarResumenWhatsApp(resultado, clienteNombre);
    void navigator.clipboard.writeText(texto).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleDescargarCSV = () => {
    const csv = exportarResicoCSV(resultado, clienteNombre, clienteRfc);
    const nombre = `RESICO_${resultado.tipoPersona.toUpperCase()}_Mes${resultado.mes}_${resultado.ejercicio}.csv`;
    descargarArchivo(csv, nombre);
  };

  const esPF = resultado.tipoPersona === 'fisica';
  const estadoTope = !esPF
    ? ''
    : resultado.rebasoTope
      ? 'text-ds-error'
      : resultado.alertaTope === 'critico'
        ? 'text-ds-warning'
        : 'text-ds-success';
  const barraTope = !esPF
    ? ''
    : resultado.rebasoTope
      ? 'bg-ds-error'
      : resultado.alertaTope === 'critico'
        ? 'bg-ds-warning'
        : 'bg-ds-success';

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-sans text-xs font-medium text-muted">
            DETERMINACIÓN DE IMPUESTOS A PAGAR
          </p>
          <h2 className="mt-1 font-sans text-xl font-semibold text-ink">
            Liquidación Mensual {resultado.ejercicio}
          </h2>
        </div>
        <Chip>{esPF ? `TASA ISR ${resultado.tasaISRPct}%` : 'TASA ISR 30%'}</Chip>
      </div>

      <TotalBlock
        label="TOTAL LÍQUIDO A PAGAR (ISR + IVA)"
        value={
          <>
            $
            <span>
              {resultado.totalImpuestosPagar.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>{' '}
            <span className="text-sm">MXN</span>
          </>
        }
        formula={`“${resultado.totalEnLetras}”`}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DataTile
          label={
            <span className="flex items-center justify-between gap-2">
              <span>ISR Neto a Pagar</span>
              <Chip className="px-2 py-0.5">{esPF ? 'Art. 113-E' : 'Art. 211'}</Chip>
            </span>
          }
          value={
            <>
              <span className="text-base font-semibold tabular-nums">
                $
                {resultado.isrNetoPagar.toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {esPF
                  ? `Tasa aplicada: ${resultado.tasaISRPct}%`
                  : `Utilidad base: $${resultado.utilidadFiscalBase.toLocaleString('es-MX', {
                      minimumFractionDigits: 2,
                    })}`}
              </span>
            </>
          }
        />
        <DataTile
          label={
            <span className="flex items-center justify-between gap-2">
              <span>{resultado.ivaNetoPagar >= 0 ? 'IVA a Pagar' : 'IVA Saldo a Favor'}</span>
              <Chip className="px-2 py-0.5">Art. 1 LIVA</Chip>
            </span>
          }
          value={
            <>
              <span
                className={`text-base font-semibold tabular-nums ${
                  resultado.ivaNetoPagar >= 0 ? 'text-ink' : 'text-ds-success'
                }`}
              >
                $
                {Math.abs(resultado.ivaNetoPagar).toLocaleString('es-MX', {
                  minimumFractionDigits: 2,
                })}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {resultado.ivaNetoPagar >= 0
                  ? 'Importe trasladado neto'
                  : 'Acreditable para sig. mes'}
              </span>
            </>
          }
        />
      </div>

      {esPF && (
        <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-sans text-sm font-medium text-ink">
              <TrendingUp className="h-4 w-4 text-muted" />
              <span>Control de Tope Anual RESICO ($3,500,000.00 MXN)</span>
            </div>
            <Chip className={estadoTope}>{resultado.porcentajeConsumoTope}% Ejercido</Chip>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-ds-hairline">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barraTope}`}
              style={{ width: `${Math.min(100, resultado.porcentajeConsumoTope)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-sans text-xs tabular-nums text-muted">
            <span>
              Acumulado: $
              {resultado.ingresosAcumuladosTotal.toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </span>
            <span>
              Disponible: $
              {Math.max(
                0,
                resultado.topeAnualLISR - resultado.ingresosAcumuladosTotal
              ).toLocaleString('es-MX', {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 border-t border-ds-hairline pt-4 sm:grid-cols-3">
        <Button onClick={handleCopyWhatsApp}>
          {copied ? (
            <>
              <Check className="h-4 w-4 text-ds-success" />
              <span>¡Copiado!</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              <span>WhatsApp</span>
            </>
          )}
        </Button>
        <Button onClick={handleDescargarCSV}>
          <FileSpreadsheet className="h-4 w-4" />
          <span>Excel (CSV)</span>
        </Button>
        <Button variant="primary" onClick={onVerCedula}>
          <FileText className="h-4 w-4" />
          <span>Cédula Oficial</span>
        </Button>
      </div>
    </Card>
  );
}
