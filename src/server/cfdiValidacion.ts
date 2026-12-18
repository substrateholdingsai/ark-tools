/**
 * ARK LEDGER — Herramienta MCP `validar_cfdi`
 *
 * El contador adjunta el XML de su factura en Claude; Claude llama a esta
 * herramienta por MCP con el texto del XML. El Worker:
 *   1. Revisa el XML con el mismo motor de la herramienta web
 *      (`src/tools/xml-validador/lib/validadorCFDI.ts`), en memoria.
 *   2. Guarda en `cfdi_validaciones` la huella y el resultado (migración 0021).
 *      Nunca guarda el XML ni nombres (decisión de Pavel, 2026-12-08).
 *   3. Devuelve el dictamen con sus límites.
 *
 * Es una herramienta solo de MCP: no está en AI_TOOLS_CATALOG, así que Noah
 * (Workers AI) no la recibe.
 */

import type { Env } from '../index';
import type { AiToolFunction } from './ai/types';
import { makeMcpToolError, type McpToolError } from './ai/mcpErrors';
import { validarCFDI } from '../tools/xml-validador/lib/validadorCFDI';
import type { DictamenCFDI } from '../tools/xml-validador/types';

export const VALIDAR_CFDI_TOOL_NAME = 'validar_cfdi';

/**
 * Versión del motor que queda en cada registro. Súbela cuando cambien las
 * reglas de `validadorCFDI.ts`, para saber con qué reglas se revisó cada factura.
 */
export const MOTOR_VALIDADOR_CFDI_VERSION = 'xml-validador/1.1.0';

/** Tope del texto XML aceptado (caracteres). Un CFDI típico pesa < 100 KB. */
export const MAX_XML_CFDI_LENGTH = 2_000_000;

export const LIMITES_VALIDAR_CFDI = [
  'Revisión de formato y consistencia del XML (estructura, timbre, datos fiscales, aritmética y moneda) con reglas internas de ARK LEDGER.',
  'No consulta al SAT: no confirma si el CFDI está vigente o cancelado.',
  'No verifica el sello digital ni el certificado del emisor o del SAT.',
  'No es una validación del SAT ni un dictamen; la decisión final corresponde al contador.',
  'Solo XML (CFDI 4.0 y 3.3); un PDF no es la factura.',
  'No cruza el RFC del emisor con la lista 69-B del SAT.',
  'El aviso de UUID repetido solo compara contra las revisiones guardadas de tu despacho en el último año; no consulta al SAT.',
] as const;

export const AVISO_REGISTRO_CFDI =
  'Se guarda un registro de trazabilidad con la huella SHA-256 del texto XML recibido, el UUID, los RFC enmascarados, el total, el resultado y la versión del motor. El XML y los nombres no se guardan.';

export const VALIDAR_CFDI_TOOL: AiToolFunction = {
  name: VALIDAR_CFDI_TOOL_NAME,
  description:
    'Revisa el XML de una factura CFDI 4.0 o 3.3: estructura, timbre fiscal (UUID), RFC, régimen, código postal, uso de CFDI, método y forma de pago, cuadratura de subtotal, impuestos y total, y moneda. También advierte pagos en efectivo mayores a $2,000 e IVA no trasladado por separado, y avisa si el UUID ya se revisó antes en el despacho. Úsalo cuando el contador adjunte el XML de una factura y pida revisarla o validarla: pasa el contenido completo del archivo XML, sin modificarlo, en el campo xml. No lo uses con un PDF ni con un resumen de la factura. No consulta al SAT (no sabe si está vigente o cancelada) ni verifica el sello digital. Cada llamada deja un registro de trazabilidad con la huella SHA-256 del XML, el UUID, los RFC enmascarados, el total y el resultado; el XML y los nombres no se guardan. El resultado es una revisión de formato y consistencia, NO es una validación del SAT ni un dictamen; la decisión final corresponde al profesional.',
  parameters: {
    type: 'object',
    properties: {
      xml: {
        type: 'string',
        description:
          'Contenido completo del archivo XML del CFDI, tal cual, empezando por <?xml o <cfdi:Comprobante.',
        maxLength: MAX_XML_CFDI_LENGTH,
      },
    },
    required: ['xml'],
    additionalProperties: false,
  },
  annotations: { readOnly: false, idempotent: false, destructive: false, openWorld: false },
};

export interface ContextoValidacion {
  tenantId: string;
  keyId: string | null;
  agentId: string | null;
  /** 'mcp' (default) o 'web'. */
  origen?: 'mcp' | 'web';
  /** Usuario con sesión (solo origen web). */
  userId?: string | null;
}

export type ResultadoValidarCfdi =
  | { success: true; data: Record<string, unknown> }
  | { success: false; error: string; mcpError: McpToolError };

