import { describe, expect, it } from 'vitest';
import { CONCEPTOS_DEFAULT, ESTADOS } from '../data/estados';
import { calcularResultadoISN } from './calcularISN';
import type { ResultadoISN } from '../types';

const CAMPOS_NUMERICOS = [
  'baseGravable',
  'totalExento',
  'totalPercepciones',
  'tasa',
  'tasaBruta',
  'tasaEfectiva',
  'isnBruto',
  'estimulo',
  'isn',
  'isnNeto',
] as const satisfies ReadonlyArray<keyof ResultadoISN>;

function valoresNumericos(resultado: ResultadoISN) {
  return Object.fromEntries(CAMPOS_NUMERICOS.map((campo) => [campo, resultado[campo]]));
}

describe('seguridad de opciones exclusivas de Yucatán', () => {
  it.each(ESTADOS.filter(({ id }) => id !== 'YUC'))(
    'no altera el resultado de $nombre',
    (estado) => {
      const resultadoDefault = calcularResultadoISN(CONCEPTOS_DEFAULT, estado);
      const resultadoConOpcionesYuc = calcularResultadoISN(CONCEPTOS_DEFAULT, estado, {
        esMicroPequena2026: true,
        esGobiernoEstatal: true,
        aplica27A: true,
      });

      expect(valoresNumericos(resultadoConOpcionesYuc)).toEqual(valoresNumericos(resultadoDefault));
    }
  );
});
