import { describe, it, expect } from 'vitest';
import { CATALOGO_2026, FECHA_CORTE_CATALOGO, VALORES_POR_ID } from './catalogo';
import { evaluarVigencia } from './vigencia';
import type { ValorFiscal } from './tipos';

describe('catálogo de valores vigentes', () => {
  it('no tiene IDs duplicados', () => {
    const ids = CATALOGO_2026.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('el índice por ID cubre todo el catálogo', () => {
    expect(VALORES_POR_ID.size).toBe(CATALOGO_2026.length);
  });

  it('todos los valores tienen fuente y referencia no vacías', () => {
    for (const v of CATALOGO_2026) {
      expect(v.fuente.organismo, `organismo faltante en ${v.id}`).toBeTruthy();
      expect(v.fuente.urlDOF, `urlDOF faltante en ${v.id}`).toMatch(/^https?:\/\//);
      expect(v.fuente.referencia, `referencia legal faltante en ${v.id}`).toBeTruthy();
    }
  });

  it('todas las fechas están en formato ISO YYYY-MM-DD', () => {
    const ISO = /^\d{4}-\d{2}-\d{2}$/;
    for (const v of CATALOGO_2026) {
      expect(v.vigencia.inicio, v.id).toMatch(ISO);
      if (v.vigencia.fin) expect(v.vigencia.fin, v.id).toMatch(ISO);
    }
  });

  it('vigencia.fin nunca es anterior a vigencia.inicio', () => {
    for (const v of CATALOGO_2026) {
      if (v.vigencia.fin) {
        expect(v.vigencia.fin >= v.vigencia.inicio, `${v.id}: vigencia.fin < vigencia.inicio`).toBe(
          true
        );
      }
    }
  });

  it('valores proyectados tienen criticidad ALTA', () => {
    for (const v of CATALOGO_2026) {
      if (v.esProyeccion) {
        expect(v.criticidad === 'ALTA', `${v.id}: proyección con criticidad distinta de ALTA`).toBe(
          true
        );
      }
    }
  });

  it('todos los valores tienen verificadoPor', () => {
    for (const v of CATALOGO_2026) {
      expect(v.verificadoPor, `verificadoPor faltante en ${v.id}`).toBeTruthy();
    }
  });

  it('ningún valor crítico está vencido hoy', () => {
    const criticosVencidos = CATALOGO_2026.filter((v) => v.criticidad === 'ALTA').filter(
      (v) => evaluarVigencia(v).estado === 'vencido'
    );

    expect(
      criticosVencidos.map((v) => v.id),
      'CRÍTICO: valores fiscales vencidos sin reemplazo'
    ).toEqual([]);
  });

  it('ISN Yucatán: tasas idénticas a las migradas de estados.ts (3.0, 3.75, 3.0, 4.75)', () => {
    const obtener = (id: string): number => {
      const v = VALORES_POR_ID.get(id);
      expect(v, `falta entrada de catálogo ${id}`).toBeDefined();
      return Number(v!.valor);
    };
    expect(obtener('ISN_YUC_2025_GENERAL')).toBe(3.0);
    expect(obtener('ISN_YUC_2026_GENERAL')).toBe(3.75);
    expect(obtener('ISN_YUC_2026_MICROPEQUENA_NETA')).toBe(3.0);
    expect(obtener('ISN_YUC_2026_GOBIERNO_ESTATAL')).toBe(4.75);
  });

  it('ningún concepto tiene vigencias traslapadas en el catálogo real', () => {
    const porConcepto = new Map<string, ValorFiscal[]>();
    for (const v of CATALOGO_2026) {
      const lista = porConcepto.get(v.concepto) ?? [];
      lista.push(v);
      porConcepto.set(v.concepto, lista);
    }
    for (const lista of porConcepto.values()) {
      const ordenadas = [...lista].sort((a, b) =>
        a.vigencia.inicio.localeCompare(b.vigencia.inicio)
      );
      for (let i = 1; i < ordenadas.length; i++) {
        const previo = ordenadas[i - 1]!;
        const actual = ordenadas[i]!;
        const finPrev = previo.vigencia.fin ?? '9999-12-31';
        expect(
          actual.vigencia.inicio > finPrev,
          `traslape en concepto ${actual.concepto}: ${previo.id} y ${actual.id}`
        ).toBe(true);
      }
    }
  });
});

describe('FECHA_CORTE_CATALOGO', () => {
  it('es la verificación fechada más reciente del catálogo', () => {
    const fechas = CATALOGO_2026.flatMap((v) => v.verificadoPor.match(/\d{4}-\d{2}-\d{2}/g) ?? []);
    expect(fechas.length).toBeGreaterThan(0);
    expect(FECHA_CORTE_CATALOGO).toBe([...fechas].sort().at(-1));
    expect(FECHA_CORTE_CATALOGO).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
