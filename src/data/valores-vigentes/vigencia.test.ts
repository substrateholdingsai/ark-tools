import { describe, it, expect } from 'vitest';
import { evaluarVigencia, evaluarLote, idSucesorEnCatalogo } from './vigencia';
import { CATALOGO_2026 } from './catalogo';
import type { ValorFiscal } from './tipos';

const base: Omit<ValorFiscal, 'id' | 'vigencia' | 'fuente' | 'verificadoPor'> = {
  nombre: 'Test',
  valor: 100,
  unidad: 'MXN',
  concepto: 'TEST_CONCEPTO',
  criticidad: 'ALTA',
  esProyeccion: false,
};

function makeValor(id: string, inicio: string, fin: string | null): ValorFiscal {
  return {
    ...base,
    id,
    concepto: 'TEST_CONCEPTO',
    vigencia: { inicio, fin },
    fuente: {
      organismo: 'SAT',
      publicacion: 'DOF 01/01/2026',
      urlDOF: 'https://dof.gob.mx/test',
      referencia: 'Art. test',
    },
    verificadoPor: 'Test — 2026-01-01',
  };
}

describe('evaluarVigencia', () => {
  const ref = new Date(Date.UTC(2026, 5, 15, 12)); // 15 jun 2026

  it('marca vigente si está dentro del rango', () => {
    const v = makeValor('x', '2026-01-01', '2026-12-31');
    const r = evaluarVigencia(v, { fechaReferencia: ref });
    expect(r.estado).toBe('vigente');
    expect(r.requiereAtencion).toBe(false);
  });

  it('marca proximo-vencer a 60 días o menos', () => {
    const v = makeValor('x', '2026-01-01', '2026-07-31');
    const r = evaluarVigencia(v, { fechaReferencia: ref });
    expect(r.estado).toBe('proximo-vencer');
    expect(r.diasRestantes).toBeLessThanOrEqual(60);
    expect(r.requiereAtencion).toBe(true);
  });

  it('marca vencido si pasó la fecha fin', () => {
    const v = makeValor('x', '2026-01-01', '2026-05-31');
    const r = evaluarVigencia(v, { fechaReferencia: ref });
    expect(r.estado).toBe('vencido');
    expect(r.requiereAtencion).toBe(true);
  });

  it('trata vigencia.fin=null como vigente infinito', () => {
    const v = makeValor('x', '2020-01-01', null);
    const r = evaluarVigencia(v, { fechaReferencia: ref });
    expect(r.estado).toBe('vigente');
    expect(r.diasRestantes).toBeNull();
  });

  it('marca proximo-vencer si aún no entra en vigor', () => {
    const v = makeValor('x', '2026-08-01', '2026-12-31');
    const r = evaluarVigencia(v, { fechaReferencia: ref });
    expect(r.estado).toBe('proximo-vencer');
    expect(r.diasRestantes).toBeGreaterThan(0);
  });

  it('respeta diasAlerta configurable', () => {
    const v = makeValor('x', '2026-01-01', '2026-08-15');
    const r30 = evaluarVigencia(v, { fechaReferencia: ref, diasAlerta: 30 });
    const r90 = evaluarVigencia(v, { fechaReferencia: ref, diasAlerta: 90 });
    expect(r30.estado).toBe('vigente');
    expect(r90.estado).toBe('proximo-vencer');
  });
});

describe('evaluarLote', () => {
  const ref = new Date(Date.UTC(2026, 5, 15, 12));

  it('clasifica correctamente un lote mixto', () => {
    const lote = [
      makeValor('a', '2026-01-01', '2026-12-31'), // vigente
      makeValor('b', '2026-01-01', '2026-07-01'), // proximo
      makeValor('c', '2026-01-01', '2026-03-01'), // vencido
    ];
    const r = evaluarLote(lote, { fechaReferencia: ref });
    expect(r.vigentes.map((v) => v.id)).toEqual(['a']);
    expect(r.proximosAVencer.map((v) => v.id)).toEqual(['b']);
    expect(r.vencidos.map((v) => v.id)).toEqual(['c']);
    expect(r.criticos.map((v) => v.id)).toEqual(['c']);
  });
});

describe('valores históricos con sucesor en el catálogo', () => {
  it('ISN Yucatán 2025 es histórico en 2026, no vencido', () => {
    const v = CATALOGO_2026.find((x) => x.id === 'ISN_YUC_2025_GENERAL')!;
    const r = evaluarVigencia(v, { fechaReferencia: new Date('2026-12-08T12:00:00Z') });
    expect(r.estado).toBe('historico');
    expect(r.requiereAtencion).toBe(false);
    expect(r.mensaje).toContain('ISN_YUC_2026_GENERAL');
    expect(r.mensaje).not.toMatch(/Actualizar/);
  });

  it('busca el sucesor cambiando el año del id', () => {
    const ids = new Set(['ISN_YUC_2026_GENERAL', 'UMA_2027']);
    expect(idSucesorEnCatalogo('ISN_YUC_2025_GENERAL', ids)).toBe('ISN_YUC_2026_GENERAL');
    expect(idSucesorEnCatalogo('UMA_2026', ids)).toBe('UMA_2027');
    expect(idSucesorEnCatalogo('UMA_2025', ids)).toBeNull();
    expect(idSucesorEnCatalogo('SIN_ANIO', ids)).toBeNull();
  });

  it('un valor vencido sin sucesor sigue vencido', () => {
    const v = CATALOGO_2026.find((x) => x.id === 'ISN_YUC_2026_GENERAL')!;
    const r = evaluarVigencia(v, { fechaReferencia: new Date('2027-02-01T12:00:00Z') });
    expect(r.estado).toBe('vencido');
  });
});
