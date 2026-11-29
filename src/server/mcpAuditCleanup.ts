import type { Env } from '../index';

/* eslint-disable @typescript-eslint/no-explicit-any */

// ---------------------------------------------------------------------------
// cleanupExpiredAuditLogs
//
// Limpia registros de mcp_audit_log de tenants inactivos con más de 90 días.
//
// Flujo:
// 1. SELECT id FROM tenants WHERE status = 'inactive'
// 2. Para cada tenant inactivo: DELETE FROM mcp_audit_log
//    WHERE tenant_id = ? AND timestamp < ahora - 90 días
// 3. Usa el índice idx_mcp_audit_log_tenant_timestamp para consultas rápidas.
//
// Retorna el número total de filas borradas.
// ---------------------------------------------------------------------------

const RETENTION_DAYS = 90;

// TAREA 1
export async function cleanupExpiredAuditLogs(env: Env): Promise<number> {
  const db = env.DB ?? env.ARK_TOOLS_DB;
  if (!db) {
    return 0;
  }

  // 1. Obtener tenants inactivos
  const inactiveTenants = await db
    .prepare(`SELECT id FROM tenants WHERE status = 'inactive'`)
    .all<{ id: string }>();

  const tenantIds = (inactiveTenants.results || []).map((t) => t.id);
  if (tenantIds.length === 0) {
    return 0;
  }

  // 2. Calcular el cutoff de 90 días
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - RETENTION_DAYS);
  const cutoffIso = cutoff.toISOString();

  let totalDeleted = 0;

  // 3. Borrar registros vencidos por cada tenant inactivo
  for (const tenantId of tenantIds) {
    const result = await db
      .prepare(
        `DELETE FROM mcp_audit_log
         WHERE tenant_id = ? AND timestamp < ?`
      )
      .bind(tenantId, cutoffIso)
      .run();

    totalDeleted += result.meta?.changes ?? 0;
  }

  return totalDeleted;
}

export { cleanupExpiredAuditLogs as cleanupMcpAuditLogs };
