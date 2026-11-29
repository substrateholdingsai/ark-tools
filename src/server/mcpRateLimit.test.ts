import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkRateLimit, logRateLimitedEvent } from './mcpRateLimit';
import { verifyApiKey } from './mcpKeyAuth';
import type { Env } from '../index';

// ---------------------------------------------------------------------------
// Helpers de mock
// ---------------------------------------------------------------------------

function makeEnv(overrides: Record<string, unknown> = {}): Env {
  return {
    ENVIRONMENT: 'local',
    MCP_PER_MINUTE_LIMIT: '3',
    MCP_DAILY_LIMIT: '5',
    ...overrides,
  } as unknown as Env;
}

function mockDbWithCount(count: number) {
  const first = vi.fn().mockResolvedValue({ cnt: count } as any);
  const bind = vi.fn().mockReturnValue({ first });
  const prepare = vi.fn().mockReturnValue({ bind });
  const db = { prepare };
  return { db, prepare, bind, first };
}

function mockDbError() {
  const first = vi.fn().mockRejectedValue(new Error('D1 error'));
  const bind = vi.fn().mockReturnValue({ first });
  const prepare = vi.fn().mockReturnValue({ bind });
  const db = { prepare };
  return { db, prepare, bind, first };
}

// ---------------------------------------------------------------------------
// Limpieza de stores en memoria entre tests
// ---------------------------------------------------------------------------

beforeEach(() => {
  // Reset del módulo: los stores son a nivel de módulo, así que los vaciamos
  // accediendo a través de llamadas controladas. No hay export directo,
  // pero cada test usa límites distintos o MCP_PER_MINUTE_LIMIT alto.
  vi.restoreAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------
// TAREA: límite por minuto (429)
// ---------------------------------------------------------------------------

describe('checkRateLimit — límite por minuto', () => {
  it('retorna 429 (allowed=false) al exceder MCP_PER_MINUTE_LIMIT', async () => {
    const env = makeEnv({ MCP_PER_MINUTE_LIMIT: '2' } as any);
    // Sin RATE_LIMITER → usa memoria.

    const r1 = await checkRateLimit(env, 'key_1', 'tenant_1', 'agent_1');
    const r2 = await checkRateLimit(env, 'key_1', 'tenant_1', 'agent_1');
    const r3 = await checkRateLimit(env, 'key_1', 'tenant_1', 'agent_1'); // 3er call → excede límite de 2

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(typeof r3.retryAfterSeconds).toBe('number');
    expect(r3.retryAfterSeconds!).toBeGreaterThan(0);
  });

  it('diferentes keyId tienen contadores independientes', async () => {
    const env = makeEnv({ MCP_PER_MINUTE_LIMIT: '1' } as any);

    const rA = await checkRateLimit(env, 'key_a', 'tenant_1', 'agent_1');
    const rB = await checkRateLimit(env, 'key_b', 'tenant_1', 'agent_1');

    expect(rA.allowed).toBe(true);
    expect(rB.allowed).toBe(true); // key distinto, límite independiente
  });

  it('usa binding RATE_LIMITER de Cloudflare cuando está disponible', async () => {
    const limit = vi.fn().mockResolvedValue({ success: false, resetAfter: 45 });
    const env = makeEnv({
      RATE_LIMITER: { limit },
      MCP_PER_MINUTE_LIMIT: '60',
    } as any);

    const result = await checkRateLimit(env, 'key_x', 'tenant_1', 'agent_1');

    expect(limit).toHaveBeenCalledWith({ key: 'mcp:key_x' });
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(45);
  });

  it('sin binding RATE_LIMITER usa fallback en memoria y registra log estructurado', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const env = makeEnv({ MCP_PER_MINUTE_LIMIT: '1' } as any); // sin RATE_LIMITER

    const r1 = await checkRateLimit(env, 'key_nobind', 'tenant_1', 'agent_1');
    const r2 = await checkRateLimit(env, 'key_nobind', 'tenant_1', 'agent_1'); // excede límite de 1

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(false);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('binding RATE_LIMITER no configurado')
    );
    warnSpy.mockRestore();
  });

  it('fallback a memoria si RATE_LIMITER lanza', async () => {
    const limit = vi.fn().mockImplementation(() => {
      throw new Error('binding error');
    });
    const env = makeEnv({
      RATE_LIMITER: { limit },
      MCP_PER_MINUTE_LIMIT: '1',
    } as any);

    const r1 = await checkRateLimit(env, 'key_y', 'tenant_1', 'agent_1');
    const r2 = await checkRateLimit(env, 'key_y', 'tenant_1', 'agent_1');

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(false); // fallback a memoria, límite de 1
  });
});

// ---------------------------------------------------------------------------
// TAREA: límite por día (429)
// ---------------------------------------------------------------------------

