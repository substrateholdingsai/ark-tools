import type { SectorPerfil } from './types';

const ALTA: string[] = ['resico', 'recargos', 'validador', 'xml-excel', 'timbrado'];
const MEDIA: string[] = [
  'nomina',
  'isn',
  'sbc',
  'finiquitos',
  'cierre-nomina',
  'auditor-cfdi-atipico',
  'spei',
  'caja-codi',
  'leasing',
  'balance-general',
  'guia-sat-imss',
];
const BAJA: string[] = [
  'modalidad40',
  'anexo24',
  'repse',
  'auditor-cobranza',
  'mapa-activos',
  'monitor-lfpiorpi',
  'retencion-clinicas',
];

export const ORDEN_ALTA_MEDICINA: string[] = [
  'resico',
  'recargos',
  'validador',
  'xml-excel',
  'timbrado',
  'retencion-clinicas',
];

export const medicina: SectorPerfil = {
  id: 'medicina',
  prioridades: {
    ...Object.fromEntries(ALTA.map((id) => [id, 'alta' as const])),
    ...Object.fromEntries(MEDIA.map((id) => [id, 'media' as const])),
    ...Object.fromEntries(BAJA.map((id) => [id, 'baja' as const])),
  },
};
