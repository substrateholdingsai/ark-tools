import { describe, expect, it, vi, beforeEach } from 'vitest';
import { handleMcpApiRequest } from './mcpApi';
import { MCP_TOOL_DEFINITIONS } from './mcpToolDefinitions';
import { calcularComisionClip } from '../tools/spei/lib/clipClient';
import { GUIA_PASOS, ACTOS_SAT, ACTOS_IMSS, PLAZOS_CLAVE, NOTAS_PLAZOS } from '../data/actos';
import {
  CONDUCTAS_AV,
  AUTORIDADES_AV,
  TIMELINE_REGULATORIO_AV,
  UMBRALES_REPORTE_AV,
  FRONTERA_LEGAL_AV,
  AVISO_LEGAL_AV,
  FUENTES_AV,
} from '../data/conductas';
import { AI_TOOLS_CATALOG } from './ai/tools';

// Mock de verifyApiKey para las pruebas de alcance (ark_live_) con scopes acotados.
vi.mock('./mcpKeyAuth', () => ({
  verifyApiKey: vi.fn(),
}));

import { verifyApiKey } from './mcpKeyAuth';
const mockedVerifyApiKey = verifyApiKey as ReturnType<typeof vi.fn>;

const env = {
  MCP_API_KEY: 'test-key',
  LEDGER_MCP_API_KEY: 'test-key',
  LEDGER_MCP_TENANT_ID: 'ark',
  APP_VERSION: '1.0.0',
} as any;

const arkLiveEnv = {
  APP_VERSION: '1.0.0',
  LEDGER_MCP_TENANT_ID: 'ark',
} as any;

const corsHeaders = { 'Access-Control-Allow-Origin': '*' };

function rpc(body: unknown, token = 'Bearer test-key'): Request {
  return new Request('https://ark.test/api/mcp?tenantId=ark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: token },
    body: JSON.stringify(body),
  });
}

async function mcpCall(name: string, args: unknown, token = 'Bearer test-key') {
  const res = await handleMcpApiRequest(
    rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, token),
    env
  );
  expect(res.status).toBe(200);
  const payload = (await res.json()) as any;
  return payload.result;
}

async function mcpCallArkLive(
  name: string,
  args: unknown,
  scopes: string[],
  token = 'Bearer ark_live_key1_secret'
) {
  mockedVerifyApiKey.mockResolvedValue({
    keyId: 'key1',
    tenantId: 'ark',
    agentId: 'agent_1',
    scopes,
  });
  const res = await handleMcpApiRequest(
    rpc({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, token),
    arkLiveEnv,
    corsHeaders
  );
  const payload = (await res.json()) as any;
  return { status: res.status, result: payload.result };
}

async function mcpListArkLive(scopes: string[], token = 'Bearer ark_live_key1_secret') {
  mockedVerifyApiKey.mockResolvedValue({
    keyId: 'key1',
    tenantId: 'ark',
    agentId: 'agent_1',
    scopes,
  });
  const res = await handleMcpApiRequest(
    rpc({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, token),
    arkLiveEnv,
    corsHeaders
  );
  const payload = (await res.json()) as any;
  return { status: res.status, tools: payload.result.tools as Array<{ name: string }> };
}

function dataOf(result: any): any {
  return JSON.parse(result.content[0].text);
}

function errOf(result: any): any {
  return JSON.parse(result.content[0].text);
}

function forbiddenKeys(obj: unknown, path = ''): string[] {
  const found: string[] = [];
  const tokens = ['url', 'link', 'payment_request', 'whatsapp'];
  if (obj === null || typeof obj !== 'object') return found;
  if (Array.isArray(obj)) {
    obj.forEach((value, index) => {
      found.push(...forbiddenKeys(value, `${path}[${index}]`));
    });
    return found;
  }
  const record = obj as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'verify_url') continue;
    const lower = key.toLowerCase();
    if (tokens.some((t) => lower.includes(t))) {
      found.push(`${path}${key}`);
    }
    found.push(...forbiddenKeys(value, `${path}${key}.`));
  }
  return found;
}

const REQUIRED_DESC_TOKENS = ['MXN', 'Úsalo', 'No lo uses', 'NO es un dictamen'];
const LEGAL_REFERENCES = ['Ley', 'Código', 'LISR', 'LSS', 'LFT', 'CFF', 'LGHY', 'DOF'];
function hasLegalReference(description: string): boolean {
  return LEGAL_REFERENCES.some((token) => description.includes(token));
}

