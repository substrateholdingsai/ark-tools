// src/tools/auditor-cobranza/components/ListaDetallesDictamen.tsx

import type { DetalleDictamen } from '../types';
import { Card, Chip } from '@/components/ds';

interface ListaDetallesDictamenProps {
  detalles: DetalleDictamen[];
}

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

function obtenerColorCategoria(categoria: string): string {
  switch (categoria) {
    case 'hallazgo':
      return 'text-ds-error';
    case 'observacion':
      return 'text-ds-warning';
    default:
      return 'text-muted';
  }
}

export function ListaDetallesDictamen({ detalles }: ListaDetallesDictamenProps) {
  if (detalles.length === 0) {
    return (
      <Card className="p-6 text-center">
        <p className="text-sm text-muted">
          No hay detalles para mostrar. Complete la evaluación de comparadores y conductas.
        </p>
      </Card>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-ds-hairline bg-surface">
      <div className="border-b border-ds-hairline bg-ds-canvas px-5 py-4">
        <h3 className="text-base font-semibold text-ink">Detalles del Dictamen</h3>
        <p className="mt-0.5 text-xs text-muted">
          {detalles.length} elementos ordenados por severidad
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-ds-hairline bg-ds-canvas text-xs font-semibold text-muted">
              <th scope="col" className="px-4 py-2.5 text-left">
                TIPO
              </th>
              <th scope="col" className="px-4 py-2.5 text-left">
                ID / CÓDIGO
              </th>
              <th scope="col" className="px-4 py-2.5 text-left">
                TÍTULO
              </th>
              <th scope="col" className="px-4 py-2.5 text-left">
                ESTADO
              </th>
              <th scope="col" className="px-4 py-2.5 text-left">
                RIESGO
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                PUNTOS
              </th>
              <th scope="col" className="px-4 py-2.5 text-left">
                FUNDAMENTO
              </th>
            </tr>
          </thead>
          <tbody>
            {detalles.map((detalle) => (
              <tr
                key={`${detalle.tipo}-${detalle.id}`}
                className="border-b border-ds-hairline transition-colors hover:bg-ds-canvas"
              >
                <td className="px-4 py-3">
                  <Chip className={obtenerColorCategoria(detalle.categoria)}>
                    {detalle.tipo.toUpperCase()}
                  </Chip>
                </td>
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-ink">{detalle.codigo ?? detalle.id}</span>
                </td>
                <td className="px-4 py-3">
                  <p className="max-w-[200px] truncate text-sm font-semibold leading-tight text-ink">
                    {detalle.titulo}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs text-muted">{detalle.estado ?? '—'}</span>
                </td>
                <td className="px-4 py-3">
                  <Chip className={obtenerColorRiesgo(detalle.riesgo)}>{detalle.riesgo}</Chip>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="font-mono text-sm font-semibold tabular-nums text-ink">
                    {detalle.puntos}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="inline-block max-w-[150px] truncate text-xs text-muted">
                    {detalle.fundamento ?? '—'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
