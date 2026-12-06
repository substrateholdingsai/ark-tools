import React from 'react';
import { FileCheck, AlertTriangle, XCircle } from 'lucide-react';
import type { ResumenConciliacionMetadata, CFDIExtraido, SATMetadataItem } from '../types';
import { Card } from '@/components/ds';

interface ConciliacionMetadataProps {
  conciliacion: ResumenConciliacionMetadata;
  cfdis: CFDIExtraido[];
  metadata: SATMetadataItem[];
}

export const ConciliacionMetadata: React.FC<ConciliacionMetadataProps> = ({
  conciliacion,
  cfdis,
}) => {
  const formatoMoneda = (val: number) =>
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(val);

  const canceladosEnSATList = cfdis.filter((c) => c.canceladoEnSAT);

  return (
    <div className="space-y-6">
      {/* Tarjetas de Indicadores */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Card className="p-4">
          <div className="mb-1 flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Comprobantes XML</span>
            <FileCheck className="h-4 w-4 text-ds-primary" />
          </div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ink">
            {conciliacion.totalXML}
          </div>
          <p className="mt-1 text-xs text-muted">Archivos XML válidos procesados</p>
        </Card>

        <Card className="p-4">
          <div className="mb-1 flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Registros Metadata SAT</span>
            <FileCheck className="h-4 w-4 text-ds-success" />
          </div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ink">
            {conciliacion.totalMetadata}
          </div>
          <p className="mt-1 text-xs text-muted">Líneas extraídas del archivo .txt SAT</p>
        </Card>

        <Card className="border-ds-error p-4">
          <div className="mb-1 flex items-center justify-between text-ds-error">
            <span className="text-xs font-semibold">Cancelados en SAT</span>
            <XCircle className="h-4 w-4" />
          </div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-error">
            {conciliacion.canceladosEnSAT}
          </div>
          <p className="mt-1 text-xs text-muted">Estatus 0 en el portal del SAT</p>
        </Card>

        <Card className="border-ds-warning p-4">
          <div className="mb-1 flex items-center justify-between text-ds-warning">
            <span className="text-xs font-semibold">Cancelaciones 29-A CFF</span>
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="text-right font-mono text-2xl font-bold tabular-nums text-ds-warning">
            {conciliacion.cancelacionesExtemporaneas29A}
          </div>
          <p className="mt-1 text-xs text-muted">Cancelados fuera del ejercicio fiscal</p>
        </Card>
      </div>

      {/* Discrepancias Detectadas */}
      <Card className="p-5">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
          <AlertTriangle className="h-4 w-4 text-ds-warning" />
          Tablero de Conciliación Cruce XML vs. Metadata del SAT
        </h3>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
          <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-4">
            <div className="mb-1 font-semibold text-ink">Faltantes en Repositorio Local</div>
            <div className="text-right font-mono text-xl font-bold tabular-nums text-ink">
              {conciliacion.faltantesEnXML}
            </div>
            <p className="mt-1 text-muted">
              Comprobantes vigentes ante el SAT de los cuales el contribuyente no tiene el archivo
              XML en su equipo.
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-4">
            <div className="mb-1 font-semibold text-ink">Archivos Huérfanos</div>
            <div className="text-right font-mono text-xl font-bold tabular-nums text-ink">
              {conciliacion.huerfanosEnMetadata}
            </div>
            <p className="mt-1 text-muted">
              XMLs cargados en el sistema que no figuran en la relación de metadata descargada del
              SAT.
            </p>
          </div>

          <div className="rounded-lg border border-ds-hairline bg-ds-canvas p-4">
            <div className="mb-1 font-semibold text-ink">Diferencias de Importe Total</div>
            <div className="text-right font-mono text-xl font-bold tabular-nums text-ink">
              {conciliacion.diferenciasMonto}
            </div>
            <p className="mt-1 text-muted">
              Diferencia en centavos entre el valor del nodo Total del XML y el importe certificado
              por el SAT.
            </p>
          </div>
        </div>
      </Card>

      {/* Lista de Comprobantes Cancelados en SAT */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-ink">
            <XCircle className="h-4 w-4 text-ds-error" />
            Comprobantes Cancelados ante el SAT ({canceladosEnSATList.length})
          </h3>
          <span className="text-xs text-muted">Riesgo inminente de rechazo de deducciones</span>
        </div>

        {canceladosEnSATList.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted">
            No hay comprobantes cancelados en la metadata cruzada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ds-hairline bg-ds-canvas font-semibold text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2.5">
                    UUID
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Tipo / Clasif.
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Emisión
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Contraparte
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    Total MXN
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    Fecha Cancelación
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ds-hairline">
                {canceladosEnSATList.map((cfdi) => (
                  <tr key={cfdi.uuid} className="font-mono transition-colors hover:bg-ds-canvas">
                    <td className="px-3 py-2 font-medium text-ds-primary">{cfdi.uuid}</td>
                    <td className="px-3 py-2 text-ink">
                      {cfdi.tipoComprobante} ({cfdi.clasificacion})
                    </td>
                    <td className="px-3 py-2 text-muted">{cfdi.fechaEmision.split('T')[0]}</td>
                    <td className="px-3 py-2 font-sans text-ink">
                      {cfdi.clasificacion === 'EMITIDO' ? cfdi.nombreReceptor : cfdi.nombreEmisor}
                    </td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums text-ds-error">
                      {formatoMoneda(cfdi.total)}
                    </td>
                    <td className="px-3 py-2 text-ds-warning">
                      {cfdi.fechaCancelacionSAT
                        ? cfdi.fechaCancelacionSAT.split('T')[0]
                        : 'SAT no especifica'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
