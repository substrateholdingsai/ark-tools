import { describe, expect, it } from 'vitest';
import { fichaCompleta, leerFicha } from '@/config/sectores/fichaFiscal';

describe('fichaFiscal — leerFicha', () => {
  it('null client -> null', () => {
    expect(leerFicha(null)).toBeNull();
  });

  it('metadata sin ficha -> null', () => {
    expect(leerFicha({ metadata: {} } as any)).toBeNull();
  });

  it('ficha válida -> objeto', () => {
    const client = {
      metadata: {
        fichaFiscal: {
          regimen: 'pf_actividad_profesional',
          formaFacturacion: 'persona_fisica',
          sedes: ['Hospital A'],
          aseguradoras: ['Seguros X'],
          actualizada: '2026-03-15',
        },
      },
    };
    expect(leerFicha(client as any)).toEqual({
      regimen: 'pf_actividad_profesional',
      formaFacturacion: 'persona_fisica',
      sedes: ['Hospital A'],
      aseguradoras: ['Seguros X'],
      actualizada: '2026-03-15',
    });
  });

  it('regimen fuera de catálogo -> null', () => {
    const client = {
      metadata: {
        fichaFiscal: {
          regimen: 'xyz',
          formaFacturacion: 'persona_fisica',
          sedes: [],
          aseguradoras: [],
          actualizada: '2026-03-15',
        },
      },
    };
    expect(leerFicha(client as any)).toBeNull();
  });
});

describe('fichaFiscal — fichaCompleta', () => {
  it('null -> false', () => {
    expect(fichaCompleta(null as any)).toBe(false);
  });
  it('regimen y forma no nulos -> true', () => {
    expect(
      fichaCompleta({
        regimen: 'pf_resico',
        formaFacturacion: 'sociedad_civil',
        sedes: [],
        aseguradoras: [],
        actualizada: '2026-03-15',
      } as any)
    ).toBe(true);
  });
  it('regimen null -> false', () => {
    expect(
      fichaCompleta({
        regimen: null,
        formaFacturacion: 'persona_fisica',
        sedes: [],
        aseguradoras: [],
        actualizada: '2026-03-15',
      } as any)
    ).toBe(false);
  });
});
