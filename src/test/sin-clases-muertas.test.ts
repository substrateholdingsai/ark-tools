import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = join(process.cwd(), 'src');
const PATRON = /\bslate-\d/g;

function archivosFuente(dir: string): string[] {
  const resultado: string[] = [];
  for (const entrada of readdirSync(dir)) {
    const ruta = join(dir, entrada);
    if (statSync(ruta).isDirectory()) {
      resultado.push(...archivosFuente(ruta));
    } else if (/\.(ts|tsx)$/.test(entrada) && !/\.test\.(ts|tsx)$/.test(entrada)) {
      resultado.push(ruta);
    }
  }
  return resultado;
}

describe('guardia: sin clases muertas slate-*', () => {
  it('ningún archivo fuente usa clases slate-<n> (tailwind.config.js no define la paleta)', () => {
    const hallazgos: string[] = [];

    for (const archivo of archivosFuente(SRC_DIR)) {
      const lineas = readFileSync(archivo, 'utf8').split(/\r?\n/);
      lineas.forEach((linea, indice) => {
        for (const coincidencia of linea.matchAll(PATRON)) {
          hallazgos.push(`${relative(process.cwd(), archivo)}:${indice + 1}: ${coincidencia[0]}`);
        }
      });
    }

    expect(hallazgos).toEqual([]);
  });
});
