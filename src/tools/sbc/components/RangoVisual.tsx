import { Card } from '@/components/ds';
import { CONSTANTES_IMSS } from '../data/uma';
import { formatearMXN } from '../lib/calcularSBC';
import type { ResultadoSBC } from '../types';

interface RangoVisualProps {
  resultado: ResultadoSBC;
}

export function RangoVisual({ resultado }: RangoVisualProps) {
  const { sbcFinal, porcentajeDelTope, salarioMinimoAplicado } = resultado;
  const porcentajeMinimo = (salarioMinimoAplicado / CONSTANTES_IMSS.topePesos) * 100;

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-sans text-base font-semibold text-ink">Posición en el rango IMSS</h3>
        <span className="font-sans text-xs text-muted">
          {porcentajeDelTope.toFixed(1)}% del tope
        </span>
      </div>
      <div className="mb-2 flex flex-wrap justify-between gap-2 font-sans text-xs text-muted">
        <span>Mín zona {formatearMXN(salarioMinimoAplicado)}</span>
        <span>25 UMA {formatearMXN(CONSTANTES_IMSS.topePesos)}</span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-full border border-ds-hairline bg-ds-canvas">
        <div
          className="h-full rounded-full bg-ds-primary transition-all duration-500 ease-out"
          style={{ width: `${porcentajeDelTope}%` }}
        />
        <div
          className="absolute bottom-0 top-0 w-0.5 bg-ds-warning"
          style={{ left: `${porcentajeMinimo}%` }}
          aria-label="Salario mínimo de zona"
        />
        {sbcFinal > 0 && (
          <div
            className="absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-surface bg-ds-primary"
            style={{ left: `calc(${Math.min(100, Math.max(0, porcentajeDelTope))}% - 6px)` }}
            aria-label="SBC actual"
          />
        )}
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-2 font-sans text-xs">
        <span className="text-muted">
          {sbcFinal > 0
            ? `${porcentajeDelTope.toFixed(1)}% del tope`
            : 'Ingresa un salario para ver la posición'}
        </span>
        {sbcFinal > 0 && (
          <span className="font-medium tabular-nums text-ink">
            {formatearMXN(CONSTANTES_IMSS.topePesos - sbcFinal)} restantes
          </span>
        )}
      </div>
    </Card>
  );
}
