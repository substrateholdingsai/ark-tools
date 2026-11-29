import type { Env } from '../index';

export type AuditStatus = 'ok' | 'rate_limited' | 'validation_error' | 'unauthorized';

export const AUDIT_STATUSES: readonly AuditStatus[] = [
  'ok',
  'rate_limited',
  'validation_error',
  'unauthorized',
];

export interface AuditData {
  keyId?: string | null;
  tenantId?: string | null;
  agentId?: string | null;
  tool: string;
  status: AuditStatus;
  durationMs?: number | null;
  operator?: string | null;
}

function getD1(env: Env): D1Database | undefined {
  return env.DB ?? env.ARK_TOOLS_DB;
}

// Columnas permitidas en mcp_audit_log. No hay campos de texto libre para
// payloads, resultados ni mensajes de error.
const INSERT_COLUMNS =
  '(timestamp, key_id, tenant_id, agent_id, tool, status, duration_ms, operator)';
const INSERT_SQL = `INSERT INTO mcp_audit_log ${INSERT_COLUMNS} VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

// TAREA 1
export async function logAuditEvent(env: Env, auditData: AuditData): Promise<void> {
  // TAREA 4 — validar el enum de estado ANTES de tocar D1.
  if (!AUDIT_STATUSES.includes(auditData.status as AuditStatus)) {
    throw new Error(`Estado de auditoría no válido: ${String(auditData.status)}`);
  }

  const db = getD1(env);
  if (!db) {
    // Sin base de datos disponible; no bloquear la ejecución principal.
    return;
  }

  const timestamp = new Date().toISOString();
  const operator = auditData.operator ?? 'runtime';

  // TAREA 2 — si la inserción falla, no romper la ejecución principal.
  try {
    await db
      .prepare(INSERT_SQL)
      .bind(
        timestamp,
        auditData.keyId ?? null,
        auditData.tenantId ?? null,
        auditData.agentId ?? null,
        auditData.tool,
        auditData.status,
        auditData.durationMs ?? null,
        operator
      )
      .run();
  } catch (err) {
    // Solo error técnico en consola, sin datos sensibles ni del payload.
    console.error('[mcp_audit_log] falló la inserción:', err);
    console.error('[mcp_audit_log] insert_failed', {
      key_id: auditData.keyId ?? null,
      tenant_id: auditData.tenantId ?? null,
    });
  }
}
