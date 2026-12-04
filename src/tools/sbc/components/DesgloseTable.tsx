import { Card, DataTile, SummaryRow } from '@/components/ds';
import { CONSTANTES_IMSS } from '../data/uma';
import { formatearFactor, formatearMXN } from '../lib/calcularSBC';
import type { ParametrosSBC, ResultadoSBC } from '../types';

interface DesgloseTableProps {
  parametros: ParametrosSBC;
  resultado: ResultadoSBC;
}

export function DesgloseTable({ parametros, resultado }: DesgloseTableProps) {
  const { desglose, factor } = resultado;
  return (
    <Card data-testid="desglose-sbc">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-sans text-base font-semibold text-ink">Desglose del factor</h3>
        <span className="font-sans text-xs text-muted">LSS Art. 27</span>
      </div>
      <div className="space-y-1">
        <SummaryRow
          label={
            <>
              <span className="block">Base</span>
              <span className="block text-xs text-muted">Salario diario</span>
            </>
          }
          value={`+${formatearFactor(1)}`}
          className="border-t-0"
        />
        <SummaryRow
          label={
            <>
              <span className="block">Vacaciones</span>
              <span className="block text-xs text-muted">
                {parametros.diasVacaciones}d × {parametros.primaVacacional}% ÷ 365
              </span>
            </>
          }
          value={`+${formatearFactor(desglose.aporteVacaciones)}`}
        />
        <SummaryRow
          label={
            <>
              <span className="block">Aguinaldo</span>
              <span className="block text-xs text-muted">{parametros.diasAguinaldo}d ÷ 365</span>
            </>
          }
          value={`+${formatearFactor(desglose.aporteAguinaldo)}`}
        />
        <SummaryRow label="Factor de integración" value={formatearFactor(factor)} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <DataTile label="Días prima" value={`${desglose.diasPrimaVacacional.toFixed(2)} días`} />
        <DataTile label="Integración anual" value={`${desglose.diasIntegracion.toFixed(2)} días`} />
        <DataTile label="SBC bruto" value={formatearMXN(resultado.sbcBruto)} />
        <DataTile
          label="Tope 25 UMA (DOF)"
          value={`${formatearMXN(CONSTANTES_IMSS.umaDiaria)} × 25 = ${formatearMXN(CONSTANTES_IMSS.topePesos)}`}
        />
      </div>
      <div className="mt-4 border-t border-ds-hairline pt-3 text-xs text-muted">
        1 + {formatearFactor(desglose.aporteVacaciones)} +{' '}
        {formatearFactor(desglose.aporteAguinaldo)}
      </div>
    </Card>
  );
}
