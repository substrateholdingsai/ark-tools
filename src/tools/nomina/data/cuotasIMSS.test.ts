/**
 * ARK LEDGER — Test de vector dorado: cuotas IMSS patrón 2026 (TODAS las ramas).
 *
 * Vector dorado: SBC diario $1,165.90, 30 días, base $34,977.
 * Fuente de tasas: @/data/valores-vigentes/catalogo (todas en verificación DOF — Pavel).
 *
 * Ramas esperadas (tolerancia $0.01):
 *  - Enfermedades Cuota Fija (Art. 106 I): 20.40% × UMA $117.31 × 30 = $717.94
 *  - Enfermedades Cuota Adicional (Art. 106 II): 1.10% × (SBC − 3 UMA) × 30 = $268.61
 *  - Enfermedades Prestaciones en Dinero (Art. 107 I): 0.70% × $34,977 = $244.84
 *  - Gastos Médicos Pensionados (Art. 25): 1.05% × $34,977 = $367.26
 *  - Invalidez y Vida (Art. 147): 1.75% × $34,977 = $612.10
 *  - Guarderías (Art. 211): 1.00% × $34,977 = $349.77
 *  - Retiro (Art. 168): 2.00% × $34,977 = $699.54
 *  - Cesantía y Vejez (Art. 168, reforma 2020): tasa tabla progresiva 2026 (catálogo)
 * Total patronal SIN INFONAVIT (con Riesgos de Trabajo 0.5%) = $6,062.77
 * (antes de v109, sin prestaciones en dinero: $5,817.93).
 * Total patronal SIN INFONAVIT debe ser > $2,000.
 * INFONAVIT 5% es línea separada, NO incluida en totalIMSSPatronal.
 */

import { describe, it, expect } from 'vitest';
import {
  calcularIMSSPatronal,
  calcularInfONAVITPatronal,
  CUOTAS_PATRONAL,
  cuotasPatronalesVigentes,
  TABLA_CEAV_PATRONAL,
  tasaCesantiaVejezPatronal,
} from './cuotasIMSS';
import type { Periodo } from '../types';
import { CATALOGO_2026 } from '@/data/valores-vigentes/catalogo';
import { valorVigenteEn } from '@/data/valores-vigentes/porFecha';

