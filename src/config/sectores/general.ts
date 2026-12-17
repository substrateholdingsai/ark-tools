import type { SectorPerfil } from './types';

const TODAS: string[] = [
  'isn',
  'sbc',
  'nomina',
  'finiquitos',
  'cierre-nomina',
  'modalidad40',
  'resico',
  'xml-excel',
  'validador',
  'anexo24',
  'spei',
  'timbrado',
  'leasing',
  'caja-codi',
  'guia-sat-imss',
  'auditor-cobranza',
  'mapa-activos',
  'balance-general',
  'monitor-lfpiorpi',
  'recargos',
  'auditor-cfdi-atipico',
  'retencion-clinicas',
  'repse',
];

export const general: SectorPerfil = {
  id: 'general',
  prioridades: Object.fromEntries(TODAS.map((id) => [id, 'media' as const])),
};
