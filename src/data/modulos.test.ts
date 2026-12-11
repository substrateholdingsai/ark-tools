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

  it('tienen etiqueta, titulo y descripcion exactos', () => {
    const esperado = [
      {
        id: 'nomina-laboral',
        etiqueta: 'Nómina y laboral',
        titulo: 'Nómina y laboral',
        descripcion:
          'Nómina, cuotas IMSS, ISN estatal y finiquitos con fundamento en LISR, LSS, LFT y leyes de hacienda estatales.',
      },
      {
        id: 'impuestos',
        etiqueta: 'Impuestos',
        titulo: 'Impuestos',
        descripcion: 'Pagos provisionales, actualización y recargos, y retenciones estatales.',
      },
      {
        id: 'cfdi-sat',
        etiqueta: 'CFDI y SAT',
        titulo: 'CFDI y SAT',
        descripcion:
          'Conversión, validación, conciliación y auditoría de comprobantes fiscales, y timbrado en preview.',
      },
      {
        id: 'finanzas-cobros',
        etiqueta: 'Finanzas y cobros',
        titulo: 'Finanzas y cobros',
        descripcion: 'Links de pago, cobro con CoDi, leasing y balance comparativo.',
      },
      {
        id: 'compliance',
        etiqueta: 'Compliance y defensa',
        titulo: 'Compliance y defensa',
        descripcion: 'Defensa ante SAT e IMSS, auditoría legal, REPSE y prevención de lavado.',
      },
    ] as const;
    expect(MODULOS).toHaveLength(5);
    MODULOS.forEach((m, i) => {
      const e = esperado[i]!;
      expect(m.id).toBe(e.id);
      expect(m.etiqueta).toBe(e.etiqueta);
      expect(m.titulo).toBe(e.titulo);
      expect(m.descripcion).toBe(e.descripcion);
    });
  });
});
