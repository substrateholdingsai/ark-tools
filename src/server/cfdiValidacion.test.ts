import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import {
  AVISO_REGISTRO_CFDI,
  MAX_XML_CFDI_LENGTH,
  MOTOR_VALIDADOR_CFDI_VERSION,
  VALIDAR_CFDI_TOOL,
  corteRetencionCfdi,
  ejecutarValidarCfdi,
  limpiarValidacionesCfdiVencidas,
  enmascararRfc,
  sha256Hex,
} from './cfdiValidacion';
import { handleMcpApiRequest } from './mcpApi';

// Vite 5 no reconoce `node:sqlite` como módulo nativo; se carga en tiempo de ejecución.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as {
  DatabaseSync: typeof DatabaseSyncType;
};

// Datos ficticios (RFC de prueba del SAT).
const XML_VALIDO = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  Version="4.0" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00"
  FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600" Exportacion="01"
  Moneda="MXN" TipoCambio="1" SubTotal="10000.00" Descuento="0.00" Total="11600.00"
  TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="ABCDEF123456">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA"
    DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Cursos de capacitación" ValorUnitario="10000.00" Importe="10000.00"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="1600.00">
    <cfdi:Traslados>
      <cfdi:Traslado Base="10000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1600.00"/>
    </cfdi:Traslados>
  </cfdi:Impuestos>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
      UUID="9b7c3e14-45d2-482f-8ce9-039a5d6b10e1"
      SelloCFD="CFD_SELLO_PRUEBA" SelloSAT="SAT_SELLO_PRUEBA"
      FechaTimbrado="2026-04-01T10:01:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

// Total declarado 15,000 en vez de 11,600.
const XML_DESCUADRADO = XML_VALIDO.replace('Total="11600.00"', 'Total="15000.00"');

const FECHA = new Date('2026-12-08T12:00:00.000Z');
const CTX = { tenantId: 'despacho-demo', keyId: 'key1', agentId: 'agente-1' };

/** D1 real sobre SQLite en memoria con la migración 0021 aplicada. */
function d1ConMigracion() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(join(__dirname, '../../migrations/0021_cfdi_validaciones.sql'), 'utf8'));
  const db = {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          return {
            async run() {
              const r = sqlite.prepare(sql).run(...(params as never[]));
              return { success: true, meta: { changes: Number(r.changes) } };
            },
          };
        },
      };
    },
  };
  return { sqlite, db: db as unknown as D1Database };
}

function filas(sqlite: DatabaseSyncType) {
  return sqlite.prepare('SELECT * FROM cfdi_validaciones').all() as Array<Record<string, unknown>>;
}

describe('enmascararRfc', () => {
  it('deja 3 primeros y 3 últimos caracteres', () => {
    expect(enmascararRfc('EKU9003173C9')).toBe('EKU******3C9');
    expect(enmascararRfc('GODE561231GR8')).toBe('GOD*******GR8');
  });
  it('devuelve null si no parece RFC', () => {
    expect(enmascararRfc('DESCONOCIDO')).toBeNull();
    expect(enmascararRfc('')).toBeNull();
  });
});

describe('sha256Hex', () => {
  it('coincide con el vector conocido de "abc"', async () => {
    const { hex, bytes } = await sha256Hex('abc');
    expect(hex).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(bytes).toBe(3);
  });
  it('cuenta bytes UTF-8, no caracteres', async () => {
    expect((await sha256Hex('ñ')).bytes).toBe(2);
  });
});

describe('ejecutarValidarCfdi', () => {
  it('valida un CFDI correcto y guarda solo huella y resultado', async () => {
    const { sqlite, db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.estatus).toBe('aprobado');
    expect((r.data.registro as any).guardado).toBe(true);
    expect((r.data.registro as any).aviso).toBe(AVISO_REGISTRO_CFDI);

    const { hex, bytes } = await sha256Hex(XML_VALIDO);
    expect((r.data.huella as any).xmlSha256).toBe(hex);

    const rows = filas(sqlite);
    expect(rows).toHaveLength(1);
    const row = rows[0]!;
    expect(row).toMatchObject({
      id: (r.data.registro as any).id,
      created_at: '2026-12-08T12:00:00.000Z',
      tenant_id: 'despacho-demo',
      key_id: 'key1',
      agent_id: 'agente-1',
      xml_sha256: hex,
      xml_bytes: bytes,
      cfdi_uuid: '9B7C3E14-45D2-482F-8CE9-039A5D6B10E1',
      cfdi_version: '4.0',
      tipo_comprobante: 'I',
      rfc_emisor_mask: 'EKU******3C9',
      rfc_receptor_mask: 'URE******CE4',
      total_centavos: 1160000,
      moneda: 'MXN',
      estatus: 'aprobado',
      errores: 0,
      reglas_falladas: '[]',
      motor_version: MOTOR_VALIDADOR_CFDI_VERSION,
    });
  });

  it('nunca guarda el XML, nombres ni RFC completos', async () => {
    const { sqlite, db } = d1ConMigracion();
    await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_VALIDO }, CTX, FECHA);
    const guardado = JSON.stringify(filas(sqlite));
    for (const prohibido of [
      'ESCUELA KEMPER',
      'UNIVERSIDAD ROBOTICA',
      'EKU9003173C9',
      'URE180429CE4',
      'Comprobante',
      'Cursos de capacitación',
      'SELLO',
    ]) {
      expect(guardado).not.toContain(prohibido);
    }
  });

  it('registra las reglas falladas solo con código y severidad', async () => {
    const { sqlite, db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_DESCUADRADO }, CTX, FECHA);
    expect(r.success && r.data.estatus).toBe('rechazado');
    const reglas = JSON.parse(String(filas(sqlite)[0]!.reglas_falladas));
    expect(reglas).toContainEqual({ codigo: 'ARIT-01', severidad: 'error' });
    for (const regla of reglas) expect(Object.keys(regla).sort()).toEqual(['codigo', 'severidad']);
  });

  it('registra un XML mal formado como rechazado, sin UUID', async () => {
    const { sqlite, db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi(
      { DB: db } as any,
      { xml: '<cfdi:Comprobante' },
      CTX,
      FECHA
    );
    expect(r.success && r.data.estatus).toBe('rechazado');
    expect(filas(sqlite)[0]).toMatchObject({ estatus: 'rechazado', cfdi_uuid: null, score: 0 });
  });

  it('si D1 falla, devuelve el dictamen y dice que no se guardó', async () => {
    const db = {
      prepare: () => ({
        bind: () => ({ run: vi.fn().mockRejectedValue(new Error('D1 caída')) }),
      }),
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_VALIDO }, CTX, FECHA);
    spy.mockRestore();
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.estatus).toBe('aprobado');
    expect(r.data.registro).toMatchObject({ guardado: false, id: null });
  });

  it('rechaza xml vacío', async () => {
    const r = await ejecutarValidarCfdi({} as any, { xml: '   ' }, CTX, FECHA);
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.mcpError.code).toBe('VALIDATION_ERROR');
  });

  it('incluye límites honestos en la respuesta', async () => {
    const r = await ejecutarValidarCfdi({} as any, { xml: XML_VALIDO }, CTX, FECHA);
    if (!r.success) throw new Error('esperaba éxito');
    const limites = (r.data.limites as string[]).join(' ');
    expect(limites).toMatch(/no consulta al SAT/i);
    expect(limites).toMatch(/sello digital/i);
    expect(limites).toMatch(/no es una validación del SAT/i);
  });
});

