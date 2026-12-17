import { describe, it, expect } from 'vitest';
import { CATALOGO_2026 } from '../src/data/valores-vigentes/catalogo';
import { diagnosticarVigencias, tablaMarkdown } from './diagnostico-vigencias';

describe('diagnóstico de vigencias (orden v104, C1)', () => {
  it('a mitad de 2026 ningún concepto vigente en 2026 da error', () => {
    const filas = diagnosticarVigencias('2026-06-15');
    const vigentes2026 = filas.filter((f) => f.inicio <= '2026-06-15' && f.fin >= '2026-06-15');
    expect(vigentes2026.length).toBeGreaterThan(0);
    for (const f of vigentes2026) {
      expect(f.resultado.startsWith('ok')).toBe(true);
    }
  });

  it('el 2027-01-02 devuelve una fila por entrada del catálogo', () => {
    const filas = diagnosticarVigencias('2027-01-02');
    expect(filas).toHaveLength(CATALOGO_2026.length);
    expect(tablaMarkdown(filas).split('\n')).toHaveLength(CATALOGO_2026.length + 2);
  });
});
