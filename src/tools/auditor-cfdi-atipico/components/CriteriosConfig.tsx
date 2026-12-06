import React from 'react';
import { Sliders, RotateCcw, BookOpen } from 'lucide-react';
import type { CriterioAtipicoConfig } from '../types';
import { Button, Card } from '@/components/ds';

interface CriteriosConfigProps {
  criterios: CriterioAtipicoConfig[];
  onActualizarCriterio: (id: string, activo: boolean, umbral: number) => void;
  onRestablecer: () => void;
}

export const CriteriosConfig: React.FC<CriteriosConfigProps> = ({
  criterios,
  onActualizarCriterio,
  onRestablecer,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-lg font-bold text-ink">
            <Sliders className="h-5 w-5 text-ds-primary" />
            Parámetros y Reglas del Motor Forense
          </h3>
          <p className="mt-1 text-xs text-muted">
            Habilite o ajuste los umbrales estadísticos y fiscales según la política de cumplimiento
            de su despacho.
          </p>
        </div>

        <Button onClick={onRestablecer}>
          <RotateCcw className="h-3.5 w-3.5" /> Restablecer Valores Oficiales
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {criterios.map((c) => (
          <Card key={c.id} className={`space-y-3 p-4 ${c.activo ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-ink">{c.nombre}</h4>
                <p className="mt-0.5 text-xs text-muted">{c.descripcion}</p>
              </div>

              <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={c.activo}
                  onChange={(e) => onActualizarCriterio(c.id, e.target.checked, c.umbral)}
                  className="h-[18px] w-[18px] accent-ds-primary"
                />
              </label>
            </div>

            <div className="flex items-start gap-1.5 rounded-lg border border-ds-hairline bg-ds-canvas p-2.5 text-xs text-muted">
              <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ds-primary" />
              <span>
                <strong>Fundamento:</strong> {c.fundamento}
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-muted">Umbral Parametrizable:</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={c.umbral}
                  disabled={!c.activo}
                  onChange={(e) =>
                    onActualizarCriterio(c.id, c.activo, parseFloat(e.target.value) || 0)
                  }
                  className="w-24 rounded-md border border-ds-border-input bg-surface px-2 py-1 text-right font-mono text-xs tabular-nums text-ink focus:border-ds-primary focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
