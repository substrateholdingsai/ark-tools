export type SectorId = 'general' | 'medicina';

export type Prioridad = 'alta' | 'media' | 'baja';

export type SectorPerfil = {
  id: SectorId;
  prioridades: Record<string, Prioridad>;
};

export type SectorCliente =
  | {
      sector?: string | null;
      entidad?: string | null;
      metadata?: { sector?: string | null; entidad?: string | null } | null;
    }
  | null
  | undefined;
