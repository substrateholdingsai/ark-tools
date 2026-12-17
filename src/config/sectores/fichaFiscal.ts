export type RegimenFicha = 'pf_actividad_profesional' | 'pf_resico' | 'pm_general' | 'pm_resico';

export type FormaFacturacion = 'persona_fisica' | 'sociedad_civil' | 'sociedad_mercantil';

export interface FichaFiscal {
  regimen: RegimenFicha | null;
  formaFacturacion: FormaFacturacion | null;
  sedes: string[];
  aseguradoras: string[];
  actualizada: string;
}

const REGIMENES_VALIDOS = new Set<RegimenFicha>([
  'pf_actividad_profesional',
  'pf_resico',
  'pm_general',
  'pm_resico',
]);

const FORMAS_VALIDAS = new Set<FormaFacturacion>([
  'persona_fisica',
  'sociedad_civil',
  'sociedad_mercantil',
]);

export const ETIQUETAS_REGIMEN: Record<RegimenFicha, string> = {
  pf_actividad_profesional: 'Persona física con actividad profesional',
  pf_resico: 'Persona física en RESICO',
  pm_general: 'Persona moral, régimen general',
  pm_resico: 'Persona moral en RESICO',
};

export const ETIQUETAS_FORMA_FACTURACION: Record<FormaFacturacion, string> = {
  persona_fisica: 'Como persona física',
  sociedad_civil: 'Sociedad civil',
  sociedad_mercantil: 'Sociedad mercantil',
};

function esFichaValida(value: unknown): value is FichaFiscal {
  if (!value || typeof value !== 'object') return false;
  const f = value as Record<string, unknown>;
  if (f.regimen !== null && !REGIMENES_VALIDOS.has(f.regimen as RegimenFicha)) return false;
  if (f.formaFacturacion !== null && !FORMAS_VALIDAS.has(f.formaFacturacion as FormaFacturacion))
    return false;
  if (!Array.isArray(f.sedes)) return false;
  if (!Array.isArray(f.aseguradoras)) return false;
  if (typeof f.actualizada !== 'string') return false;
  if (!f.sedes.every((s) => typeof s === 'string')) return false;
  if (!f.aseguradoras.every((s) => typeof s === 'string')) return false;
  if (f.sedes.length > 5) return false;
  if (f.aseguradoras.length > 10) return false;
  if (f.sedes.some((s) => s.length > 80)) return false;
  if (f.aseguradoras.some((s) => s.length > 80)) return false;
  return true;
}

export function leerFicha(client: unknown): FichaFiscal | null {
  if (!client || typeof client !== 'object') return null;
  const c = client as Record<string, unknown>;
  const metadata = c.metadata as Record<string, unknown> | null | undefined;
  if (!metadata || typeof metadata !== 'object') return null;
  const ficha = (metadata as Record<string, unknown>).fichaFiscal;
  if (!esFichaValida(ficha)) return null;
  return ficha as FichaFiscal;
}

export function fichaCompleta(ficha: FichaFiscal | null | undefined): boolean {
  return !!ficha && ficha.regimen !== null && ficha.formaFacturacion !== null;
}
