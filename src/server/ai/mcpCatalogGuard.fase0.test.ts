/**
 * Fase 0 (1 de enero de 2027): get_fiscal_values no debe bloquearse por los
 * valores 2026 que ya tienen reemplazo 2027, y debe avisar los provisionales.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { validateFiscalCatalog } from './mcpCatalogGuard';
import { getFiscalValuesEnvelope } from './mcpCalculationEnvelope';

describe('guarda del catálogo y valores provisionales (Fase 0)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('el 2027-01-02 la guarda no bloquea get_fiscal_values', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-02T18:00:00Z'));
    expect(validateFiscalCatalog()).toBeNull();
  });

  it('el 2027-03-01 sí bloquea: la UMA 2026 venció y no hay UMA 2027 cargada', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-01T18:00:00Z'));
    expect(validateFiscalCatalog()?.code).toBe('CATALOG_EXPIRED');
  });

  it('get_fiscal_values avisa cada valor provisional', () => {
    const env = getFiscalValuesEnvelope({});
    expect(env.warnings.some((w) => w.startsWith('TARIFA_ISR_MENSUAL_2027 es PROVISIONAL'))).toBe(
      true
    );
    expect(env.warnings.filter((w) => w.includes('PROVISIONAL'))).toHaveLength(6);
  });
});
