import { describe, it, expect, vi } from 'vitest';
import { parseApiKey, verifyApiKey, type ApiKeyError } from './mcpKeyAuth';
import type { Env } from '../index';

function hashOf(secret: string): Promise<string> {
  return crypto.subtle
    .digest('SHA-256', new TextEncoder().encode(secret))
    .then((buffer) =>
      Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')
    );
}

function makeDbRow(secretHash: string, overrides: Record<string, unknown> = {}) {
  return {
    key_id: 'key1',
    tenant_id: 'tenant_1',
    agent_id: 'agent_1',
    secret_hash: secretHash,
    scopes: JSON.stringify(['calc_isn']),
    status: 'active',
    last_used_at: null,
    ...overrides,
  };
}

function makeEnv(db: unknown, env: string = 'local'): Env {
  return { ARK_TOOLS_DB: db, ENVIRONMENT: env } as unknown as Env;
}

const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

describe('parseApiKey', () => {
  it('parsea un token válido con secreto sin guiones bajos', () => {
    const result = parseApiKey('Bearer ark_live_key123_misecreto');
    expect('status' in result).toBe(false);
    if ('status' in result) throw new Error('esperaba éxito');
    expect(result.keyId).toBe('key123');
    expect(result.secreto).toBe('misecreto');
  });

  it('parsea un token válido cuyo secreto contiene _ y - (base64url)', () => {
    const result = parseApiKey('Bearer ark_live_abc_def-ghi_jkl');
    expect('status' in result).toBe(false);
    if ('status' in result) throw new Error('esperaba éxito');
    expect(result.keyId).toBe('abc');
    expect(result.secreto).toBe('def-ghi_jkl');
  });

  it('rechaza token sin prefijo ark_live_', () => {
    const result = parseApiKey('Bearer ark_local_key123_secret');
    expect('status' in result).toBe(true);
    if ('status' in result) expect(result.status).toBe(401);
  });

  it('rechaza token sin secreto (no hay _ después del keyId)', () => {
    const result = parseApiKey('Bearer ark_live_key123');
    expect('status' in result).toBe(true);
    if ('status' in result) {
      expect((result as ApiKeyError).status).toBe(401);
    } else {
      throw new Error('esperaba ApiKeyError');
    }
  });

  it('rechaza header nulo y formato no Bearer', () => {
    const r1 = parseApiKey(null);
    if ('status' in r1) expect((r1 as ApiKeyError).status).toBe(401);
    else throw new Error('esperaba error');
    const r2 = parseApiKey('Token ark_live_key123_secret');
    if ('status' in r2) expect((r2 as ApiKeyError).status).toBe(401);
    else throw new Error('esperaba error');
    const r3 = parseApiKey('Bearer ');
    if ('status' in r3) expect((r3 as ApiKeyError).status).toBe(401);
    else throw new Error('esperaba error');
  });
});

describe('verifyApiKey', () => {
  it('autentica una llave activa con hash correcto y scope válido', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash)),
            }),
          };
        }
        if (sql.includes('UPDATE mcp_keys SET last_used_at')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }) }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'active' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).not.toBeInstanceOf(Response);
    if (!(result instanceof Response)) {
      expect(result.keyId).toBe('key1');
      expect(result.tenantId).toBe('tenant_1');
      expect(result.agentId).toBe('agent_1');
    }
  });

  it('rechaza entorno incorrecto', async () => {
    const db = {
      prepare: vi.fn().mockReturnValue({
        bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null) }),
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'production'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });

  it('rechaza llave revocada', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash, { status: 'revoked' })),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });

  it('rechaza scope mismatch (403)', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash)),
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'active' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_nomina',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(403);
  });

  it('rechaza hash incorrecto', async () => {
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow('hash_incorrecto')),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });

  it('rechaza tenant inexistente (403)', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash)),
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return { bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null) }) };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(403);
  });

  it('ENVIRONMENT=test rechaza llave con environment=production', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockImplementation((_keyId: string, dbEnvironment: string) => {
              const row = makeDbRow(secretHash, { environment: 'production' });
              // Simula SQL WHERE environment = ?: coincide solo si el entorno vinculado es 'production'.
              return {
                first: vi.fn().mockResolvedValue(dbEnvironment === 'production' ? row : null),
              };
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'active' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'test'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });
});