describe('cuotas IMSS patrón 2026 — vector dorado (todas las ramas)', () => {
  const sbcDiario = 1165.9;
  const dias = 30;
  const sbcTotal = sbcDiario * dias; // 34,977
  const umaDiaria = 117.31;
  const tresUmas = umaDiaria * 3; // 351.93

  it('calcula cada rama con tolerancia $0.01 y total patronal > $2,000 (sin INFONAVIT)', () => {
    const res = calcularIMSSPatronal(sbcDiario, 'mensual' as Periodo, undefined, '2026-10-31');

    // Índice por ramo para aserciones claras
    const porRamo = new Map(res.cuotas.map((c) => [c.ramo, c]));

    // 1. Enfermedades y Maternidad — Cuota Fija (uma): 20.40% × 117.31 × 30
    const fija = porRamo.get('Enfermedades y Maternidad — Cuota Fija')!;
    expect(fija.base).toBe('uma');
    expect(fija.monto).toBeCloseTo(0.204 * umaDiaria * dias, 2); // 717.94

    // 2. Enfermedades y Maternidad — Cuota Adicional (sbc_excedente): 1.10% × (SBC − 3 UMA) × 30
    const adicional = porRamo.get('Enfermedades y Maternidad — Cuota Adicional')!;
    expect(adicional.base).toBe('sbc_excedente');
    expect(adicional.monto).toBeCloseTo(0.011 * Math.max(0, sbcDiario - tresUmas) * dias, 2); // 268.61

    // 2b. Enfermedades y Maternidad — Prestaciones en Dinero (sbc): 0.70% × 34,977 (LSS Art. 107 I)
    const prestacionesDinero = porRamo.get('Enfermedades y Maternidad — Prestaciones en Dinero')!;
    expect(prestacionesDinero.base).toBe('sbc');
    expect(prestacionesDinero.fundamento).toBe('LSS Art. 107 Fracc. I');
    expect(prestacionesDinero.monto).toBe(244.84);

    // 3. Gastos Médicos para Pensionados (sbc): 1.05% × 34,977
    const gastosMedicos = porRamo.get('Gastos Médicos para Pensionados')!;
    expect(gastosMedicos.monto).toBeCloseTo(0.0105 * sbcTotal, 2); // 367.26

    // 4. Invalidez y Vida (sbc): 1.75% × 34,977
    const invalidez = porRamo.get('Invalidez y Vida')!;
    expect(invalidez.monto).toBeCloseTo(0.0175 * sbcTotal, 2); // 612.10

    // 5. Guarderías (sbc): 1.00% × 34,977
    const guarderias = porRamo.get('Guarderías y Prestaciones Sociales')!;
    expect(guarderias.monto).toBeCloseTo(0.01 * sbcTotal, 2); // 349.77

    // 6. Retiro (sbc): 2.00% × 34,977
    const retiro = porRamo.get('Retiro')!;
    expect(retiro.monto).toBeCloseTo(0.02 * sbcTotal, 2); // 699.54

    // 7. Cesantía y Vejez (sbc): tasa progresiva 2026 (7.513% para 9.94 UMA)
    const cesantia = porRamo.get('Cesantía y Vejez (reforma 2020)')!;
    expect(cesantia.monto).toBeCloseTo(0.07513 * sbcTotal, 2); // 2,627.67

    // 8. Riesgos de Trabajo (prima mínima 0.5%): línea aparte incluida en el total
    const riesgos = res.cuotas.find((c) => c.ramo.toLowerCase().includes('riesgos'))!;
    expect(riesgos).toBeDefined();
    expect(riesgos.monto).toBeCloseTo(0.005 * sbcTotal, 2); // 174.89

    // Total patronal SIN INFONAVIT debe superar $2,000
    const totalSinInfONAVIT = res.total;
    expect(totalSinInfONAVIT).toBeGreaterThan(2000);
    // 8 ramas + Riesgos de Trabajo (v109: antes 5,817.93 sin prestaciones en dinero)
    expect(res.cuotas).toHaveLength(9);
    expect(totalSinInfONAVIT).toBe(6062.77);

    // Todas las cuotas tienen monto >= 0
    for (const c of res.cuotas) {
      expect(c.monto).toBeGreaterThanOrEqual(0);
    }
  });

  it('INFONAVIT 5% es línea separada y NO incluida en totalIMSSPatronal', () => {
    const resPatronal = calcularIMSSPatronal(
      sbcDiario,
      'mensual' as Periodo,
      undefined,
      '2026-10-31'
    );
    const infONAVIT = calcularInfONAVITPatronal(sbcDiario, dias, '2026-10-31');

    expect(infONAVIT.porcentaje).toBe(5);
    expect(infONAVIT.monto).toBeCloseTo(0.05 * sbcTotal, 2); // 1,748.85

    // INFONAVIT no está dentro de las cuotas patronales del total
    const infONAVITEnCuotas = resPatronal.cuotas.some((c) =>
      c.ramo.toLowerCase().includes('infonavit')
    );
    expect(infONAVITEnCuotas).toBe(false);

    // totalIMSSPatronal (sin INFONAVIT) + INFONAVIT > total solo patronal
    expect(resPatronal.total + infONAVIT.monto).toBeGreaterThan(resPatronal.total);
  });

  it('CUOTAS_PATRONAL exporta exactamente las 8 ramas incluidas en el total', () => {
    expect(CUOTAS_PATRONAL).toHaveLength(8);
    const ramos = CUOTAS_PATRONAL.map((c) => c.ramo);
    expect(ramos).toContain('Enfermedades y Maternidad — Cuota Fija');
    expect(ramos).toContain('Enfermedades y Maternidad — Cuota Adicional');
    expect(ramos).toContain('Enfermedades y Maternidad — Prestaciones en Dinero');
    expect(ramos).toContain('Gastos Médicos para Pensionados');
    expect(ramos).toContain('Invalidez y Vida');
    expect(ramos).toContain('Guarderías y Prestaciones Sociales');
    expect(ramos).toContain('Retiro');
    expect(ramos).toContain('Cesantía y Vejez (reforma 2020)');
    // INFONAVIT NO está en CUOTAS_PATRONAL (es aparte)
    expect(ramos.some((r) => r.toLowerCase().includes('infonavit'))).toBe(false);
    // Riesgos NO está en CUOTAS_PATRONAL (prima variable, aparte)
    expect(ramos.some((r) => r.toLowerCase().includes('riesgos'))).toBe(false);
  });
});

