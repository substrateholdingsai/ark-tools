/**
 * Utilidades de prueba para cfdi_validaciones: facturas ficticias y una D1 real
 * sobre SQLite en memoria (node:sqlite) con las migraciones 0021 y 0023.
 * Solo la importan pruebas.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';

// Vite 5 no reconoce `node:sqlite` como módulo nativo; se carga en tiempo de ejecución.
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as {
  DatabaseSync: typeof DatabaseSyncType;
};

export type { DatabaseSyncType };

const MIGRACIONES = ['0021_cfdi_validaciones.sql', '0023_cfdi_validaciones_origen.sql'];

// Datos ficticios (RFC de prueba del SAT).
export const XML_VALIDO = `<?xml version="1.0" encoding="utf-8"?>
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
export const XML_DESCUADRADO = XML_VALIDO.replace('Total="11600.00"', 'Total="15000.00"');

/** D1 real sobre SQLite en memoria con las migraciones de cfdi_validaciones aplicadas. */
export function d1ConMigracion() {
  const sqlite = new DatabaseSync(':memory:');
  for (const m of MIGRACIONES) {
    sqlite.exec(readFileSync(join(__dirname, '../../migrations', m), 'utf8'));
  }
  const db = {
    prepare(sql: string) {
      const ejecutar = (params: unknown[]) => ({
        async run() {
          const r = sqlite.prepare(sql).run(...(params as never[]));
          return { success: true, meta: { changes: Number(r.changes) } };
        },
        async all() {
          return { results: sqlite.prepare(sql).all(...(params as never[])) };
        },
        async first() {
          return sqlite.prepare(sql).get(...(params as never[])) ?? null;
        },
      });
      return { ...ejecutar([]), bind: (...params: unknown[]) => ejecutar(params) };
    },
  };
  return { sqlite, db: db as unknown as D1Database };
}

export function filas(sqlite: DatabaseSyncType) {
  return sqlite.prepare('SELECT * FROM cfdi_validaciones').all() as Array<Record<string, unknown>>;
}