describe('checkRateLimit — límite por día', () => {
  it('retorna 429 cuando el conteo diario supera MCP_DAILY_LIMIT', async () => {
    const { db } = mockDbWithCount(5); // == límite diario de 5
    const envHigh = makeEnv({
      MCP_PER_MINUTE_LIMIT: '1000',
      MCP_DAILY_LIMIT: '5',
      DB: db as unknown as D1Database,
    } as any);

    const result = await checkRateLimit(envHigh, 'key_z', 'tenant_1', 'agent_1');

    expect(result.allowed).toBe(false);
    expect(typeof result.retryAfterSeconds).toBe('number');
    expect(db.prepare).toHaveBeenCalledWith(expect.stringContaining('COUNT(*)'));
  });

  it('permite cuando el conteo diario está por debajo del límite', async () => {
    const { db } = mockDbWithCount(3); // < límite diario de 5
    const env = makeEnv({
      MCP_PER_MINUTE_LIMIT: '1000',
      MCP_DAILY_LIMIT: '5',
      DB: db as unknown as D1Database,
    } as any);

    const result = await checkRateLimit(env, 'key_z', 'tenant_1', 'agent_1');

    expect(result.allowed).toBe(true);
  });

  it('no rompe si la consulta de conteo falla (fail-open para día)', async () => {
    const { db } = mockDbError();
    const env = makeEnv({
      MCP_PER_MINUTE_LIMIT: '1000',
      MCP_DAILY_LIMIT: '5',
      DB: db as unknown as D1Database,
    } as any);

    const result = await checkRateLimit(env, 'key_z', 'tenant_1', 'agent_1');

    expect(result.allowed).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// TAREA: actualización de last_used_at (10 min de throttle)
// ---------------------------------------------------------------------------

describe('verifyApiKey — throttle de last_used_at (10 min)', () => {
  const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

  function makeDbRow(lastUsedAt: string | null, overrides: Record<string, unknown> = {}) {
    return {
      key_id: 'key_1',
      tenant_id: 'tenant_1',
      agent_id: 'agent_1',
      secret_hash: 'placeholder_hash',
      scopes: JSON.stringify(['calc_isn']),
      status: 'active',
      last_used_at: lastUsedAt,
      ...overrides,
    };
  }

  it('actualiza last_used_at cuando no hay previo (null)', async () => {
    let updatedWith: string | null = null;

    // Hash del secreto "testsecret123"
    const hashBuffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode('testsecret123')
    );
    const secretHashHex = Array.from(new Uint8Array(hashBuffer), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');

    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(null, { secret_hash: secretHashHex })),
            }),
          };
        }
        if (sql.includes('UPDATE mcp_keys SET last_used_at')) {
          return {
            bind: vi.fn().mockImplementation((ts: string) => {
              updatedWith = ts;
              return { run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }) };
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue({ status: 'active' }),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown as any;

    const env = {
      ARK_TOOLS_DB: db,
      ENVIRONMENT: 'local',
    } as unknown as Env;

    const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

    const result = await verifyApiKey(
      env,
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).not.toBeInstanceOf(Response);
    if (!(result instanceof Response)) {
      expect(updatedWith).toBeTruthy();
    }
  });

  it('NO actualiza last_used_at si pasaron menos de 10 minutos', async () => {
    const now = new Date().toISOString();
    let updateCalled = false;

    // Hash del secreto "testsecret123"
    const hashBuffer = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode('testsecret123')
    );
    const secretHashHex = Array.from(new Uint8Array(hashBuffer), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');

    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('UPDATE mcp_keys SET last_used_at')) {
          updateCalled = true;
          return { bind: vi.fn().mockReturnValue({ run: vi.fn().mockResolvedValue({}) }) };
        }
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(now, { secret_hash: secretHashHex })),
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue({ status: 'active' }),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown as any;

    const env = { ARK_TOOLS_DB: db, ENVIRONMENT: 'local' } as unknown as Env;

    await verifyApiKey(env, 'Bearer ark_live_key1_testsecret123', 'calc_isn', corsHeaders);

    expect(updateCalled).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// logRateLimitedEvent — tope de 1 por minuto por key
// ---------------------------------------------------------------------------

describe('logRateLimitedEvent — tope de escritura', () => {
  it('no escribe dos veces en el mismo minuto para la misma key', async () => {
    let insertCalls = 0;
    const db = {
      prepare: vi.fn().mockImplementation(() => ({
        bind: vi.fn().mockReturnValue({
          run: vi.fn().mockImplementation(() => {
            insertCalls++;
            return { meta: { changes: 1 } };
          }),
        }),
      })),
    } as unknown as any;

    const env = { DB: db, ENVIRONMENT: 'local' } as unknown as Env;

    await logRateLimitedEvent(env, 'key_1', 'tenant_1', 'agent_1', 'calc_isn');
    await logRateLimitedEvent(env, 'key_1', 'tenant_1', 'agent_1', 'calc_isn'); // mismo minuto → tope
    await logRateLimitedEvent(env, 'key_2', 'tenant_1', 'agent_1', 'calc_isn'); // key distinta → sí escribe

    expect(insertCalls).toBe(2); // key_1 una vez, key_2 una vez
  });
});