describe('verifyApiKey — throttle de last_used_at (10 min)', () => {
  const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

  function hashOf(secret: string): Promise<string> {
    return crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(secret))
      .then((buffer) =>
        Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')
      );
  }

  function makeDbRow(secretHash: string, lastUsedAt: string | null) {
    return {
      key_id: 'key1',
      tenant_id: 'tenant_1',
      agent_id: 'agent_1',
      secret_hash: secretHash,
      scopes: JSON.stringify(['calc_isn']),
      status: 'active',
      last_used_at: lastUsedAt,
    };
  }

  function makeDb(secretHash: string, lastUsedAt: string | null, updatedWith: string[]) {
    return {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash, lastUsedAt)),
            }),
          };
        }
        if (sql.includes('UPDATE mcp_keys SET last_used_at')) {
          return {
            bind: vi.fn().mockImplementation((ts: string) => {
              updatedWith.push(ts);
              return { run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }) };
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'active' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;
  }

  it('actualiza last_used_at cuando es null', async () => {
    const secretHash = await hashOf('testsecret123');
    const updatedWith: string[] = [];
    const db = makeDb(secretHash, null, updatedWith);

    await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(updatedWith.length).toBe(1);
    expect(updatedWith[0]).toBeTruthy();
  });

  it('NO actualiza last_used_at si pasaron menos de 10 minutos', async () => {
    const secretHash = await hashOf('testsecret123');
    const updatedWith: string[] = [];
    const now = new Date().toISOString();
    const db = makeDb(secretHash, now, updatedWith);

    await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(updatedWith.length).toBe(0);
  });

  it('actualiza last_used_at si pasaron más de 10 minutos', async () => {
    const secretHash = await hashOf('testsecret123');
    const updatedWith: string[] = [];
    const old = new Date(Date.now() - 11 * 60 * 1000).toISOString();
    const db = makeDb(secretHash, old, updatedWith);

    await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(updatedWith.length).toBe(1);
  });
});

describe('verifyApiKey — C3: expiración, tenant inactivo, fallo de D1 y revocación', () => {
  const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

  it('llave expirada → 401', async () => {
    const secretHash = await hashOf('testsecret123');
    const pasado = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash, { expires_at: pasado })),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });

  it('expires_at no parseable → 401 (fail-closed)', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash, { expires_at: 'invalid' })),
            }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(401);
  });

  it('tenant inactivo → 403', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash)),
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'inactive' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(403);
  });

  it('error de D1 al verificar el tenant → 403 (fail-closed)', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockReturnValue({
              first: vi.fn().mockResolvedValue(makeDbRow(secretHash)),
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          throw new Error('D1 connection lost');
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const result = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key1_testsecret123',
      'calc_isn',
      corsHeaders
    );

    expect(result).toBeInstanceOf(Response);
    if (result instanceof Response) expect(result.status).toBe(403);
  });

  it('revocar una llave no afecta a otra del mismo tenant', async () => {
    const secretHash = await hashOf('testsecret123');
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('FROM mcp_keys')) {
          return {
            bind: vi.fn().mockImplementation((keyId: string) => {
              const row =
                keyId === 'key-revoked'
                  ? makeDbRow(secretHash, { key_id: 'key-revoked', status: 'revoked' })
                  : makeDbRow(secretHash, { key_id: 'key-other' });
              return { first: vi.fn().mockResolvedValue(row) };
            }),
          };
        }
        if (sql.includes('FROM tenants')) {
          return {
            bind: vi
              .fn()
              .mockReturnValue({ first: vi.fn().mockResolvedValue({ status: 'active' }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;

    const revoked = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key-revoked_testsecret123',
      'calc_isn',
      corsHeaders
    );
    expect(revoked).toBeInstanceOf(Response);
    if (revoked instanceof Response) expect(revoked.status).toBe(401);

    const activa = await verifyApiKey(
      makeEnv(db, 'local'),
      'Bearer ark_live_key-other_testsecret123',
      'calc_isn',
      corsHeaders
    );
    expect(activa).not.toBeInstanceOf(Response);
    if (!(activa instanceof Response)) {
      expect(activa.keyId).toBe('key-other');
      expect(activa.tenantId).toBe('tenant_1');
    }
  });
});