describe('validar_cfdi por MCP', () => {
  const baseEnv = {
    MCP_API_KEY: 'test-key',
    LEDGER_MCP_API_KEY: 'test-key',
    LEDGER_MCP_TENANT_ID: 'ark',
    APP_VERSION: '1.0.0',
  };

  function llamada(args: Record<string, unknown>): Request {
    return new Request('https://ark.test/api/mcp?tenantId=ark', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-key' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'validar_cfdi', arguments: args },
      }),
    });
  }

  it('aparece en tools/list con su esquema', async () => {
    const res = await handleMcpApiRequest(
      new Request('https://ark.test/api/mcp?tenantId=ark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-key' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
      }),
      baseEnv as any
    );
    const tools = ((await res.json()) as any).result.tools as Array<Record<string, any>>;
    const tool = tools.find((t) => t.name === 'validar_cfdi');
    expect(tool?.inputSchema).toEqual(VALIDAR_CFDI_TOOL.parameters);
    expect(tool?.annotations).toMatchObject({ readOnly: false, destructive: false });
  });

  it('acepta un XML de más de 200 caracteres y guarda el registro con el tenant', async () => {
    const { sqlite, db } = d1ConMigracion();
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = await handleMcpApiRequest(llamada({ xml: XML_VALIDO }), {
      ...baseEnv,
      DB: db,
    } as any);
    spy.mockRestore();
    expect(XML_VALIDO.length).toBeGreaterThan(200);
    const payload = (await res.json()) as any;
    expect(payload.result.isError).toBe(false);
    const data = JSON.parse(payload.result.content[0].text);
    expect(data.estatus).toBe('aprobado');
    const rows = filas(sqlite);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ tenant_id: 'ark', key_id: null });
  });

  it('rechaza un XML que excede el tope', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = await handleMcpApiRequest(
      llamada({ xml: 'x'.repeat(MAX_XML_CFDI_LENGTH + 1) }),
      baseEnv as any
    );
    spy.mockRestore();
    const payload = (await res.json()) as any;
    expect(payload.result.isError).toBe(true);
    expect(payload.result.error.code).toBe('VALIDATION_ERROR');
  });

  it('rechaza campos extra', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = await handleMcpApiRequest(
      llamada({ xml: XML_VALIDO, nombreArchivo: 'x.xml' }),
      baseEnv as any
    );
    spy.mockRestore();
    const payload = (await res.json()) as any;
    expect(payload.result.isError).toBe(true);
    expect(payload.result.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('retención de un año', () => {
  it('el corte es la misma fecha un año antes, también en bisiesto', () => {
    expect(corteRetencionCfdi(new Date('2026-12-08T12:00:00.000Z'))).toBe(
      '2025-12-08T12:00:00.000Z'
    );
    expect(corteRetencionCfdi(new Date('2028-02-29T00:00:00.000Z'))).toBe(
      '2027-03-01T00:00:00.000Z'
    );
  });

  it('borra solo los registros con más de un año', async () => {
    const { sqlite, db } = d1ConMigracion();
    const env = { DB: db } as any;
    await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, new Date('2025-12-01T00:00:00.000Z'));
    await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, new Date('2025-12-09T00:00:00.000Z'));
    await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    const borrados = await limpiarValidacionesCfdiVencidas(env, FECHA);
    expect(borrados).toBe(1);
    expect(filas(sqlite).map((f) => f.created_at)).toEqual([
      '2025-12-09T00:00:00.000Z',
      '2026-12-08T12:00:00.000Z',
    ]);
  });

  it('no rompe el cron si la tabla no existe', async () => {
    const db = {
      prepare: () => ({
        bind: () => ({
          run: async () => {
            throw new Error('no such table');
          },
        }),
      }),
    };
    expect(await limpiarValidacionesCfdiVencidas({ DB: db } as any, FECHA)).toBe(0);
  });
});
