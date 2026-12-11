/**
 * Cuotas IMSS OBRERAS contra la LSS (prueba del conector MCP, 2026-12-11).
 *
 * Cuota del trabajador por ramo:
 *  - E y M, cuota adicional sobre el excedente de 3 UMA: 0.40% (Art. 106 fracc. II;
 *    distribución patrón 1.10% / trabajador 0.40%).
 *  - E y M, prestaciones en dinero: 0.25% (Art. 107 fracc. II: 25% de la cuota del 1%).
 *  - E y M, gastos médicos de pensionados: 0.375% (Art. 25, cuota 1.5%: patrón 1.05%,
 *    trabajador 0.375%, Estado 0.075%).
 *  - Invalidez y Vida: 0.625% (Art. 147).
 *  - Cesantía en Edad Avanzada y Vejez: 1.125% (Art. 168 fracc. II).
 */
import { describe, expect, it } from 'vitest';
import { CUOTAS_OBRERO } from '../data/cuotasIMSS';
import { calcularIMSS } from './calcularIMSS';

const porRamo = (texto: string) =>
  CUOTAS_OBRERO.filter((c) => c.ramo.toLowerCase().includes(texto.toLowerCase()));

describe('cuotas IMSS obreras conforme a la LSS', () => {
  it('excedente de 3 UMA: 0.40% del trabajador (Art. 106 II)', () => {
    const [c] = CUOTAS_OBRERO.filter((x) => x.base === 'sbc_excedente');
    expect(c?.porcentaje).toBe(0.4);
    expect(c?.fundamento).toContain('106');
  });

  it('prestaciones en dinero: 0.25% con fundamento Art. 107', () => {
    const [c] = porRamo('prestaciones en dinero');
    expect(c).toBeDefined();
    expect(c?.porcentaje).toBe(0.25);
    expect(c?.fundamento).toContain('107');
  });

  it('gastos médicos de pensionados: 0.375% (Art. 25)', () => {
    const [c] = porRamo('pensionados');
    expect(c).toBeDefined();
    expect(c?.porcentaje).toBe(0.375);
    expect(c?.base).toBe('sbc');
    expect(c?.fundamento).toContain('25');
  });

  it('suma de tasas sobre SBC = 2.375% (0.25 + 0.375 + 0.625 + 1.125)', () => {
    const suma = CUOTAS_OBRERO.filter((c) => c.base === 'sbc').reduce(
      (s, c) => s + c.porcentaje,
      0
    );
    expect(suma).toBeCloseTo(2.375, 10);
  });

  it('SBC 500 mensual (30 días): total obrero 374.02', () => {
    // 2.375% × 500 × 30 = 356.25 ; 0.40% × (500 − 351.93) × 30 = 17.77
    // Por cuota redondeada: 37.50 + 17.77 + 56.25 + 93.75 + 168.75 = 374.02
    const r = calcularIMSS(500, 'mensual');
    expect(r.total).toBeCloseTo(374.02, 2);
  });
});
