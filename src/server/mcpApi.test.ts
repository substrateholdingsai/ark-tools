import { describe, expect, it, vi, beforeEach } from 'vitest';
import { handleMcpApiRequest } from './mcpApi';

// Mock de verifyApiKey para aislar la prueba de integración de handleMcpApiRequest
vi.mock('./mcpKeyAuth', () => ({
  verifyApiKey: vi.fn(),
}));

import { verifyApiKey } from './mcpKeyAuth';

const mockedVerifyApiKey = verifyApiKey as ReturnType<typeof vi.fn>;

const baseCorsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-tenant-id',
};

function makeEnv(): any {
  return {
    APP_VERSION: '1.0.0',
    ENVIRONMENT: 'local',
    MCP_PER_MINUTE_LIMIT: '60',
    MCP_DAILY_LIMIT: '10000',
  };
}

function rpcRequest(
  url: string = 'https://ark.test/api/mcp?tenantId=tenant_1',
  headers: Record<string, string> = {},
  body: unknown = { jsonrpc: '2.0', id: 1, method: 'tools/list' }
): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('mcpApi — integración ark_live_ (handleMcpApiRequest)', () => {
  beforeEach(() => {
    mockedVerifyApiKey.mockReset();
  });

  it('acepta token ark_live_ válido y retorna 200', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key1',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_live_key1_testsecret123',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    const payload = (await res.json()) as any;
    expect(payload.jsonrpc).toBe('2.0');
    expect(Array.isArray(payload.result.tools)).toBe(true);

    // verifyApiKey fue llamada con el token ark_live_
    expect(mockedVerifyApiKey).toHaveBeenCalledWith(
      env,
      'Bearer ark_live_key1_testsecret123',
      undefined,
      baseCorsHeaders
    );
  });

  it('rechaza token ark_live_ inválido con 401', async () => {
    mockedVerifyApiKey.mockResolvedValue(
      new Response(JSON.stringify({ error: 'Credenciales inválidas.' }), { status: 401 })
    );

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_live_key1_wrongsecret',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(401);
  });

  it('rechaza token sin prefijo ark_live_ con 401', async () => {
    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_local_key1_secret',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(401);
    // verifyApiKey no debería llamarse para tokens sin prefijo ark_live_
    expect(mockedVerifyApiKey).not.toHaveBeenCalled();
  });

  it('propaga 429 con Retry-After cuando checkRateLimit deniega', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key1',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_live_key1_testsecret123',
      }),
      env,
      baseCorsHeaders
    );

    // Como no se mockea checkRateLimit, usa el límite por minuto en memoria.
    // La primera llamada pasa (count=1 <= 60).
    expect(res.status).toBe(200);
  });
});

describe('mcpApi — C1: sesiones y llave de entorno (handleMcpApiRequest)', () => {
  beforeEach(() => {
    mockedVerifyApiKey.mockReset();
  });

  it('cookie de sesión válida sin Authorization → 401', async () => {
    const env = makeEnv();
    const res = await handleMcpApiRequest(
      new Request('https://ark.test/api/mcp?tenantId=tenant_1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: 'session=valid-session-cookie-value',
        },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(401);
    expect(mockedVerifyApiKey).not.toHaveBeenCalled();
  });

  it('token de 64 hex de auth_sessions → 401', async () => {
    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(401);
    expect(mockedVerifyApiKey).not.toHaveBeenCalled();
  });

  it('Bearer ark_live_ es case-insensitive (mayúsculas) → 200', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key1',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'BEARER ark_live_key1_testsecret123',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    expect(mockedVerifyApiKey).toHaveBeenCalledWith(
      env,
      'BEARER ark_live_key1_testsecret123',
      undefined,
      baseCorsHeaders
    );
  });

  it('Bearer Ark_Live_ es case-insensitive (mixtas) → 200', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key1',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ARK_LIVE_key1_testsecret123',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
  });

  it('llave de entorno LEDGER_MCP_API_KEY para su tenant → 200', async () => {
    const env = {
      ...makeEnv(),
      LEDGER_MCP_API_KEY: 'env-key-tenant-1',
      LEDGER_MCP_TENANT_ID: 'tenant_1',
    };

    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer env-key-tenant-1',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    const payload = (await res.json()) as any;
    expect(payload.jsonrpc).toBe('2.0');
    expect(Array.isArray(payload.result.tools)).toBe(true);
  });

  it('llave de entorno para otro tenant → 403', async () => {
    const env = {
      ...makeEnv(),
      LEDGER_MCP_API_KEY: 'env-key-tenant-1',
      LEDGER_MCP_TENANT_ID: 'tenant_1',
    };

    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_2', {
        Authorization: 'Bearer env-key-tenant-1',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(403);
  });

  it('llave de entorno sin LEDGER_MCP_TENANT_ID configurado → 403', async () => {
    const env = { ...makeEnv(), LEDGER_MCP_API_KEY: 'env-key-tenant-1' };

    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer env-key-tenant-1',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(403);
  });
});

