import type { Env } from '../index';
import { timingSafeEqual } from './timingSafeEqual';
import { MCP_FIRST_RELEASE_TOOL_NAMES } from './mcpFirstReleaseTools';

export const MCP_TOOL_SCOPE_SET = new Set<string>(MCP_FIRST_RELEASE_TOOL_NAMES);

export interface ParsedApiKey {
  keyId: string;
  secreto: string;
}

export interface ApiKeyError {
  status: number;
  message: string;
}

export interface ApiKeyData {
  keyId: string;
  tenantId: string;
  agentId: string;
  scopes: string[];
}

type ParseResult = ParsedApiKey | ApiKeyError;
type VerifyResult = ApiKeyData | Response;

function jsonError(
  message: string,
  status: number,
  corsHeaders: Record<string, string> = {}
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ...corsHeaders,
  });
  return Response.json({ error: message }, { status, headers });
}

// TAREA 1
export function parseApiKey(authHeader: string | null): ParseResult {
  if (!authHeader) {
    return { status: 401, message: 'Falta cabecera Authorization.' };
  }

  const bearer = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!bearer || !bearer[1]) {
    return { status: 401, message: 'Formato de token inválido.' };
  }

  const token = bearer[1].trim();

  const prefix = 'ark_live_';
  if (token.slice(0, prefix.length).toLowerCase() !== prefix) {
    return { status: 401, message: 'Token mal formado.' };
  }

  const rest = token.slice(prefix.length);
  const underscoreIndex = rest.indexOf('_');
  if (underscoreIndex <= 0) {
    return { status: 401, message: 'Token mal formado.' };
  }

  const keyId = rest.slice(0, underscoreIndex);
  const secreto = rest.slice(underscoreIndex + 1);

  if (!keyId || !secreto) {
    return { status: 401, message: 'Token mal formado.' };
  }

  return { keyId, secreto };
}

// TAREA 2
export async function verifyApiKey(
  env: Env,
  authHeader: string | null,
  requiredScope?: string,
  corsHeaders: Record<string, string> = {}
): Promise<VerifyResult> {
  if (requiredScope !== undefined && !MCP_TOOL_SCOPE_SET.has(requiredScope)) {
    return jsonError('Scope no válido.', 400, corsHeaders);
  }

  const parsed = parseApiKey(authHeader);
  if ('status' in parsed) {
    return jsonError(parsed.message, parsed.status, corsHeaders);
  }

  const { keyId, secreto } = parsed;

  if (!env.ARK_TOOLS_DB) {
    return jsonError('Base de datos no configurada.', 503, corsHeaders);
  }

  const environment = env.ENVIRONMENT || 'development';
  const dbEnvironment = environment === 'production' ? 'production' : 'local';

  const row = await env.ARK_TOOLS_DB.prepare(
    `SELECT key_id, tenant_id, agent_id, secret_hash, scopes, status, expires_at, last_used_at
     FROM mcp_keys
     WHERE key_id = ? AND environment = ?
     LIMIT 1`
  )
    .bind(keyId, dbEnvironment)
    .first<any>();

  if (!row) {
    return jsonError('Credenciales inválidas.', 401, corsHeaders);
  }

  if (row.status !== 'active') {
    return jsonError('Credenciales inválidas.', 401, corsHeaders);
  }

  // Expiración de la llave. Un expires_at que no se puede parsear se rechaza (fail-closed).
  if (row.expires_at) {
    const expiresMs = Date.parse(String(row.expires_at));
    if (!Number.isFinite(expiresMs)) {
      return jsonError('Credenciales inválidas.', 401, corsHeaders);
    }
    if (Date.now() > expiresMs) {
      return jsonError('Credenciales inválidas.', 401, corsHeaders);
    }
  }

  const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secreto));
  const secretHashHex = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');

  if (!timingSafeEqual(secretHashHex, String(row.secret_hash))) {
    return jsonError('Credenciales inválidas.', 401, corsHeaders);
  }

  let scopes: string[];
  try {
    scopes = JSON.parse(String(row.scopes));
  } catch {
    return jsonError('Credenciales inválidas.', 401, corsHeaders);
  }

  if (requiredScope !== undefined && (!Array.isArray(scopes) || !scopes.includes(requiredScope))) {
    return jsonError('No tienes acceso a esta herramienta.', 403, corsHeaders);
  }

  // Verificar que el tenant existe y está activo. Si la columna status no existe
  // (migración no aplicada) o D1 falla, se rechaza (fail-closed).
  let tenantRow: any = null;
  try {
    tenantRow = await env.ARK_TOOLS_DB.prepare(`SELECT status FROM tenants WHERE id = ? LIMIT 1`)
      .bind(row.tenant_id)
      .first<any>();
  } catch {
    return jsonError('No tienes acceso a este despacho.', 403, corsHeaders);
  }

  if (!tenantRow) {
    return jsonError('No tienes acceso a este despacho.', 403, corsHeaders);
  }

  if (
    tenantRow.status !== undefined &&
    tenantRow.status !== null &&
    tenantRow.status !== 'active'
  ) {
    return jsonError('No tienes acceso a este despacho.', 403, corsHeaders);
  }

  // Si la migración no se aplicó, la columna status puede no existir; la consulta
  // anterior habría fallado y caído en el catch (fail-closed). Si por alguna razón
  // status es undefined/null, rechazar también.
  if (tenantRow.status === undefined || tenantRow.status === null) {
    return jsonError('No tienes acceso a este despacho.', 403, corsHeaders);
  }

  const now = new Date().toISOString();
  const lastUsed = row.last_used_at ? new Date(String(row.last_used_at)).getTime() : 0;
  if (Date.now() - lastUsed > 10 * 60 * 1000) {
    try {
      await env.ARK_TOOLS_DB.prepare(
        `UPDATE mcp_keys SET last_used_at = ? WHERE key_id = ? AND (last_used_at IS NULL OR last_used_at < ?)`
      )
        .bind(now, keyId, now)
        .run();
    } catch (err) {
      console.error('[mcp_key_auth] falló la actualización de last_used_at:', err);
    }
  }

  return {
    keyId: row.key_id,
    tenantId: row.tenant_id,
    agentId: row.agent_id,
    scopes,
  };
}

export { verifyApiKey as authenticateMcpKey };
