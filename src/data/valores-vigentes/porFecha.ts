import { CATALOGO_2026 } from './catalogo';
import type { ValorFiscal } from './tipos';

/**
 * Error lanzado cuando no existe valor vigente para un concepto en una fecha.
 * Siempre trae el concepto y la fecha consultada.
 */
export class SinValorVigenteError extends Error {
  readonly concepto: string;
  readonly fecha: string;

  constructor(concepto: string, fecha: string) {
    super(`Sin valor vigente para el concepto "${concepto}" en la fecha ${fecha}.`);
    this.name = 'SinValorVigenteError';
    this.concepto = concepto;
    this.fecha = fecha;
  }
}

/**
 * Error lanzado cuando el catálogo está mal formado: dos entradas del mismo
 * concepto cubren la fecha consultada (vigencias traslapasadas).
 */
export class ErrorCatalogoMalFormado extends Error {
  readonly concepto: string;
  readonly fecha: string;
  readonly entradas: readonly ValorFiscal[];

  constructor(concepto: string, fecha: string, entradas: readonly ValorFiscal[]) {
    super(
      `Catálogo mal formado: múltiples entradas vigentes para el concepto "${concepto}" en la fecha ${fecha}: ${entradas.map((e) => e.id).join(', ')}.`
    );
    this.name = 'ErrorCatalogoMalFormado';
    this.concepto = concepto;
    this.fecha = fecha;
    this.entradas = entradas;
  }
}

/**
 * Fecha de hoy en America/Mexico_City, formato ISO YYYY-MM-DD.
 */
export function hoyMexico(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}

/**
 * Entradas del catálogo cuyo concepto coincide y cuya vigencia cubre `fecha`
 * (inicio <= fecha <= fin ?? ∞).
 */
function filtrarVigentes(
  catalogo: readonly ValorFiscal[],
  concepto: string,
  fecha: string
): ValorFiscal[] {
  return catalogo.filter((v) => {
    if (v.concepto !== concepto) return false;
    if (v.vigencia.inicio > fecha) return false;
    if (v.vigencia.fin !== null && fecha > v.vigencia.fin) return false;
    return true;
  });
}

/**
 * Devuelve el valor vigente de un concepto en una fecha dada.
 *
 * - `fecha` por defecto: hoy en America/Mexico_City.
 * - Si hay dos entradas vigentes para el concepto en esa fecha → ErrorCatalogoMalFormado.
 * - Si no hay ninguna → SinValorVigenteError (concepto y fecha).
 * Nunca devuelve el valor de otro año en silencio.
 */
export function valorVigenteEn(
  concepto: string,
  fecha: string = hoyMexico(),
  catalogo: readonly ValorFiscal[] = CATALOGO_2026
): ValorFiscal['valor'] {
  const vigentes = filtrarVigentes(catalogo, concepto, fecha);
  if (vigentes.length > 1) {
    throw new ErrorCatalogoMalFormado(concepto, fecha, vigentes);
  }
  if (vigentes.length === 0) {
    throw new SinValorVigenteError(concepto, fecha);
  }
  return vigentes[0]!.valor;
}

/**
 * Devuelve la entrada completa del catálogo vigente para un concepto en una
 * fecha dada. Útil para citar la fuente (DOF) desde el expediente.
 */
export function entradaVigenteEn(
  concepto: string,
  fecha: string = hoyMexico(),
  catalogo: readonly ValorFiscal[] = CATALOGO_2026
): ValorFiscal {
  const vigentes = filtrarVigentes(catalogo, concepto, fecha);
  if (vigentes.length > 1) {
    throw new ErrorCatalogoMalFormado(concepto, fecha, vigentes);
  }
  if (vigentes.length === 0) {
    throw new SinValorVigenteError(concepto, fecha);
  }
  return vigentes[0]!;
}