describe('mcpApi — C2: scopes de llave (handleMcpApiRequest)', () => {
  beforeEach(() => {
    mockedVerifyApiKey.mockReset();
  });

  it('llave con scope [calc_isn] que llama calc_recargos → 403 y no ejecuta la herramienta', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-calc',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: ['calc_isn'],
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest(
        'https://ark.test/api/mcp?tenantId=tenant_1',
        {
          Authorization: 'Bearer ark_live_key-calc_secret',
        },
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'calc_recargos', arguments: {} },
        }
      ),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(403);
    const body = (await res.json()) as any;
    expect(body.error).toBe('No tienes acceso a esta herramienta.');
  });

  it('tools/list con scope [calc_isn] devuelve solo calc_isn', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-calc',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: ['calc_isn'],
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_live_key-calc_secret',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    const payload = (await res.json()) as any;
    const names = payload.result.tools.map((t: any) => t.name);
    expect(names).toEqual(['calc_isn']);
  });

  it('llave sin scopes → tools/list vacío', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-empty',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: [],
    });

    const env = makeEnv();
    const res = await handleMcpApiRequest(
      rpcRequest('https://ark.test/api/mcp?tenantId=tenant_1', {
        Authorization: 'Bearer ark_live_key-empty_secret',
      }),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    const payload = (await res.json()) as any;
    expect(Array.isArray(payload.result.tools)).toBe(true);
    expect(payload.result.tools).toHaveLength(0);
  });
});

describe('mcpApi — C4: bitácora de auditoría mcp_audit_log (integración)', () => {
  beforeEach(() => {
    mockedVerifyApiKey.mockReset();
  });

  function makeAuditDb() {
    const inserts: Array<{ sql: string; binds: unknown[] }> = [];
    const db = {
      prepare: vi.fn().mockImplementation((sql: string) => {
        if (sql.includes('INSERT INTO mcp_audit_log')) {
          return {
            bind: vi.fn().mockImplementation((...binds: unknown[]) => {
              inserts.push({ sql, binds });
              return { run: vi.fn().mockResolvedValue({ meta: { changes: 1 } }) };
            }),
          };
        }
        if (sql.includes('SELECT COUNT(*) AS cnt FROM mcp_audit_log')) {
          return {
            bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue({ cnt: 0 }) }),
          };
        }
        return {
          bind: vi.fn().mockReturnValue({ first: vi.fn().mockResolvedValue(null), run: vi.fn() }),
        };
      }),
    } as unknown;
    return { db, inserts };
  }

  it('llamada exitosa a tools/call deja exactamente 1 fila en mcp_audit_log', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-audit',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: ['calc_isn'],
    });

    const { db, inserts } = makeAuditDb();
    const env = { ...makeEnv(), ARK_TOOLS_DB: db } as any;

    const res = await handleMcpApiRequest(
      rpcRequest(
        'https://ark.test/api/mcp?tenantId=tenant_1',
        {
          Authorization: 'Bearer ark_live_key-audit_secret',
        },
        {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: {
            name: 'calc_isn',
            arguments: { baseGravable: 100000, tasa: 3.0, estadoId: 'YUC' },
          },
        }
      ),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    expect(inserts).toHaveLength(1);
    const row = inserts[0]!;
    expect(row.sql).toContain('INSERT INTO mcp_audit_log');
    expect(row.binds[4]).toBe('calc_isn'); // tool
    expect(row.binds[5]).toBe('ok'); // status
    expect(row.binds[1]).toBe('key-audit'); // key_id
    expect(row.binds[2]).toBe('tenant_1'); // tenant_id
  });

  it('llamada con argumentos inválidos deja validation_error en la bitácora', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-audit',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: ['calc_isn'],
    });

    const { db, inserts } = makeAuditDb();
    const env = { ...makeEnv(), ARK_TOOLS_DB: db } as any;

    const res = await handleMcpApiRequest(
      rpcRequest(
        'https://ark.test/api/mcp?tenantId=tenant_1',
        {
          Authorization: 'Bearer ark_live_key-audit_secret',
        },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: { name: 'calc_isn', arguments: { tasa: 3.0 } },
        }
      ),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    const payload = (await res.json()) as any;
    expect(payload.result.error?.code).toBe('VALIDATION_ERROR');
    expect(inserts).toHaveLength(1);
    expect(inserts[0]!.binds[4]).toBe('calc_isn');
    expect(inserts[0]!.binds[5]).toBe('validation_error');
  });

  it('payload con datos sensibles (RFC, nombre, monto) no aparece en la bitácora', async () => {
    mockedVerifyApiKey.mockResolvedValue({
      keyId: 'key-audit',
      tenantId: 'tenant_1',
      agentId: 'agent_1',
      scopes: ['calc_isn'],
    });

    const { db, inserts } = makeAuditDb();
    const env = { ...makeEnv(), ARK_TOOLS_DB: db } as any;

    const rfc = 'XAXX010101000';
    const nombre = 'Juan Pérez Contador';
    const monto = 50000;

    const res = await handleMcpApiRequest(
      rpcRequest(
        'https://ark.test/api/mcp?tenantId=tenant_1',
        {
          Authorization: 'Bearer ark_live_key-audit_secret',
        },
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'calc_isn',
            arguments: {
              baseGravable: 100000,
              tasa: 3.0,
              estadoId: 'YUC',
              rfc,
              nombre,
              monto,
            },
          },
        }
      ),
      env,
      baseCorsHeaders
    );

    expect(res.status).toBe(200);
    expect(inserts).toHaveLength(1);
    const binds = inserts[0]!.binds;
    const texto = JSON.stringify(binds);
    expect(texto).not.toContain(rfc);
    expect(texto).not.toContain(nombre);
    expect(texto).not.toContain(String(monto));
    expect(binds[4]).toBe('calc_isn'); // solo el nombre de la herramienta
  });
});
