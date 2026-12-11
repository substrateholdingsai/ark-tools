import { describe, it, expect } from 'vitest';
import { MODULOS } from './modulos';

describe('MODULOS', () => {
  it('son 5 en el orden de la tabla', () => {
    expect(MODULOS.map((m) => m.id)).toEqual([
      'nomina-laboral',
      'impuestos',
      'cfdi-sat',
      'finanzas-cobros',
      'compliance',
    ]);
  });
});
EOF;
