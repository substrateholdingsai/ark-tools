import { ShieldCheck, Sparkles } from 'lucide-react';
import { Card, DataTile } from '@/components/ds';
import { CONSTANTES_IMSS } from '../data/uma';
import { formatearMXN } from '../lib/calcularSBC';

export function ExplicacionSBC() {
  return (
    <Card>
      <div className="flex items-center gap-2 font-sans text-sm font-semibold text-ink">
        <Sparkles size={16} className="text-ds-primary" />
        ¿Por qué importa en 2026?
      </div>
      <p className="mt-3 max-w-[46ch] font-sans text-sm leading-normal text-muted">
        El SBC integra prestaciones al salario base (LSS Art. 27). En 2026, la UMA es{' '}
        <strong className="font-medium tabular-nums text-ink">
          {formatearMXN(CONSTANTES_IMSS.umaDiaria)}
        </strong>{' '}
        y el tope superior es 25 UMAs ={' '}
        <strong className="font-medium tabular-nums text-ink">
          {formatearMXN(CONSTANTES_IMSS.topePesos)}
        </strong>{' '}
        (LSS Art. 28). El límite inferior es el salario mínimo general del área geográfica:{' '}
        <strong className="text-ink">{formatearMXN(CONSTANTES_IMSS.salarioMinimoGeneral)}</strong>{' '}
        (zona general) o{' '}
        <strong className="text-ink">{formatearMXN(CONSTANTES_IMSS.salarioMinimoFrontera)}</strong>{' '}
        (ZLFN), según corresponda al trabajador.
      </p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DataTile
          label={
            <span className="flex items-center gap-2">
              <ShieldCheck size={12} />
              Qué es SBC
            </span>
          }
          value="Base para cuotas IMSS, INFONAVIT y riesgos. Salario + parte proporcional de prestaciones."
        />
        <DataTile
          label={
            <span className="flex items-center gap-2">
              <ShieldCheck size={12} />
              Por qué importa
            </span>
          }
          value="Un SBC incorrecto genera diferencias, multas y capitales constitutivos. Calcula bien desde el día 1."
        />
      </div>
    </Card>
  );
}
