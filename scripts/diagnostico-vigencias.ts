/**
 * Diagnóstico de vigencias del catálogo fiscal para una fecha (orden v104, C1).
 *
 * Solo lectura: no escribe archivos ni usa la red. Para cada entrada de
 * CATALOGO_2026 pide su concepto por fecha con `valorVigenteEn` y reporta si
 * hay valor o qué error lanza.
 *
 * Uso: pnpm diag:vigencias [YYYY-MM-DD]   (por defecto 2027-01-02)
 */
import { CATALOGO_2026 } from '../src/data/valores-vigentes/catalogo';
import { valorVigenteEn } from '../src/data/valores-vigentes/porFecha';
import type { ValorFiscal } from '../src/data/valores-vigentes/tipos';

export const FECHA_POR_DEFECTO = '2027-01-02';

export interface FilaDiagnostico {
  readonly id: string;
  readonly concepto: string;
  readonly valor: string;
  readonly inicio: string;
  readonly fin: string;
  readonly resultado: string;
}

function formatoValor(valor: unknown): string {
  if (typeof valor === 'number' || typeof valor === 'string') return String(valor);
  return 'tabla';
}

export function diagnosticarVigencias(
  fecha: string = FECHA_POR_DEFECTO,
  catalogo: readonly ValorFiscal[] = CATALOGO_2026
): FilaDiagnostico[] {
  return catalogo.map((v) => {
    let resultado: string;
    try {
      resultado = `ok (${formatoValor(valorVigenteEn(v.concepto, fecha, catalogo))})`;
    } catch (e) {
      resultado = e instanceof Error ? e.name : 'error desconocido';
    }
    return {
      id: v.id,
      concepto: v.concepto,
      valor: formatoValor(v.valor),
      inicio: v.vigencia.inicio,
      fin: v.vigencia.fin ?? 'null',
      resultado,
    };
  });
}

export function tablaMarkdown(filas: readonly FilaDiagnostico[]): string {
  const encabezado =
    '| id | concepto | valor | inicio | fin | resultado |\n| --- | --- | --- | --- | --- | --- |';
  const cuerpo = filas
    .map(
      (f) => `| ${f.id} | ${f.concepto} | ${f.valor} | ${f.inicio} | ${f.fin} | ${f.resultado} |`
    )
    .join('\n');
  return `${encabezado}\n${cuerpo}`;
}

const esCli = (process.argv[1] ?? '')
  .replace(/\\/g, '/')
  .endsWith('scripts/diagnostico-vigencias.ts');
if (esCli) {
  const fecha = process.argv[2] ?? FECHA_POR_DEFECTO;
  console.log(`Diagnóstico de vigencias para ${fecha}\n`);
  console.log(tablaMarkdown(diagnosticarVigencias(fecha)));
}
