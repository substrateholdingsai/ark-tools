#!/usr/bin/env tsx

/* eslint-disable @typescript-eslint/no-explicit-any */

import { execFileSync } from 'child_process';
import { createRequire } from 'module';
import path from 'path';
import { pathToFileURL } from 'url';

// ============================================================================
// Tipos de base de datos D1 (compatibles con Cloudflare Workers D1Database)
// ============================================================================

interface D1Statement {
  bind(...params: unknown[]): D1Statement;
  run(): Promise<{ meta: { changes: number } }>;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<{ results: T[] }>;
}

interface DbLike {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<{ results: Array<{ meta: { changes: number } }> }>;
}

// ============================================================================
// Implementación de DbLike sobre D1 remoto (wrangler d1 execute --remote)
// ============================================================================

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'boolean') return value ? '1' : '0';
  if (typeof value === 'number') return String(value);
  const s = String(value);
  return `'${s.replace(/'/g, "''")}'`;
}

function interpolate(sql: string, params: unknown[]): string {
  let i = 0;
  return sql.replace(/\?/g, () => sqlLiteral(params[i++]));
}

/**
 * Cómo invocar wrangler sin shell en cualquier sistema operativo.
 * En Windows, execFileSync('wrangler') no encuentra wrangler.cmd (sin shell no
 * se resuelve la extensión .cmd). Por eso se ejecuta el bin JS de wrangler con
 * el mismo node que corre este script: sigue sin shell y sin escape de cmd.exe.
 */
export function wranglerInvocation(args: string[]): [string, string[]] {
  const require = createRequire(import.meta.url);
  const pkgPath = require.resolve('wrangler/package.json');
  const pkg = require('wrangler/package.json') as { bin: Record<string, string> };
  const wranglerBin = path.join(path.dirname(pkgPath), pkg.bin.wrangler);
  return [process.execPath, [wranglerBin, ...args]];
}

// Executor inyectable para pruebas. Por defecto usa execFileSync real.
export const d1Executor = {
  execute: (
    cmd: string,
    args: string[],
    options: { encoding?: string; maxBuffer?: number }
  ): Buffer | string => {
    if (cmd === 'wrangler') {
      const [node, nodeArgs] = wranglerInvocation(args);
      return execFileSync(node, nodeArgs, options as any);
    }
    return execFileSync(cmd, args, options as any);
  },
};

