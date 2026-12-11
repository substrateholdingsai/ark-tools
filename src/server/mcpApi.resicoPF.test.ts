/**
 * Prueba del conector MCP (2026-12-11): calc_resico con tipoPersona "fisica"
 * regresaba INTERNAL_ERROR porque exigía ingresosAcumuladosPrevios, campo que
 * no estaba en el esquema (additionalProperties: false impedía enviarlo).
 */
import { describe, expect, it } from 'vitest';
import { handleMcpApiRequest } from './mcpApi';

const env = {
  MCP_API_KEY: 'test-key',
  LEDGER_MCP_API_KEY: 'test-key',
  LEDGER_MCP_TENANT_ID: 'ark',
  APP_VERSION: '1.0.0',
} as any;

function rpc(body: unknown): Request {
  return new Request('https://ark.test/api/mcp?tenantId=ark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-key' },
    body: JSON.stringify(body),
  });
}

async function callTool(name: string, args: unknown) {
  const res = await handleMcpApiRequest(
    rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    env
  );
  expect(res.status).toBe(200);
  return ((await res.json()) as any).result;
}

describe('calc_resico persona física por MCP', () => {
  it('el esquema publica ingresosAcumuladosPrevios', async () => {
    const res = await handleMcpApiRequest(
      rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      env
    );
    const tools = ((await res.json()) as any).result.tools as any[];
    const props = tools.find((t) => t.name === 'calc_resico').inputSchema.properties;
    expect(props.ingresosAcumuladosPrevios).toMatchObject({ type: 'number', minimum: 0 });
  });

  it('calcula RESICO PF cuando se envía ingresosAcumuladosPrevios', async () => {
    const result = await callTool('calc_resico', {
      tipoPersona: 'fisica',
      ingresosCobrados: 50000,
      ingresosAcumuladosPrevios: 200000,
      mes: 3,
    });
    expect(result.isError).toBe(false);
    const data = JSON.parse(result.content[0].text);
    expect(data.tool).toBe('calc_resico');
  });

  it('sin ingresosAcumuladosPrevios (mes > 1) responde VALIDATION_ERROR con el campo', async () => {
    const result = await callTool('calc_resico', {
      tipoPersona: 'fisica',
      ingresosCobrados: 50000,
      mes: 3,
    });
    expect(result.isError).toBe(true);
    const err = JSON.parse(result.content[0].text);
    expect(err).toMatchObject({ code: 'VALIDATION_ERROR', field: 'ingresosAcumuladosPrevios' });
  });

  it('en enero (mes 1) no exige acumulados previos: valen 0', async () => {
    const result = await callTool('calc_resico', {
      tipoPersona: 'fisica',
      ingresosCobrados: 50000,
      mes: 1,
    });
    expect(result.isError).toBe(false);
  });

  it('sin mes responde VALIDATION_ERROR (no INTERNAL_ERROR)', async () => {
    const result = await callTool('calc_resico', { tipoPersona: 'moral', ingresosCobrados: 1 });
    expect(result.isError).toBe(true);
    const err = JSON.parse(result.content[0].text);
    expect(err).toMatchObject({ code: 'VALIDATION_ERROR', field: 'mes' });
  });

  it('la fecha límite de RESICO PM cita el Art. 211 LISR, no el 113-E', async () => {
    const result = await callTool('calc_resico', {
      tipoPersona: 'moral',
      ingresosCobrados: 200000,
      mes: 3,
    });
    expect(result.isError).toBe(false);
    const texto = result.content[0].text as string;
    expect(texto).not.toContain('113-E');
    expect(texto).toContain('Art. 211');
  });
});