describe('Cesantía y Vejez patrón por fecha (Transitorio Segundo, DOF 16-dic-2020)', () => {
  const uma = 117.31;
  // Un SBC por columna: 1 SM, 1.01 SM a 1.50 UMA no aplica con SM > 1.5 UMA, y luego por UMA.
  const casos: Array<[number, number, number]> = [
    // [sbcDiario, tasa 2026, tasa 2027]
    [315.04, 3.15, 3.15],
    [uma * 2.9, 6.026, 6.745],
    [uma * 3.2, 6.361, 7.164],
    [uma * 3.8, 6.613, 7.479],
    [1165.9, 7.513, 8.603],
  ];

  it.each(casos)('SBC %d: 2026 = %d%%, 2027 = %d%%', (sbc, t2026, t2027) => {
    expect(tasaCesantiaVejezPatronal(sbc, uma, '2026-12-31')).toBe(t2026);
    expect(tasaCesantiaVejezPatronal(sbc, uma, '2027-01-01')).toBe(t2027);
  });

  it('columnas de UMA por debajo del salario mínimo usan la tabla del año', () => {
    // Con UMA de prueba alta, el ratio cae en 1.51 a 2.00 y 2.01 a 2.50.
    expect(tasaCesantiaVejezPatronal(400, 250, '2027-03-01')).toBe(5.276);
    expect(tasaCesantiaVejezPatronal(400, 180, '2027-03-01')).toBe(6.157);
    expect(tasaCesantiaVejezPatronal(400, 300, '2027-03-01')).toBe(3.807);
  });

  it('la tabla 2027 es la de 2026 más 1/4 de la distancia a la tasa final de 2030 (Art. 168)', () => {
    const final2030 = [3.15, 4.202, 6.552, 7.962, 8.902, 9.573, 10.077, 11.875];
    TABLA_CEAV_PATRONAL[2026]!.forEach((t2026, i) => {
      const esperado = Math.trunc((t2026 + (final2030[i]! - t2026) / 4) * 1000 + 1e-6) / 1000;
      expect(TABLA_CEAV_PATRONAL[2027]![i]).toBe(esperado);
    });
  });

  it('un año sin tabla cargada lanza error en lugar de usar una tasa vencida', () => {
    expect(() => tasaCesantiaVejezPatronal(1165.9, uma, '2028-01-01')).toThrow(RangeError);
  });

  it('el total patronal 2027 sube solo por Cesantía y Vejez', () => {
    const r2026 = calcularIMSSPatronal(1165.9, 'mensual' as Periodo, undefined, '2026-12-31');
    const r2027 = calcularIMSSPatronal(1165.9, 'mensual' as Periodo, undefined, '2027-01-31');
    const diferencia = Math.round((r2027.total - r2026.total) * 100) / 100;
    expect(diferencia).toBeCloseTo(((8.603 - 7.513) / 100) * 1165.9 * 30, 1);
    const ceav = r2027.cuotas.find((c) => c.ramo === 'Cesantía y Vejez (reforma 2020)')!;
    expect(ceav.porcentaje).toBe(8.603);
    expect(ceav.fundamento).toBe('LSS Art. 168 — tabla progresiva 2027');
  });
});

describe('cuotas fijas patronales por fecha (v109 punto 1)', () => {
  const valorDe = (id: string) => CATALOGO_2026.find((v) => v.id === id)!.valor as number;
  const conceptos = [
    'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA',
    'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL',
    // Cuota fija de ley (LSS 107), vigencia abierta: una sola entrada para 2026 y 2027.
    'CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO',
    'CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS',
    'CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA',
    'CUOTA_IMSS_PATRONAL_GUARDERIAS',
    'CUOTA_IMSS_PATRONAL_RETIRO',
    'CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ',
  ];

  it.each([
    ['2026-12-31', '2026'],
    ['2027-01-01', '2027'],
  ])('%s usa las tasas %s del catálogo', (fecha, anio) => {
    const tasas = cuotasPatronalesVigentes(fecha).map((c) => c.porcentaje);
    expect(tasas).toEqual(conceptos.map((c) => valorVigenteEn(c, fecha)));
    expect(tasas).toEqual(
      conceptos.map((c) =>
        c === 'CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO' ? 0.7 : valorDe(`${c}_${anio}`)
      )
    );
    expect(calcularInfONAVITPatronal(1000, 30, fecha).porcentaje).toBe(
      valorDe(`CUOTA_IMSS_PATRONAL_INFONAVIT_${anio}`)
    );
  });

  it('sin cambio de cifras en 2026: las tasas por fecha son las de CUOTAS_PATRONAL', () => {
    expect(cuotasPatronalesVigentes('2026-10-31')).toEqual(CUOTAS_PATRONAL);
  });
});
