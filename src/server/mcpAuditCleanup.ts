import type { Env } from '../index';

/* eslint-disable @typescript-eslint/no-explicit-any */

const RETENTION_DAYS = 90;

export async function cleanupExpiredAuditLogs(env: Env): Promise<number> {
  const db = env.DB ?? env.ARK_TOOLS_DB;
  if (!db) {
    return 0;
  }

  try {
    const inactiveTenants = await db
      .prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`)
      .all<{ id: string; inactive_at: string | null }>();

    const tenantRows = (inactiveTenants.results || []) as Array<{
      id: string;
      inactive_at: string | null;
    }>;

    const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;

    let totalDeleted = 0;

    for (const tenant of tenantRows) {
      if (!tenant.inactive_at) continue;
      const inactiveMs = Date.parse(String(tenant.inactive_at));
      if (!Number.isFinite(inactiveMs) || inactiveMs > cutoffMs) continue;

      const result = await db
        .prepare(`DELETE FROM mcp_audit_log WHERE tenant_id = ?`)
        .bind(tenant.id)
        .run();

      totalDeleted += result.meta?.changes ?? 0;
    }

    return totalDeleted;
  } catch {
    // Columna ausente (migración no aplicada) u otro error de D1: no romper el cron.
    return 0;
  }
}

export { cleanupExpiredAuditLogs as cleanupMcpAuditLogs };
