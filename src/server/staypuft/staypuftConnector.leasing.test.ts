import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, { type Env } from '../../index';
import { resetStayPuftMemoryAuditForTests } from './staypuftConnector';
import {
  compararLeasingFiscal,
  PARAMETROS_FISCAL_DEFAULT,
} from '../../tools/leasing/lib/calcularLeasing';

const TEST_STAYPUFT_KEY = 'test-staypuft-ephemeral-unit-key-not-a-secret-0001';

const mockCtx: ExecutionContext = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
} as unknown as ExecutionContext;

function createMinimalEnv(withSecret = true): Env {
  return {
    ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    ARK_TOOLS_DB: undefined as unknown as D1Database,
    AI: undefined as unknown as Ai,
    ...(withSecret ? { LEDGER_STAYPUFT_API_KEY: TEST_STAYPUFT_KEY } : {}),
  } as Env;
}

async function previewLeasing(body: Record<string, unknown>) {
  const env = createMinimalEnv(true);
  const res = await worker.fetch(
    new Request('https://ledger.arksystems.site/api/internal/tools/leasing/preview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-StayPuft-Key': TEST_STAYPUFT_KEY,
      },
      body: JSON.stringify(body),
    }),
    env,
    mockCtx
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

function collectKeys(obj: unknown, acc: Set<string> = new Set()): Set<string> {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const k of Object.keys(obj as Record<string, unknown>)) {
      acc.add(k);
      collectKeys((obj as Record<string, unknown>)[k], acc);
    }
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectKeys(item, acc);
  }
  return acc;
}

describe('StayPuft connector — Leasing preview contract', () => {
  beforeEach(() => resetStayPuftMemoryAuditForTests());
  afterEach(() => resetStayPuftMemoryAuditForTests());

  it('vector fiscal válido → 200 con contado/credito/leasing/flujoAnual', async () => {
    const campos = {
      tipoActivo: 'auto_combustion',
      valorFacturaSinIva: 450000,
      plazoMeses: 36,
      rentaMensualLeasingSinIva: 13600,
    };
    const { status, body } = await previewLeasing(campos);
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    const result = body.result as Record<string, unknown>;
    expect(result).toBeDefined();
    expect(result.contado).toBeDefined();
    expect(result.credito).toBeDefined();
    expect(result.leasing).toBeDefined();
    expect(result.flujoAnual).toBeDefined();
    expect((result.flujoAnual as unknown[]).length).toBe(3);
    expect(result.topeRentaDiariaAplicable).toBe(200);
    expect(result.topeMoiAplicable).toBe(175000);
    const expected = compararLeasingFiscal({ ...PARAMETROS_FISCAL_DEFAULT, ...campos } as any);
    expect(result).toEqual(expected as any);

    const keys = collectKeys(body);
    for (const k of keys) {
      expect(k.toLowerCase()).not.toMatch(/mrr|arr|churn|ltv|clientes/);
    }
  });

  it('rechaza payload SaaS viejo con 400 (campo desconocido)', async () => {
    const { status, body } = await previewLeasing({
      clientesIniciales: 5,
      tasaChurnPorcentaje: 3,
      rentaMensual: 2500,
      plazoMeses: 12,
    });
    expect(status).toBe(400);
    expect(body.ok).toBe(false);
    expect(String(body.error)).toContain('clientesIniciales');
  });

  it('rechaza payload vacío (sin demo silencioso)', async () => {
    const { status, body } = await previewLeasing({});
    expect(status).toBe(400);
    expect(body.ok).toBe(false);
    const err = String(body.error);
    expect(err).toContain('tipoActivo');
    expect(err).toContain('valorFacturaSinIva');
    expect(err).toContain('plazoMeses');
    expect(err).toContain('rentaMensualLeasingSinIva');
  });

  it('rechaza tipoActivo inválido y opcionTerminal inválida', async () => {
    const base = {
      tipoActivo: 'auto_combustion',
      valorFacturaSinIva: 450000,
      plazoMeses: 36,
      rentaMensualLeasingSinIva: 13600,
    };
    for (const payload of [
      { ...base, tipoActivo: 'yate' },
      { ...base, opcionTerminal: 'otra' },
    ]) {
      const { status } = await previewLeasing(payload as Record<string, unknown>);
      expect(status).toBe(400);
    }
  });

  it('descriptor lista inputs = llaves de ParametrosComparativaFiscal y sample pasa validación', async () => {
    const env = createMinimalEnv(true);
    const res = await worker.fetch(
      new Request('https://ledger.arksystems.site/api/internal/tools/leasing', {
        headers: { 'X-StayPuft-Key': TEST_STAYPUFT_KEY },
      }),
      env,
      mockCtx
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      tool: { inputs: Record<string, string>; sample_preview_payload: Record<string, unknown> };
    };
    expect(data.ok).toBe(true);
    const tool = data.tool;
    expect(Object.keys(tool.inputs).sort()).toEqual(Object.keys(PARAMETROS_FISCAL_DEFAULT).sort());

    const previewRes = await worker.fetch(
      new Request('https://ledger.arksystems.site/api/internal/tools/leasing/preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-StayPuft-Key': TEST_STAYPUFT_KEY,
        },
        body: JSON.stringify(tool.sample_preview_payload),
      }),
      env,
      mockCtx
    );
    expect(previewRes.status).toBe(200);
  });
});
