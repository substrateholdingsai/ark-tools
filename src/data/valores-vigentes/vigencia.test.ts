import { describe, it, expect } from 'vitest';
import { evaluarVigencia, evaluarLote, tieneReemplazoVigente } from './vigencia';
import type { ValorFiscal } from './tipos';

const base: Omit<ValorFiscal, 'id' | 'vigencia' | 'fuente' | 'verificadoPor'> = {
  nombre: 'Test',
  valor: 100,
  unidad: 'MXN',
  concepto: 'TEST_CONCEPTO',
  criticidad: 'ALTA',
  esProyeccion: false,
};

function makeValor(
  id: string,
  inicio: string,
  fin: string | null,
  concepto = 'TEST_CONCEPTO'
): ValorFiscal {
  return {
    ...base,
    id,
    concepto,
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
      makeValor('a', '2026-01-01', '2026-12-31', 'A'), // vigente
      makeValor('b', '2026-01-01', '2026-07-01', 'B'), // proximo
      makeValor('c', '2026-01-01', '2026-03-01', 'C'), // vencido
    ];
    const r = evaluarLote(lote, { fechaReferencia: ref });
    expect(r.vigentes.map((v) => v.id)).toEqual(['a']);
    expect(r.proximosAVencer.map((v) => v.id)).toEqual(['b']);
    expect(r.vencidos.map((v) => v.id)).toEqual(['c']);
    expect(r.criticos.map((v) => v.id)).toEqual(['c']);
  });

  it('un vencido con reemplazo vigente va a historicos y no genera alerta', () => {
    const lote = [
      makeValor('viejo', '2025-01-01', '2025-12-31'),
      makeValor('nuevo', '2026-01-01', '2026-12-31'),
    ];
    const r = evaluarLote(lote, { fechaReferencia: ref });
    expect(r.historicos.map((v) => v.id)).toEqual(['viejo']);
    expect(r.vencidos).toEqual([]);
    expect(r.criticos).toEqual([]);
  });

  it('un valor que aún no entra en vigor va a futuros, y su antecesor no se alerta', () => {
    const lote = [
      makeValor('actual', '2026-01-01', '2026-07-01'),
      makeValor('siguiente', '2026-07-02', '2026-12-31'),
    ];
    const r = evaluarLote(lote, { fechaReferencia: ref });
    expect(r.futuros.map((v) => v.id)).toEqual(['siguiente']);
    expect(r.proximosAVencer).toEqual([]);
    expect(r.vigentes.map((v) => v.id)).toEqual(['actual']);
  });

  it('un valor vigente provisional va a provisionales', () => {
    const v = { ...makeValor('p', '2026-01-01', '2026-12-31'), provisional: 'Falta publicar' };
    const r = evaluarLote([v], { fechaReferencia: ref });
    expect(r.provisionales.map((x) => x.id)).toEqual(['p']);
    expect(r.vigentes.map((x) => x.id)).toEqual(['p']);
  });

  it('tieneReemplazoVigente solo cuenta entradas del mismo concepto vigentes en la fecha', () => {
    const viejo = makeValor('viejo', '2025-01-01', '2025-12-31');
    const otro = makeValor('otro', '2026-01-01', null, 'OTRO');
    expect(tieneReemplazoVigente(viejo, [viejo, otro], ref)).toBe(false);
    const nuevo = makeValor('nuevo', '2026-01-01', '2026-12-31');
    expect(tieneReemplazoVigente(viejo, [viejo, nuevo], ref)).toBe(true);
  });
});
