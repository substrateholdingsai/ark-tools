import { describe, it, expect } from 'vitest';
import { calcularResicoPF } from './calcularResicoPF';
import { calcularResicoPM } from './calcularResicoPM';

/**
 * v109 punto 3 — Actos exentos e IVA acreditable.
 * LIVA Art. 5 Fr. I: solo es acreditable el IVA de erogaciones para actividades
 * por las que se deba pagar el impuesto. Quien solo realiza actos exentos no
 * acredita IVA: no hay saldo a favor ni se resta el IVA pagado.
 */
describe('RESICO con tasaIVA exento: sin IVA acreditable (LIVA Art. 5 Fr. I)', () => {
  it('PF exento con IVA pagado no da saldo a favor ni resta acreditable', () => {
    const res = calcularResicoPF({
      ingresosCobradosMes: 20000,
      ingresosAcumuladosPrevios: 0,
      retencionISREfectuadaPM: 0,
      ivaCobrado: 0,
      ivaAcreditablePagado: 1600,
      retencionIVAEfectuadaPM: 0,
      tasaIVA: 'exento',
      mes: 1,
      ejercicio: 2026,
    });

    expect(res.ivaAcreditable).toBe(0);
    expect(res.ivaNetoPagar).toBe(0);
    expect(res.totalImpuestosPagar).toBe(200);
    expect(res.advertencias.some((a) => a.includes('SALDO A FAVOR DE IVA'))).toBe(false);
    expect(res.advertencias.some((a) => a.includes('Art. 5') && a.includes('LIVA'))).toBe(true);
  });

  it('PM exento con IVA pagado no da saldo a favor ni resta acreditable', () => {
    const res = calcularResicoPM({
      ingresosCobradosAcumulados: 1200000,
      deduccionesAutorizadasAcumuladas: 700000,
      ptuPagada: 0,
      perdidasFiscalesPendientes: 0,
      pagosProvisionalesPrevios: 0,
      retencionesISRAcumuladas: 0,
      ivaCobrado: 0,
      ivaAcreditablePagado: 15000,
      retencionIVAMes: 0,
      tasaIVA: 'exento',
      mes: 6,
      ejercicio: 2026,
    });

    expect(res.ivaAcreditable).toBe(0);
    expect(res.ivaNetoPagar).toBe(0);
    expect(res.advertencias.some((a) => a.includes('SALDO A FAVOR DE IVA'))).toBe(false);
    expect(res.advertencias.some((a) => a.includes('Art. 5') && a.includes('LIVA'))).toBe(true);
  });

  it('PF gravado al 16% sigue acreditando el IVA pagado (sin cambio)', () => {
    const res = calcularResicoPF({
      ingresosCobradosMes: 20000,
      ingresosAcumuladosPrevios: 0,
      retencionISREfectuadaPM: 0,
      ivaCobrado: 3200,
      ivaAcreditablePagado: 1000,
      retencionIVAEfectuadaPM: 0,
      mes: 1,
      ejercicio: 2026,
    });
    expect(res.ivaAcreditable).toBe(1000);
    expect(res.ivaNetoPagar).toBe(2200);
  });
});
