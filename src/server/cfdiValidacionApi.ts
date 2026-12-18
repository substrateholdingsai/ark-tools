/**
 * ARK LEDGER — API web del validador de CFDI con registro
 *
 * Decisión de Pavel (2026-12-08): la web de Ledger valida en el servidor y deja
 * el mismo registro que la herramienta MCP `validar_cfdi`, para despachos que no
 * usan Claude. Requiere sesión y pertenencia al despacho.
 *
 *   POST /api/cfdi/validar        { tenant_id, xml }  -> dictamen + registro
 *   GET  /api/cfdi/validaciones   ?tenant_id=&limit=  -> últimos registros del despacho
 *
 * El XML se revisa en memoria y no se guarda ni se escribe en logs.
 */

import type { Env } from '../index';
import { requireTenantMembership, type AuthPrincipal } from './auth';
import { MAX_XML_CFDI_LENGTH, ejecutarValidarCfdi } from './cfdiValidacion';

export const RUTA_VALIDAR = '/api/cfdi/validar';
export const RUTA_VALIDACIONES = '/api/cfdi/validaciones';

/** Margen para el JSON que envuelve al XML. */
const MAX_BODY_BYTES = MAX_XML_CFDI_LENGTH * 4 + 4096;
const LIMITE_LISTA_DEFAULT = 50;
const LIMITE_LISTA_MAX = 200;

function json(body: unknown, corsHeaders: Record<string, string>, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
  });
}

function tenantDe(request: Request, url: URL, body?: Record<string, unknown>): string | null {
  const desdeBody = typeof body?.tenant_id === 'string' ? body.tenant_id.trim() : '';
  const valor =
    desdeBody ||
    url.searchParams.get('tenant_id')?.trim() ||
    request.headers.get('x-tenant-id')?.trim() ||
    '';
  return valor || null;
}

async function validar(
  request: Request,
  env: Env,
  url: URL,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal
): Promise<Response> {
  const declarado = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declarado) && declarado > MAX_BODY_BYTES) {
    return json({ error: 'El archivo es demasiado grande.' }, corsHeaders, 413);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: 'Cuerpo JSON inválido.' }, corsHeaders, 400);
  }

  const tenantId = tenantDe(request, url, body);
  if (!tenantId) return json({ error: 'Parámetro tenant_id requerido.' }, corsHeaders, 400);
  const membership = await requireTenantMembership(env, principal, tenantId);
  if (!membership) return json({ error: 'No tienes acceso a este despacho.' }, corsHeaders, 403);

  const resultado = await ejecutarValidarCfdi(
    env,
    { xml: body.xml },
    { tenantId, keyId: null, agentId: null, origen: 'web', userId: principal.id }
  );
  if (!resultado.success) return json({ error: resultado.error }, corsHeaders, 400);
  return json(resultado.data, corsHeaders);
}

async function listar(
  request: Request,
  env: Env,
  url: URL,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal
): Promise<Response> {
  const tenantId = tenantDe(request, url);
  if (!tenantId) return json({ error: 'Parámetro tenant_id requerido.' }, corsHeaders, 400);
  const membership = await requireTenantMembership(env, principal, tenantId);
  if (!membership) return json({ error: 'No tienes acceso a este despacho.' }, corsHeaders, 403);

  const db = env.DB ?? env.ARK_TOOLS_DB;
  if (!db) return json({ error: 'Base de datos no disponible.' }, corsHeaders, 503);

  const pedido = Number(url.searchParams.get('limit') ?? LIMITE_LISTA_DEFAULT);
  const limite =
    Number.isFinite(pedido) && pedido > 0
      ? Math.min(Math.floor(pedido), LIMITE_LISTA_MAX)
      : LIMITE_LISTA_DEFAULT;

  try {
    const { results } = await db
      .prepare(
        `SELECT id, created_at, origen, xml_sha256, cfdi_uuid, cfdi_version, tipo_comprobante,
                rfc_emisor_mask, rfc_receptor_mask, total_centavos, moneda, estatus, score,
                errores, advertencias, reglas_falladas, motor_version
         FROM cfdi_validaciones
         WHERE tenant_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .bind(tenantId, limite)
      .all<Record<string, unknown>>();
    const validaciones = (results ?? []).map((fila) => {
      let reglas: unknown = [];
      try {
        reglas = JSON.parse(String(fila.reglas_falladas ?? '[]'));
      } catch {
        reglas = [];
      }
      return { ...fila, reglas_falladas: reglas };
    });
    return json({ tenant_id: tenantId, validaciones }, corsHeaders);
  } catch {
    return json({ error: 'No se pudieron leer las validaciones.' }, corsHeaders, 500);
  }
}

/** Devuelve null si la ruta no es de este módulo. */
export async function handleCfdiValidacionApiRequest(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null
): Promise<Response | null> {
  const url = new URL(request.url);
  const esValidar = url.pathname === RUTA_VALIDAR;
  const esLista = url.pathname === RUTA_VALIDACIONES;
  if (!esValidar && !esLista) return null;

  if (!principal) return json({ error: 'Autenticación requerida.' }, corsHeaders, 401);

  if (esValidar) {
    if (request.method !== 'POST') return json({ error: 'Method Not Allowed' }, corsHeaders, 405);
    return validar(request, env, url, corsHeaders, principal);
  }
  if (request.method !== 'GET') return json({ error: 'Method Not Allowed' }, corsHeaders, 405);
  return listar(request, env, url, corsHeaders, principal);
}