const D3_TOOLS = [
  'calc_comision_clip',
  'consultar_guia_sat_imss',
  'consultar_mapa_activos_virtuales',
];

describe('MCP D3 — herramientas seguras (Commit A: rojo)', () => {
  beforeEach(() => {
    mockedVerifyApiKey.mockReset();
  });

  // ---------- calc_comision_clip ----------
  it('1. { monto: 10000 } → isError:false, details = calcularComisionClip(10000, 0), total = netoRecibido', async () => {
    const result = await mcpCall('calc_comision_clip', { monto: 10000 });
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details).toEqual(calcularComisionClip(10000, 0));
    expect(data.result.total).toBe(data.result.details.netoRecibido);
    const labels = data.result.breakdown.map((b: any) => b.label);
    expect(labels).toContain('Monto cobrado');
    expect(labels).toContain('Comisión total');
    expect(labels).toContain('Neto recibido');
  });

  it('2. { monto: 10000, msiMeses: 6 } → details = calcularComisionClip(10000, 6)', async () => {
    const result = await mcpCall('calc_comision_clip', { monto: 10000, msiMeses: 6 });
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details).toEqual(calcularComisionClip(10000, 6));
  });

  it('3. msiMeses: 5 → VALIDATION_ERROR field msiMeses', async () => {
    const result = await mcpCall('calc_comision_clip', { monto: 10000, msiMeses: 5 });
    expect(result.isError).toBe(true);
    const err = errOf(result);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(err.field).toBe('msiMeses');
  });

  it('4. monto: 0 y monto: 500000.01 → VALIDATION_ERROR field monto; monto: 500000 ok', async () => {
    const r0 = await mcpCall('calc_comision_clip', { monto: 0 });
    expect(r0.isError).toBe(true);
    expect(errOf(r0).field).toBe('monto');
    const rMax = await mcpCall('calc_comision_clip', { monto: 500000.01 });
    expect(rMax.isError).toBe(true);
    expect(errOf(rMax).field).toBe('monto');
    const rOk = await mcpCall('calc_comision_clip', { monto: 500000 });
    expect(rOk.isError).toBe(false);
  });

  it('5. Campos de cobro (customer_name, customer_email, purchase_description, client_reference) → VALIDATION_ERROR campo no permitido', async () => {
    const result = await mcpCall('calc_comision_clip', {
      monto: 1000,
      customer_name: 'Juan',
      customer_email: 'juan@test.com',
      purchase_description: 'x',
      client_reference: 'ref',
    });
    expect(result.isError).toBe(true);
    const err = errOf(result);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect([
      'customer_name',
      'customer_email',
      'purchase_description',
      'client_reference',
    ]).toContain(err.field);
  });

  it('6. fetch no se llama y la respuesta no expone url/link/payment_request/whatsapp', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const result = await mcpCall('calc_comision_clip', { monto: 1000 });
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(forbiddenKeys(data)).toEqual([]);
    fetchSpy.mockRestore();
  });

  // ---------- consultar_guia_sat_imss ----------
  it('7. {} → 8 pasos, 8 actos, 3 plazos, notas idénticas al catálogo', async () => {
    const result = await mcpCall('consultar_guia_sat_imss', {});
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details.pasos).toEqual(GUIA_PASOS);
    expect(data.result.details.actos).toEqual([...ACTOS_SAT, ...ACTOS_IMSS]);
    expect(data.result.details.plazos).toEqual(PLAZOS_CLAVE);
    expect(data.result.details.notas).toEqual(NOTAS_PLAZOS);
  });

  it('8. { autoridad: IMSS } → solo actos y plazos IMSS; los pasos no se filtran', async () => {
    const result = await mcpCall('consultar_guia_sat_imss', { autoridad: 'IMSS' });
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details.pasos).toEqual(GUIA_PASOS);
    expect(data.result.details.actos).toEqual(ACTOS_IMSS);
    expect(data.result.details.actos.every((a: any) => a.autoridad === 'IMSS')).toBe(true);
    expect(data.result.details.plazos).toEqual(
      PLAZOS_CLAVE.filter((p: any) => p.autoridad === 'IMSS')
    );
  });

  it('9. { codigoActo: SAT-RO-02 } → un solo acto; { pasoId: 3 } → un solo paso', async () => {
    const rActo = await mcpCall('consultar_guia_sat_imss', { codigoActo: 'SAT-RO-02' });
    expect(rActo.isError).toBe(false);
    expect(dataOf(rActo).result.details.actos).toHaveLength(1);
    expect(dataOf(rActo).result.details.actos[0].codigo).toBe('SAT-RO-02');

    const rPaso = await mcpCall('consultar_guia_sat_imss', { pasoId: 3 });
    expect(rPaso.isError).toBe(false);
    expect(dataOf(rPaso).result.details.pasos).toHaveLength(1);
    expect(dataOf(rPaso).result.details.pasos[0].id).toBe(3);
  });

  it('10. pasoId: 9 y codigoActo: XX → VALIDATION_ERROR', async () => {
    const rPaso = await mcpCall('consultar_guia_sat_imss', { pasoId: 9 });
    expect(rPaso.isError).toBe(true);
    expect(errOf(rPaso).field).toBe('pasoId');
    const rActo = await mcpCall('consultar_guia_sat_imss', { codigoActo: 'XX' });
    expect(rActo.isError).toBe(true);
    expect(errOf(rActo).field).toBe('codigoActo');
  });

  it('11. { busqueda: x } → VALIDATION_ERROR (sin texto libre)', async () => {
    const result = await mcpCall('consultar_guia_sat_imss', { busqueda: 'x' });
    expect(result.isError).toBe(true);
    expect(errOf(result).code).toBe('VALIDATION_ERROR');
  });

  it('12. Ninguna llave de la respuesta contiene borrador', async () => {
    const result = await mcpCall('consultar_guia_sat_imss', {});
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(forbiddenKeys(data)).not.toContain(expect.stringContaining('borrador'));
    const texto = JSON.stringify(data).toLowerCase();
    expect(texto).not.toContain('borrador');
  });

  // ---------- consultar_mapa_activos_virtuales ----------
  it('13. {} → secciones idénticas al catálogo, aviso_legal, fuentes', async () => {
    const result = await mcpCall('consultar_mapa_activos_virtuales', {});
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details.conductas).toEqual(CONDUCTAS_AV);
    expect(data.result.details.autoridades).toEqual(AUTORIDADES_AV);
    expect(data.result.details.hitos).toEqual(TIMELINE_REGULATORIO_AV);
    expect(data.result.details.umbrales).toEqual(UMBRALES_REPORTE_AV);
    expect(data.result.details.frontera).toEqual(FRONTERA_LEGAL_AV);
    expect(data.result.details.aviso_legal).toBe(AVISO_LEGAL_AV);
    expect(data.warnings).toContain(AVISO_LEGAL_AV);
    expect(data.result.details.fuentes).toEqual(FUENTES_AV);
  });

  it('14. { seccion: umbrales } → solo umbrales, cantidadUMA, sin campos MXN', async () => {
    const result = await mcpCall('consultar_mapa_activos_virtuales', { seccion: 'umbrales' });
    expect(result.isError).toBe(false);
    const data = dataOf(result);
    expect(data.result.details.umbrales).toEqual(UMBRALES_REPORTE_AV);
    expect(
      data.result.details.umbrales
        .filter((u: any) => u.tipoUmbral === 'UMA')
        .every((u: any) => typeof u.cantidadUMA === 'number')
    ).toBe(true);
    expect(forbiddenKeys(data)).not.toContain(expect.stringContaining('mxn'));
    expect(forbiddenKeys(data)).not.toContain(expect.stringContaining('pesos'));
  });

  it('15. filtros marcoLegal/gravedad/soloContador sobre conductas; enum fuera de rango → VALIDATION_ERROR', async () => {
    const rMarco = await mcpCall('consultar_mapa_activos_virtuales', { marcoLegal: 'LFPIORPI' });
    expect(rMarco.isError).toBe(false);
    expect(dataOf(rMarco).result.details.conductas).toEqual(
      CONDUCTAS_AV.filter((c) => c.marcoLegal === 'LFPIORPI')
    );

    const rGravedad = await mcpCall('consultar_mapa_activos_virtuales', { gravedad: 'CRITICA' });
    expect(rGravedad.isError).toBe(false);
    expect(dataOf(rGravedad).result.details.conductas).toEqual(
      CONDUCTAS_AV.filter((c) => c.gravedad === 'CRITICA')
    );

    const rContador = await mcpCall('consultar_mapa_activos_virtuales', { soloContador: true });
    expect(rContador.isError).toBe(false);
    expect(dataOf(rContador).result.details.conductas).toEqual(
      CONDUCTAS_AV.filter((c) => c.relevanteParaContador === true)
    );

    const rBad = await mcpCall('consultar_mapa_activos_virtuales', { marcoLegal: 'XXX' });
    expect(rBad.isError).toBe(true);
    expect(errOf(rBad).field).toBe('marcoLegal');
  });

  // ---------- comunes ----------
  it('16. Envelope: tool, deterministic:true, inputs_echo, legal_basis, integrity.folio_referencia, warnings', async () => {
    for (const tool of D3_TOOLS) {
      const input =
        tool === 'calc_comision_clip'
          ? { monto: 1000 }
          : tool === 'consultar_guia_sat_imss'
            ? {}
            : {};
      const result = await mcpCall(tool, input);
      expect(result.isError).toBe(false);
      const data = dataOf(result);
      expect(data.tool).toBe(tool);
      expect(data.deterministic).toBe(true);
      expect(data.inputs_echo).toEqual(input);
      expect(Array.isArray(data.legal_basis) && data.legal_basis.length).toBeGreaterThan(0);
      for (const lb of data.legal_basis) {
        expect(typeof lb.ordenamiento).toBe('string');
        expect(typeof lb.articulo).toBe('string');
        expect(typeof lb.vigencia).toBe('string');
      }
      expect(data.integrity.kind).toBe('folio_referencia');
      expect(Array.isArray(data.warnings)).toBe(true);
    }
  });

  it('17. Descripciones y esquemas estrictos de las 3 herramientas MCP', () => {
    for (const name of D3_TOOLS) {
      const tool = MCP_TOOL_DEFINITIONS.find((t) => t.name === name);
      expect(tool, name).toBeDefined();
      const schema = tool!.parameters as any;
      expect(tool!.description.length).toBeGreaterThan(80);
      for (const token of REQUIRED_DESC_TOKENS) {
        expect(tool!.description).toContain(token);
      }
      expect(hasLegalReference(tool!.description)).toBe(true);
      expect(tool!.annotations).toEqual({
        readOnly: true,
        idempotent: true,
        destructive: false,
        openWorld: false,
      });
      expect(schema.type).toBe('object');
      expect(schema.additionalProperties).toBe(false);
      expect(Array.isArray(schema.required)).toBe(true);
      for (const req of schema.required ?? []) {
        expect(Object.keys(schema.properties)).toContain(req);
      }
    }
  });

  it('19. ark_live_ con los 10 scopes actuales no expone las 3 nuevas (tools/list) y calc_comision_clip → 403; con scopes ampliados → 200', async () => {
    const scopes10 = [
      'calc_isn',
      'calc_sbc',
      'calc_nomina',
      'calc_finiquito',
      'calc_resico',
      'calc_modalidad40',
      'calc_recargos',
      'calc_retencion_clinicas',
      'get_fiscal_values',
      'validar_cfdi',
    ];
    const list = await mcpListArkLive(scopes10);
    for (const name of D3_TOOLS) {
      expect(list.tools.map((t) => t.name)).not.toContain(name);
    }

    const r10 = await mcpCallArkLive('calc_comision_clip', { monto: 1000 }, scopes10);
    expect(r10.status).toBe(403);

    const scopes13 = [...scopes10, ...D3_TOOLS];
    const list13 = await mcpListArkLive(scopes13);
    for (const name of D3_TOOLS) {
      expect(list13.tools.map((t) => t.name)).toContain(name);
    }
    const r13 = await mcpCallArkLive('calc_comision_clip', { monto: 1000 }, scopes13);
    expect(r13.status).toBe(200);
    expect(r13.result.isError).toBe(false);
  });

  it('21. Noah intacto: AI_TOOLS_CATALOG no contiene ninguno de los 3 nombres', () => {
    const names = AI_TOOLS_CATALOG.map((t) => t.name);
    for (const name of D3_TOOLS) {
      expect(names).not.toContain(name);
    }
  });
});
