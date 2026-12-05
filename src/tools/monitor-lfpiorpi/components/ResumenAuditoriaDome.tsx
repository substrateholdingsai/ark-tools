/**
 * ARK LEDGER — Resumen Ejecutivo de Auditoría Antilavado LFPIORPI
 */

import React from 'react';
import { Users, AlertTriangle, ShieldAlert, CheckCircle2, DollarSign } from 'lucide-react';
import { Card, SummaryRow, TotalBlock } from '@/components/ds';
import type { ResumenMonitorLFPIORPI } from '../types';

interface Props {
  resumen: ResumenMonitorLFPIORPI;
}

export const ResumenAuditoriaDome: React.FC<Props> = ({ resumen }) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <div className="mb-2 flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Clientes</span>
            <Users size={16} className="text-ds-primary" />
          </div>
          <SummaryRow
            label={<>{resumen.totalOperaciones} pagos evaluados</>}
            value={resumen.totalClientes}
          />
        </Card>

        <Card className="border-ds-error p-4">
          <div className="mb-2 flex items-center justify-between text-ds-error">
            <span className="text-xs font-semibold">Avisos UIF (Rojo)</span>
            <ShieldAlert size={16} />
          </div>
          <SummaryRow label="Obligación de reporte" value={resumen.clientesRojo} />
        </Card>

        <Card className="border-ds-warning p-4">
          <div className="mb-2 flex items-center justify-between text-ds-warning">
            <span className="text-xs font-semibold">Identificación (Gold)</span>
            <AlertTriangle size={16} />
          </div>
          <SummaryRow label="Integrar expediente" value={resumen.clientesAmarillo} />
        </Card>

        <Card className="border-ds-success p-4">
          <div className="mb-2 flex items-center justify-between text-ds-success">
            <span className="text-xs font-semibold">Normales (Verde)</span>
            <CheckCircle2 size={16} />
          </div>
          <SummaryRow label="Bajo los umbrales" value={resumen.clientesVerde} />
        </Card>

        <Card className="col-span-2 p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-semibold">Cobranza Total</span>
            <DollarSign size={16} className="text-ds-primary" />
          </div>
          <TotalBlock
            label="Base de cálculo auditada"
            value={`$${resumen.montoTotalEvaluado.toLocaleString('es-MX', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}`}
          />
        </Card>
      </div>
    </div>
  );
};