/** Deja los 3 primeros y los 3 últimos caracteres: EKU9003173C9 -> EKU******3C9. */
export function enmascararRfc(rfc: string): string | null {
  const limpio = (rfc || '').trim().toUpperCase();
  if (!/^[A-ZÑ&0-9]{12,13}$/.test(limpio)) return null;
  return `${limpio.slice(0, 3)}${'*'.repeat(limpio.length - 6)}${limpio.slice(-3)}`;
}

export async function sha256Hex(texto: string): Promise<{ hex: string; bytes: number }> {
  const datos = new TextEncoder().encode(texto);
  const digest = await crypto.subtle.digest('SHA-256', datos);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return { hex, bytes: datos.byteLength };
}

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

function reglasFalladas(dictamen: DictamenCFDI): Array<{ codigo: string; severidad: string }> {
  return dictamen.reglas
    .filter((r) => r.severidad !== 'exito')
    .map((r) => ({ codigo: r.codigo, severidad: r.severidad }));
}

function getD1(env: Env): D1Database | undefined {
  return env.DB ?? env.ARK_TOOLS_DB;
}

async function guardarRegistro(
  env: Env,
  ctx: ContextoValidacion,
  huella: { hex: string; bytes: number },
  dictamen: DictamenCFDI,
  ahora: Date
): Promise<{ guardado: boolean; id: string | null }> {
  const db = getD1(env);
  if (!db) return { guardado: false, id: null };

  const id = crypto.randomUUID();
  const uuid = UUID_REGEX.test(dictamen.uuid) ? dictamen.uuid.toUpperCase() : null;
  const totalCentavos = Number.isFinite(dictamen.total) ? Math.round(dictamen.total * 100) : null;
  try {
    await db
      .prepare(
        `INSERT INTO cfdi_validaciones (id, created_at, tenant_id, key_id, agent_id, xml_sha256, xml_bytes, cfdi_uuid, cfdi_version, tipo_comprobante, rfc_emisor_mask, rfc_receptor_mask, total_centavos, moneda, estatus, score, errores, advertencias, reglas_falladas, motor_version, origen, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        ahora.toISOString(),
        ctx.tenantId,
        ctx.keyId,
        ctx.agentId,
        huella.hex,
        huella.bytes,
        uuid,
        dictamen.version === 'N/A' ? null : dictamen.version,
        dictamen.tipoComprobante === 'N/A' ? null : dictamen.tipoComprobante,
        enmascararRfc(dictamen.rfcEmisor),
        enmascararRfc(dictamen.rfcReceptor),
        totalCentavos,
        dictamen.moneda || null,
        dictamen.estatusGeneral,
        Math.max(0, Math.min(100, Math.round(dictamen.score))),
        dictamen.erroresCount,
        dictamen.advertenciasCount,
        JSON.stringify(reglasFalladas(dictamen)),
        MOTOR_VALIDADOR_CFDI_VERSION,
        ctx.origen ?? 'mcp',
        ctx.userId ?? null
      )
      .run();
    return { guardado: true, id };
  } catch {
    // eslint-disable-next-line no-console
    console.error('[validar_cfdi] no se pudo guardar el registro de trazabilidad');
    return { guardado: false, id: null };
  }
}

export async function consultarUuidPrevio(
  env: Env,
  tenantId: string,
  uuid: string,
  xmlSha256: string
): Promise<{
  consultado: boolean;
  motivo?: string;
  revisionesPrevias?: number;
  mismoXml?: number;
  xmlDistinto?: number;
  primeraRevision?: string | null;
}> {
  if (!UUID_REGEX.test(uuid)) {
    return { consultado: false, motivo: 'sin UUID válido' };
  }
  const db = getD1(env);
  if (!db) {
    return { consultado: false, motivo: 'sin base de datos' };
  }
  const uuidUpper = uuid.toUpperCase();
  try {
    const row = (await db
      .prepare(
        'SELECT COUNT(*) AS n, SUM(CASE WHEN xml_sha256 = ? THEN 1 ELSE 0 END) AS mismo, MIN(created_at) AS primera FROM cfdi_validaciones WHERE tenant_id = ? AND cfdi_uuid = ?'
      )
      .bind(xmlSha256, tenantId, uuidUpper)
      .first()) as { n: number; mismo: number | null; primera: string | null } | null;
    const n = Number(row?.n ?? 0);
    const mismo = Number(row?.mismo ?? 0);
    const primera = row?.primera ?? null;
    return {
      consultado: true,
      revisionesPrevias: n,
      mismoXml: mismo,
      xmlDistinto: n - mismo,
      primeraRevision: primera,
    };
  } catch {
    // eslint-disable-next-line no-console
    console.error('[validar_cfdi] no se pudo consultar UUID previo');
    return { consultado: false, motivo: 'error de consulta' };
  }
}

export async function ejecutarValidarCfdi(
  env: Env,
  args: Record<string, unknown>,
  ctx: ContextoValidacion,
  ahora: Date = new Date()
): Promise<ResultadoValidarCfdi> {
  const xml = args.xml;
  if (typeof xml !== 'string' || xml.trim() === '') {
    const error = 'El campo xml está vacío.';
    return { success: false, error, mcpError: makeMcpToolError('VALIDATION_ERROR', error, 'xml') };
  }
  if (xml.length > MAX_XML_CFDI_LENGTH) {
    const error = `El campo xml excede ${MAX_XML_CFDI_LENGTH} caracteres.`;
    return { success: false, error, mcpError: makeMcpToolError('VALIDATION_ERROR', error, 'xml') };
  }

  const huella = await sha256Hex(xml);
  const dictamen = validarCFDI(xml, 'factura.xml');
  const uuidPrevio = await consultarUuidPrevio(env, ctx.tenantId, dictamen.uuid, huella.hex);
  const registro = await guardarRegistro(env, ctx, huella, dictamen, ahora);

  const avisos: string[] = [];
  if (uuidPrevio.consultado) {
    const distinto = uuidPrevio.xmlDistinto ?? 0;
    const mismo = uuidPrevio.mismoXml ?? 0;
    if (distinto > 0) {
      avisos.push(
        `Este UUID ya se revisó en tu despacho con un XML distinto (${distinto} vez${distinto === 1 ? '' : 'es'}, primera: ${uuidPrevio.primeraRevision}). Puede ser una factura alterada o un XML distinto con UUID repetido: compáralo contra el XML descargado del SAT.`
      );
    } else if (mismo > 0) {
      avisos.push(
        `Este UUID ya se revisó en tu despacho con el mismo XML (${mismo} vez${mismo === 1 ? '' : 'es'}, primera: ${uuidPrevio.primeraRevision}). Puede ser una factura que ya se registró.`
      );
    }
  }

  return {
    success: true,
    data: {
      tool: VALIDAR_CFDI_TOOL_NAME,
      estatus: dictamen.estatusGeneral,
      score: dictamen.score,
      errores: dictamen.erroresCount,
      advertencias: dictamen.advertenciasCount,
      cfdi: {
        uuid: dictamen.uuid,
        version: dictamen.version,
        tipoComprobante: dictamen.tipoComprobante,
        fecha: dictamen.fecha,
        rfcEmisor: dictamen.rfcEmisor,
        nombreEmisor: dictamen.nombreEmisor,
        rfcReceptor: dictamen.rfcReceptor,
        nombreReceptor: dictamen.nombreReceptor,
        subtotal: dictamen.subtotal,
        total: dictamen.total,
        moneda: dictamen.moneda,
      },
      reglas: dictamen.reglas,
      uuidPrevio,
      avisos,
      huella: { algoritmo: 'SHA-256', xmlSha256: huella.hex, bytes: huella.bytes },
      registro: {
        guardado: registro.guardado,
        id: registro.id,
        fecha: ahora.toISOString(),
        aviso: registro.guardado
          ? AVISO_REGISTRO_CFDI
          : 'No se pudo guardar el registro de trazabilidad de esta revisión; el resultado sí es válido. Avisa a soporte si necesitas el registro.',
      },
      motorVersion: MOTOR_VALIDADOR_CFDI_VERSION,
      avisoAlcance: dictamen.avisoAlcance,
      limites: [...LIMITES_VALIDAR_CFDI],
    },
  };
}

/** Retención decidida por Pavel (2026-12-08): un año desde la fecha de cada registro. */
export const RETENCION_CFDI_VALIDACIONES_ANIOS = 1;

/** Fecha de corte: misma fecha y hora, un año antes (respeta años bisiestos). */
export function corteRetencionCfdi(ahora: Date): string {
  const corte = new Date(ahora.getTime());
  corte.setUTCFullYear(corte.getUTCFullYear() - RETENCION_CFDI_VALIDACIONES_ANIOS);
  return corte.toISOString();
}

/** Borra registros con más de un año. Lo llama el cron horario. Nunca lanza. */
export async function limpiarValidacionesCfdiVencidas(
  env: Env,
  ahora: Date = new Date()
): Promise<number> {
  const db = getD1(env);
  if (!db) return 0;
  try {
    const result = await db
      .prepare('DELETE FROM cfdi_validaciones WHERE created_at < ?')
      .bind(corteRetencionCfdi(ahora))
      .run();
    return result.meta?.changes ?? 0;
  } catch {
    // Tabla ausente (migración 0021 no aplicada) u otro error de D1: no romper el cron.
    return 0;
  }
}
