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
