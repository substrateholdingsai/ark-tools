// src/tools/auditor-cobranza/components/SeccionConductasAccordion.tsx

import { useState } from 'react';
import { CONDUCTAS_COBRANZA } from '@/data/conductas-cobranza';
import { Button, Card, Checkbox, Chip } from '@/components/ds';

interface SeccionConductasAccordionProps {
  conductasDetectadas: string[];
  onToggleConducta: (id: string) => void;
}

interface SeccionData {
  id: string;
  titulo: string;
  rango: string;
}

const SECCIONES: SeccionData[] = [
  { id: 'I', titulo: 'Identidad y Estructura Legal', rango: '1.1-1.7' },
  { id: 'II', titulo: 'Cobranza y Acoso', rango: '2.1-2.9' },
  { id: 'III', titulo: 'Smishing y Fraude', rango: '3.1-3.7' },
  { id: 'IV', titulo: 'Ciclo Deuda-Extorsión', rango: '4.1-4.7' },
  { id: 'V', titulo: 'Operativos Judiciales', rango: '5.1-5.3' },
  { id: 'VI', titulo: 'Estructura Financiera', rango: '6.1-6.4' },
  { id: 'VII', titulo: 'Contradicciones', rango: '7.1-7.6' },
];

function obtenerColorRiesgo(riesgo: string): string {
  switch (riesgo) {
    case 'CRITICO':
      return 'text-ds-error';
    case 'ALTO':
      return 'text-ds-warning';
    case 'MEDIO':
      return 'text-ds-warning';
    case 'BAJO':
      return 'text-ds-success';
    default:
      return 'text-muted';
  }
}

export function SeccionConductasAccordion({
  conductasDetectadas,
  onToggleConducta,
}: SeccionConductasAccordionProps) {
  const [seccionesAbiertas, setSeccionesAbiertas] = useState<string[]>(['I', 'II']);

  const toggleSeccion = (id: string) => {
    setSeccionesAbiertas((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
  };

  const totalDetectadas = conductasDetectadas.length;

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Conductas Detectadas</h2>
          <p className="mt-1 text-xs text-muted">
            Secciones I–VII • Marque las conductas observadas
          </p>
        </div>
        <Chip>{totalDetectadas} detectadas</Chip>
      </div>

      <div className="space-y-3">
        {SECCIONES.map((seccion) => {
          const conductasSeccion = CONDUCTAS_COBRANZA.filter((c) => c.seccion === seccion.id);
          const detectadasSeccion = conductasSeccion.filter((c) =>
            conductasDetectadas.includes(c.id)
          ).length;
          const estaAbierta = seccionesAbiertas.includes(seccion.id);

          return (
            <div key={seccion.id} className="overflow-hidden rounded-lg border border-ds-hairline">
              <Button
                onClick={() => toggleSeccion(seccion.id)}
                fullWidth
                className="justify-between rounded-none border-0 px-4 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-ds-canvas font-sans text-xs font-semibold text-ds-primary">
                    {seccion.id}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold leading-tight text-ink">
                      {seccion.titulo}
                    </p>
                    <p className="text-xs text-muted">
                      [{seccion.rango}] • {conductasSeccion.length} conductas
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {detectadasSeccion > 0 && (
                    <Chip className="text-ds-error">{detectadasSeccion}</Chip>
                  )}
                  <span
                    className={`text-muted transition-transform ${estaAbierta ? 'rotate-180' : ''}`}
                  >
                    ⌄
                  </span>
                </div>
              </Button>

              {estaAbierta && (
                <div className="space-y-2 border-t border-ds-hairline px-4 py-3">
                  {conductasSeccion.map((conducta) => {
                    const detectada = conductasDetectadas.includes(conducta.id);
                    return (
                      <div
                        key={conducta.id}
                        className={`rounded-md border p-3 ${
                          detectada
                            ? 'border-ds-primary bg-ds-primary-tint'
                            : 'border-ds-hairline bg-surface'
                        }`}
                      >
                        <Checkbox
                          id={conducta.id}
                          checked={detectada}
                          onChange={() => onToggleConducta(conducta.id)}
                          label={
                            <>
                              {conducta.id} — {conducta.titulo}
                            </>
                          }
                          help={conducta.descripcion}
                        />
                        <div className="ml-7 mt-2 flex flex-wrap items-center gap-2">
                          <Chip className={obtenerColorRiesgo(conducta.riesgo)}>
                            {conducta.riesgo}
                          </Chip>
                          {conducta.fundamento && (
                            <span className="text-xs text-muted">{conducta.fundamento}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
