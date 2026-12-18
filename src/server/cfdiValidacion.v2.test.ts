import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { describe, expect, it, vi } from 'vitest';
import { MOTOR_VALIDADOR_CFDI_VERSION, ejecutarValidarCfdi } from './cfdiValidacion';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as {
  DatabaseSync: typeof DatabaseSyncType;
};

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

const XML_DESCUADRADO = XML_VALIDO.replace('Total="11600.00"', 'Total="15000.00"');

const XML_SIN_TIMBRE = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante Version="4.0" SubTotal="100.00" Total="116.00" TipoDeComprobante="I">
  <cfdi:Emisor Rfc="EKU9003173C9"/>
  <cfdi:Receptor Rfc="URE180429CE4"/>
</cfdi:Comprobante>`;

const XML_UUID_MALFORMADO = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00"
  FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600" Exportacion="01"
  Moneda="MXN" TipoCambio="1" SubTotal="10000.00" Descuento="0.00" Total="11600.00"
  TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="ABCDEF123456">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA"
    DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
      UUID="NO-ES-UUID" SelloCFD="CFD_SELLO_PRUEBA" SelloSAT="SAT_SELLO_PRUEBA"
      FechaTimbrado="2026-04-01T10:01:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const FECHA = new Date('2026-12-08T12:00:00.000Z');
const CTX = { tenantId: 'despacho-demo', keyId: 'key1', agentId: 'agente-1' };

function d1ConMigracion() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(join(__dirname, '../../migrations/0021_cfdi_validaciones.sql'), 'utf8'));
  sqlite.exec(
    readFileSync(join(__dirname, '../../migrations/0023_cfdi_validaciones_origen.sql'), 'utf8')
  );
  const db = {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          return {
            async run() {
              const r = sqlite.prepare(sql).run(...(params as never[]));
              return { success: true, meta: { changes: Number(r.changes) } };
            },
            async first() {
              const rows = sqlite.prepare(sql).all(...(params as never[])) as Array<
                Record<string, unknown>
              >;
              return rows[0] ?? null;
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

describe('validar_cfdi UUID previo (v2)', () => {
  it('23. primera revisión uuidPrevio ceros', async () => {
    const { db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.uuidPrevio).toEqual({
      consultado: true,
      revisionesPrevias: 0,
      mismoXml: 0,
      xmlDistinto: 0,
      primeraRevision: null,
    });
  });

  it('24. segunda revisión mismo XML', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    const r1 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r1.success).toBe(true);
    const r2 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r2.success).toBe(true);
    if (!r2.success) return;
    expect(r2.data.uuidPrevio).toEqual({
      consultado: true,
      revisionesPrevias: 1,
      mismoXml: 1,
      xmlDistinto: 0,
      primeraRevision: FECHA.toISOString(),
    });
    const avisos = r2.data.avisos as string[];
    expect(Array.isArray(avisos)).toBe(true);
    expect(avisos.some((a) => a.startsWith('Este UUID ya se revisó'))).toBe(true);
    expect(avisos.some((a) => /mismo XML/i.test(a))).toBe(true);
  });

  it('25. XML distinto mismo UUID', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    const r2 = await ejecutarValidarCfdi(env, { xml: XML_DESCUADRADO }, CTX, FECHA);
    expect(r2.success).toBe(true);
    if (!r2.success) return;
    expect(r2.data.uuidPrevio).toMatchObject({
      consultado: true,
      revisionesPrevias: 1,
      mismoXml: 0,
      xmlDistinto: 1,
    });
    const aviso = (r2.data.avisos as string[]).join(' ');
    expect(aviso).toMatch(/Este UUID ya se revisó/);
    expect(aviso).toMatch(/XML distinto/i);
    expect(aviso).toMatch(/factura alterada|UUID repetido/i);
    expect(aviso).toMatch(/XML descargado del SAT/i);
  });

  it('26. mismo XML otro tenant', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    const CTX2 = { tenantId: 'otro-despacho', keyId: 'key1', agentId: 'agente-1' };
    await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    const r = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX2, FECHA);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.uuidPrevio).toMatchObject({
      consultado: true,
      revisionesPrevias: 0,
    });
  });

  it('27. XML sin UUID válido', async () => {
    const { db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_SIN_TIMBRE }, CTX, FECHA);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.uuidPrevio).toEqual({ consultado: false, motivo: 'sin UUID válido' });
  });

  it('27b. UUID mal formado', async () => {
    const { db } = d1ConMigracion();
    const r = await ejecutarValidarCfdi(
      { DB: db } as any,
      { xml: XML_UUID_MALFORMADO },
      CTX,
      FECHA
    );
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.uuidPrevio).toEqual({ consultado: false, motivo: 'sin UUID válido' });
  });

  it('28. sin D1 fail-open', async () => {
    const r = await ejecutarValidarCfdi({} as any, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r.success).toBe(true);
    if (r.success) expect((r.data.uuidPrevio as any).consultado).toBe(false);
  });

  it('28b. D1 lanza fail-open', async () => {
    const db = {
      prepare: () => ({
        bind: () => ({ run: vi.fn().mockRejectedValue(new Error('D1 caída')) }),
      }),
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const r = await ejecutarValidarCfdi({ DB: db } as any, { xml: XML_VALIDO }, CTX, FECHA);
    spy.mockRestore();
    expect(r.success).toBe(true);
    if (r.success) expect((r.data.uuidPrevio as any).consultado).toBe(false);
  });

  it('29. UUID previo no cambia score/estatus/errores/advertencias/reglas', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    const r1 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    const r2 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r1.success && r2.success).toBe(true);
    if (!r1.success || !r2.success) return;
    expect(r1.data.score).toBe(r2.data.score);
    expect(r1.data.estatus).toBe(r2.data.estatus);
    expect(r1.data.errores).toBe(r2.data.errores);
    expect(r1.data.advertencias).toBe(r2.data.advertencias);
    expect(r1.data.reglas).toEqual(r2.data.reglas);
  });

  it('30. respuesta no contiene key1/agente-1/id previo', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    const r1 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    if (!r1.success) throw new Error('la primera revisión debía salir bien');
    const prevId = (r1.data.registro as { id: string | null }).id;
    expect(typeof prevId).toBe('string');
    expect(prevId).toBeTruthy();
    const r2 = await ejecutarValidarCfdi(env, { xml: XML_VALIDO }, CTX, FECHA);
    expect(r2.success).toBe(true);
    if (!r2.success) return;
    const json = JSON.stringify(r2.data);
    expect(json).not.toContain('key1');
    expect(json).not.toContain('agente-1');
    expect(json).not.toContain(prevId);
  });

  it('31. columnas iguales y reglas_falladas incluye NOBANC-01', async () => {
    const { sqlite, db } = d1ConMigracion();
    const env = { DB: db } as any;
    const colsBefore = (
      sqlite.prepare('PRAGMA table_info(cfdi_validaciones)').all() as Array<{ name: string }>
    ).map((c) => c.name);
    const XML_FP01 = XML_VALIDO.replace('FormaPago="03"', 'FormaPago="01"');
    const r = await ejecutarValidarCfdi(env, { xml: XML_FP01 }, CTX, FECHA);
    expect(r.success).toBe(true);
    const colsAfter = (
      sqlite.prepare('PRAGMA table_info(cfdi_validaciones)').all() as Array<{ name: string }>
    ).map((c) => c.name);
    expect(colsAfter).toEqual(colsBefore);
    const reglas = JSON.parse(String(filas(sqlite).slice(-1)[0]!.reglas_falladas));
    expect(reglas).toContainEqual({ codigo: 'NOBANC-01', severidad: 'advertencia' });
  });

  it('32. MOTOR_VALIDADOR_CFDI_VERSION 1.1.0', () => {
    expect(MOTOR_VALIDADOR_CFDI_VERSION).toBe('xml-validador/1.1.0');
  });
});