function d1RawExecute(sql: string): any {
  // Colapsar espacios en blanco (incluidos saltos de línea) para que el SQL viaje en una línea
  const normalizedSql = sql.replace(/\s+/g, ' ').trim();
  // execFileSync con arreglo de argumentos: sin shell, sin escape de cmd.exe.
  // d1Executor puede ser sobrescrito en pruebas para evitar llamar a wrangler real.
  const output = d1Executor.execute(
    'wrangler',
    ['d1', 'execute', 'ark_tools_db', '--remote', '--command', normalizedSql],
    { encoding: 'utf8', maxBuffer: 100 * 1024 * 1024 }
  );
  // Extraer el bloque JSON robusto: buscar la primera '[' y la última ']' que cierren un JSON válido
  const firstBracket = output.indexOf('[');
  if (firstBracket === -1) throw new Error(`No JSON en la salida de wrangler:\n${output}`);
  let parsed: any = null;
  for (let i = firstBracket; i < output.length; i++) {
    if (output[i] !== '[') continue;
    let depth = 0;
    let end = -1;
    for (let j = i; j < output.length; j++) {
      if (output[j] === '[') depth++;
      else if (output[j] === ']') {
        depth--;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    if (end === -1) continue;
    try {
      parsed = JSON.parse(output.slice(i, end + 1));
      break;
    } catch {
      /* intentar siguiente '[' */
    }
  }
  if (!parsed) throw new Error(`No se pudo parsear JSON de wrangler:\n${output}`);
  return parsed[0];
}

export class RemoteStatement implements D1Statement {
  sql: string;
  private bound = false;

  constructor(sql: string) {
    this.sql = sql;
  }

  bind(...params: unknown[]): D1Statement {
    this.sql = interpolate(this.sql, params);
    this.bound = true;
    return this;
  }

  async run(): Promise<{ meta: { changes: number } }> {
    const result = d1RawExecute(this.sql);
    return { meta: { changes: result?.meta?.changes ?? 0 } };
  }

  async first<T = unknown>(): Promise<T | null> {
    const result = d1RawExecute(this.sql);
    const rows = result?.results ?? [];
    return rows.length > 0 ? (rows[0] as T) : null;
  }

  async all<T = unknown>(): Promise<{ results: T[] }> {
    const result = d1RawExecute(this.sql);
    return { results: result?.results ?? [] };
  }
}

export class RemoteDb implements DbLike {
  prepare(sql: string): D1Statement {
    return new RemoteStatement(sql);
  }

  async batch(
    _statements: D1Statement[]
  ): Promise<{ results: Array<{ meta: { changes: number } }> }> {
    throw new Error(
      'Operaciones atómicas (rotate/deactivate) no soportadas en modo remoto: RemoteDb.batch no usa transacciones D1. Use MockD1Database para pruebas.'
    );
  }
}

// ============================================================================
// Constantes
// ============================================================================

export const MCP_TOOL_SCOPES: readonly string[] = [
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
  'calc_comision_clip',
  'consultar_guia_sat_imss',
  'consultar_mapa_activos_virtuales',
] as const;

export const MCP_TOOL_SCOPE_SET = new Set<string>(MCP_TOOL_SCOPES);

const TENANT_ID_REGEX = /^[a-z0-9_-]{3,64}$/;
const AGENT_ID_REGEX = /^[a-z0-9-]{3,32}$/;
const KEY_ID_REGEX = /^[a-zA-Z0-9]+$/;

const DEFAULT_EXPIRES_DAYS = 365;

// ============================================================================
// Utilidades criptográficas
// ============================================================================

function base64urlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateKeyId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

function generateSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64urlEncode(bytes);
}

export async function hashSecret(secret: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// ============================================================================
// Validaciones
// ============================================================================

export function validateTenantId(value: string): void {
  if (!TENANT_ID_REGEX.test(value)) {
    throw new Error(
      'tenant_id debe tener 3-64 caracteres: minúsculas, números, guiones y guiones bajos únicamente.'
    );
  }
}

export function validateAgentId(value: string): void {
  if (!AGENT_ID_REGEX.test(value)) {
    throw new Error(
      'agent_id debe tener 3-32 caracteres: minúsculas, números y guiones únicamente.'
    );
  }
}

export function validateScopes(scopes: string[]): void {
  for (const scope of scopes) {
    if (!MCP_TOOL_SCOPE_SET.has(scope)) {
      throw new Error(`Scope no válido: "${scope}".`);
    }
  }
}

export function validateEnvironment(env: string): void {
  if (env !== 'local' && env !== 'production') {
    throw new Error('El entorno debe ser "local" o "production".');
  }
}

export function validateKeyId(keyId: string): void {
  if (!KEY_ID_REGEX.test(keyId)) {
    throw new Error('key_id debe ser alfanumérico (sin guiones bajos ni caracteres especiales).');
  }
}

export function validateOperator(value: string): void {
  if (!/^[A-Za-z0-9 _.@-]{1,64}$/.test(value)) {
    throw new Error(
      'operador debe tener 1-64 caracteres: letras, números, espacios, punto, guion bajo, arroba o guion únicamente.'
    );
  }
}

// ============================================================================
// Eventos de auditoría administrativa
// ============================================================================

async function logAdminEvent(
  db: DbLike,
  action: 'mcp:emit' | 'mcp:rotate' | 'mcp:revoke' | 'mcp:deactivate',
  keyId: string | null,
  tenantId: string | null,
  agentId: string | null,
  operator: string
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO mcp_audit_log (timestamp, key_id, tenant_id, agent_id, tool, status, duration_ms, operator)
       VALUES (?, ?, ?, ?, ?, 'ok', NULL, ?)`
    )
    .bind(
      new Date().toISOString(),
      keyId ?? null,
      tenantId ?? null,
      agentId ?? null,
      action,
      operator
    )
    .run();
}

// ============================================================================
// Comando: emit
// ============================================================================

export interface EmitArgs {
  tenant: string;
  agent: string;
  scopes: string[];
  env: string;
  createdBy: string;
  expiresAt?: string;
}

export async function emitKey(db: DbLike, args: EmitArgs): Promise<string> {
  validateTenantId(args.tenant);
  validateAgentId(args.agent);
  validateScopes(args.scopes);
  validateEnvironment(args.env);

  const keyId = generateKeyId();
  validateKeyId(keyId);

  const secreto = generateSecret();
  const secretHash = await hashSecret(secreto);
  const now = new Date().toISOString();
  const expiresAt = args.expiresAt
    ? new Date(args.expiresAt).toISOString()
    : new Date(Date.now() + DEFAULT_EXPIRES_DAYS * 24 * 60 * 60 * 1000).toISOString();

  await db
    .prepare(
      `INSERT INTO mcp_keys (key_id, tenant_id, agent_id, secret_hash, scopes, environment, status, created_at, expires_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`
    )
    .bind(
      keyId,
      args.tenant,
      args.agent,
      secretHash,
      JSON.stringify(args.scopes),
      args.env,
      now,
      expiresAt,
      args.createdBy
    )
    .run();

  await logAdminEvent(db, 'mcp:emit', keyId, args.tenant, args.agent, args.createdBy);

  const token = `ark_live_${keyId}_${secreto}`;
  console.log('═'.repeat(70));
  console.log('NUEVA LLAVE MCP EMITIDA');
  console.log('═'.repeat(70));
  console.log(`Token: ${token}`);
  console.log('└─► Este secreto se muestra ÚNICAMENTE una vez. Guárdelo de forma segura.');
  console.log(`key_id: ${keyId}`);
  console.log(`tenant_id: ${args.tenant}`);
  console.log(`agent_id: ${args.agent}`);
  console.log(`environment: ${args.env}`);
  console.log(`expires_at: ${expiresAt}`);
  console.log('═'.repeat(70));

  return token;
}

// ============================================================================
// Comando: rotate
// ============================================================================

export interface RotateArgs {
  keyId: string;
  createdBy: string;
}

export async function rotateKey(db: DbLike, args: RotateArgs): Promise<string> {
  validateKeyId(args.keyId);

  const existing = await db
    .prepare(
      `SELECT key_id, tenant_id, agent_id, secret_hash, scopes, environment, status, created_at, expires_at, rotated_from, created_by
       FROM mcp_keys WHERE key_id = ?`
    )
    .bind(args.keyId)
    .first<any>();

  if (!existing) {
    throw new Error(`Llave no encontrada: ${args.keyId}`);
  }

  if (existing.status === 'revoked') {
    throw new Error(`La llave ${args.keyId} ya está revocada.`);
  }

  const newKeyId = generateKeyId();
  validateKeyId(newKeyId);

  const nuevoSecreto = generateSecret();
  const newSecretHash = await hashSecret(nuevoSecreto);
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + DEFAULT_EXPIRES_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // 1 + 2. Insertar la nueva llave y revocar la anterior en una transacción atómica.
  const insertStmt = db
    .prepare(
      `INSERT INTO mcp_keys (key_id, tenant_id, agent_id, secret_hash, scopes, environment, status, created_at, expires_at, rotated_from, created_by)
       VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`
    )
    .bind(
      newKeyId,
      existing.tenant_id,
      existing.agent_id,
      newSecretHash,
      existing.scopes,
      existing.environment,
      now,
      expiresAt,
      args.keyId,
      args.createdBy
    );

  const revokeStmt = db
    .prepare(`UPDATE mcp_keys SET status = 'revoked' WHERE key_id = ?`)
    .bind(args.keyId);

  const results = await db.batch([insertStmt, revokeStmt]);
  const [insertResult, revokeResult] = results.results;
  if ((insertResult?.meta?.changes ?? 0) < 1 || (revokeResult?.meta?.changes ?? 0) < 1) {
    throw new Error(`Fallo en la rotación atómica de la llave ${args.keyId}.`);
  }

  // 3. Registrar eventos de auditoría
  await logAdminEvent(
    db,
    'mcp:rotate',
    newKeyId,
    existing.tenant_id,
    existing.agent_id,
    args.createdBy
  );
  await logAdminEvent(
    db,
    'mcp:revoke',
    args.keyId,
    existing.tenant_id,
    existing.agent_id,
    args.createdBy
  );

  const token = `ark_live_${newKeyId}_${nuevoSecreto}`;
  console.log('═'.repeat(70));
  console.log('LLAVE ROTADA');
  console.log('═'.repeat(70));
  console.log(`Nuevo token: ${token}`);
  console.log('└─► Este secreto se muestra ÚNICAMENTE una vez. Guárdelo de forma segura.');
  console.log(`key_id: ${newKeyId}`);
  console.log(`rotated_from: ${args.keyId}`);
  console.log(`tenant_id: ${existing.tenant_id}`);
  console.log(`agent_id: ${existing.agent_id}`);
  console.log(`environment: ${existing.environment}`);
  console.log(`expires_at: ${expiresAt}`);
  console.log(`Llave anterior revocada: ${args.keyId}`);
  console.log('═'.repeat(70));

  return token;
}

// ============================================================================
// Comando: revoke
// ============================================================================

export interface RevokeArgs {
  keyId: string;
  createdBy: string;
}

export async function revokeKey(db: DbLike, args: RevokeArgs): Promise<void> {
  validateKeyId(args.keyId);

  const existing = await db
    .prepare(`SELECT key_id, tenant_id, agent_id, status FROM mcp_keys WHERE key_id = ?`)
    .bind(args.keyId)
    .first<any>();

  if (!existing) {
    throw new Error(`Llave no encontrada: ${args.keyId}`);
  }

  if (existing.status === 'revoked') {
    throw new Error(`La llave ${args.keyId} ya está revocada.`);
  }

  await db
    .prepare(`UPDATE mcp_keys SET status = 'revoked' WHERE key_id = ?`)
    .bind(args.keyId)
    .run();

  await logAdminEvent(
    db,
    'mcp:revoke',
    args.keyId,
    existing.tenant_id,
    existing.agent_id,
    args.createdBy
  );

  console.log(`Llave revocada: ${args.keyId}`);
  console.log(`tenant_id: ${existing.tenant_id}`);
  console.log(`agent_id: ${existing.agent_id}`);
}

// ============================================================================
// Comando: deactivate (baja de tenant)
// ============================================================================

export interface DeactivateArgs {
  tenant: string;
  operator: string;
}

export async function deactivateTenant(db: DbLike, args: DeactivateArgs): Promise<void> {
  validateTenantId(args.tenant);

  const now = new Date().toISOString();

  // 1. SELECT previo para distinguir los 3 casos antes del lote atómico.
  const existing = await db
    .prepare(`SELECT id, status FROM tenants WHERE id = ?`)
    .bind(args.tenant)
    .first<{ id: string; status: string } | null>();

  if (!existing) {
    throw new Error(`Tenant no encontrado: ${args.tenant}`);
  }

  const yaInactivo = existing.status !== 'active';

  // 2. Lote atómico con DOS sentencias:
  //    (a) da de baja el tenant solo si sigue activo (no reescribe inactive_at si ya lo está),
  //    (b) revoca las llaves activas del tenant.
  const deactivateStmt = db
    .prepare(
      `UPDATE tenants SET status = 'inactive', inactive_at = ? WHERE id = ? AND status = 'active'`
    )
    .bind(now, args.tenant);

  const revokeStmt = db
    .prepare(`UPDATE mcp_keys SET status = 'revoked' WHERE tenant_id = ? AND status = 'active'`)
    .bind(args.tenant);

  const results = await db.batch([deactivateStmt, revokeStmt]);
  const revokeResult = results.results[1];

  // 3. Evento de auditoría (una por llamada, incluso cuando ya estaba inactivo).
  await logAdminEvent(db, 'mcp:deactivate', null, args.tenant, null, args.operator);

  if (yaInactivo) {
    console.log(`El tenant ya estaba inactivo: ${args.tenant}`);
    console.log(`inactive_at: no se modificó`);
    console.log(`llaves revocadas: ${revokeResult?.meta?.changes ?? 0}`);
    return;
  }

  console.log(`Tenant dado de baja: ${args.tenant}`);
  console.log(`status: inactive`);
  console.log(`inactive_at: ${now}`);
  console.log(`llaves revocadas: ${revokeResult?.meta?.changes ?? 0}`);
}

// ============================================================================
// Comando: list
// ============================================================================

export interface ListedKey {
  key_id: string;
  tenant_id: string;
  agent_id: string;
  status: string;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
}

export async function listKeys(db: DbLike): Promise<ListedKey[]> {
  const rows = await db
    .prepare(
      `SELECT key_id, tenant_id, agent_id, status, created_at, expires_at, last_used_at
       FROM mcp_keys
       ORDER BY created_at DESC`
    )
    .all<any>();

  const keys: ListedKey[] = (rows.results || []).map((row) => ({
    key_id: row.key_id,
    tenant_id: row.tenant_id,
    agent_id: row.agent_id,
    status: row.status,
    created_at: row.created_at,
    expires_at: row.expires_at ?? null,
    last_used_at: row.last_used_at ?? null,
  }));

  if (keys.length === 0) {
    console.log('No hay llaves MCP registradas.');
    return keys;
  }

  const pad = (s: string, len: number) => s.padEnd(len).slice(0, len);
  const header = [
    pad('key_id', 20),
    pad('tenant_id', 16),
    pad('agent_id', 16),
    pad('status', 10),
    pad('created_at', 24),
    pad('expires_at', 24),
    pad('last_used_at', 24),
  ].join(' | ');

  const sep = header.replace(/[^|]/g, '-');

  console.log(sep);
  console.log(header);
  console.log(sep);
  for (const key of keys) {
    console.log(
      [
        pad(key.key_id, 20),
        pad(key.tenant_id, 16),
        pad(key.agent_id, 16),
        pad(key.status, 10),
        pad(key.created_at, 24),
        pad(key.expires_at ?? '-', 24),
        pad(key.last_used_at ?? '-', 24),
      ].join(' | ')
    );
  }
  console.log(sep);
  console.log(`Total: ${keys.length} llave(s)`);

  return keys;
}

// ============================================================================
// Parsing de argumentos CLI
// ============================================================================

interface ParsedArgs {
  command: string;
  args: Record<string, string>;
}

export function parseArgs(argv: string[]): ParsedArgs {
  const command = argv[0] ?? '';
  const args: Record<string, string> = {};
  // Flags booleanos (no consumen el siguiente argumento).
  const BOOLEAN_FLAGS = new Set(['remote']);

  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      if (BOOLEAN_FLAGS.has(key)) {
        args[key] = 'true';
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          args[key] = next;
          i++;
        } else {
          args[key] = '';
        }
      }
    }
  }

  return { command, args };
}

function requireArg(args: Record<string, string>, name: string): string {
  const value = args[name];
  if (!value) {
    throw new Error(`Falta el argumento requerido: --${name}`);
  }
  return value;
}

function parseScopes(scopesStr: string): string[] {
  if (!scopesStr) return [];
  return scopesStr
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// ============================================================================
// Punto de entrada CLI
// ============================================================================

export async function runCli(db: DbLike, argv: string[]): Promise<void> {
  const parsed = parseArgs(argv);
  const { command, args } = parsed;

  // --remote es obligatorio para cualquier operación contra D1 remoto.
  if (args.remote === undefined) {
    console.error('Error: Falta el argumento requerido: --remote');
    console.error('El CLI solo escribe en la base de datos D1 remota (ark_tools_db).');
    console.error(
      'Ejemplo: mcp-keys-cli emit --remote --tenant <id> --agent <id> --scopes <s> --env local --created-by <op>'
    );
    process.exitCode = 1;
    return;
  }

  // Imprimir destino antes de cualquier escritura.
  const writeCommands = new Set(['emit', 'rotate', 'revoke', 'deactivate']);
  if (writeCommands.has(command)) {
    console.error(`Destino: D1 remota 'ark_tools_db' (COMPARTIDA con producción), modo --remote`);
  }

  try {
    switch (command) {
      case 'emit': {
        const tenant = requireArg(args, 'tenant');
        const agent = requireArg(args, 'agent');
        const scopes = parseScopes(requireArg(args, 'scopes'));
        const env = requireArg(args, 'env');
        const createdBy = requireArg(args, 'created-by');
        validateOperator(createdBy);
        const expiresAt = args['expires-at'] ?? args.expira ?? undefined;

        await emitKey(db, { tenant, agent, scopes, env, createdBy, expiresAt });
        break;
      }

      case 'rotate': {
        const keyId = requireArg(args, 'key-id');
        const createdBy = requireArg(args, 'created-by');
        validateOperator(createdBy);

        await rotateKey(db, { keyId, createdBy });
        break;
      }

      case 'revoke': {
        const keyId = requireArg(args, 'key-id');
        const createdBy = requireArg(args, 'created-by');
        validateOperator(createdBy);

        await revokeKey(db, { keyId, createdBy });
        break;
      }

      case 'deactivate': {
        const tenant = requireArg(args, 'tenant');
        const operator = requireArg(args, 'operator');
        validateOperator(operator);

        await deactivateTenant(db, { tenant, operator });
        break;
      }

      case 'list': {
        await listKeys(db);
        break;
      }

      default:
        console.error('Comando no reconocido.');
        console.error('Uso: mcp-keys-cli <emit|rotate|revoke|list> [opciones]');
        console.error('');
        console.error('Opciones comunes:');
        console.error('  --remote              Obligatorio: escribe en D1 remota (ark_tools_db)');
        console.error(
          '  --tenant <id>       ID del tenant (3-64 chars, minúsculas/números/guiones/guiones bajos)'
        );
        console.error(
          '  --agent <id>        ID del agente (3-32 chars, minúsculas/números/guiones)'
        );
        console.error('  --scopes <list>     Lista de scopes separados por comas');
        console.error('  --env <local|production>  Entorno');
        console.error(
          '  --expires-at <date>  Fecha de expiración ISO 8601 (opcional, alias --expira)'
        );
        console.error('  --expira <date>      Alias de --expires-at');
        console.error(
          '  --created-by <op>   Operador que ejecuta la acción (1-64 chars, alfanumérico/espacio/punto/guion bajo/arroba/guion)'
        );
        console.error('  --key-id <id>       ID de la llave (para rotate/revoke)');
        console.error('  --operator <op>     Operador que ejecuta la baja (para deactivate)');
        process.exitCode = 1;
    }
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  }
}

if (typeof import.meta !== 'undefined' && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = new RemoteDb();
  void runCli(db, process.argv.slice(2));
}
