import type { SectorId, Prioridad, SectorPerfil, SectorCliente } from './types';
import { general } from './general';
import { medicina, ORDEN_ALTA_MEDICINA } from './medicina';

export type { SectorId, Prioridad, SectorPerfil } from './types';

export const SECTORES: Record<SectorId, SectorPerfil> = {
  general,
  medicina,
};

export function sectorDeCliente(client: SectorCliente): SectorId {
  const sector =
    client?.sector ??
    (client as { metadata?: { sector?: string | null } } | null | undefined)?.metadata?.sector;
  if (sector === 'medicina') return 'medicina';
  return 'general';
}

export function prioridadEn(
  sector: SectorId | string,
  toolId: string,
  opts?: { entidad?: string | null }
): Prioridad {
  if (sector !== 'medicina') return 'media';
  if (toolId === 'retencion-clinicas') {
    return opts?.entidad === 'YUC' ? 'alta' : 'baja';
  }
  return (medicina.prioridades[toolId] ?? 'baja') as Prioridad;
}

export { ORDEN_ALTA_MEDICINA };
