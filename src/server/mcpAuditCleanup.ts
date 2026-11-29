import type { Env } from '../index';

/* eslint-disable @typescript-eslint/no-explicit-any */

// ---------------------------------------------------------------------------
// cleanupExpiredAuditLogs
//
// Desactivado temporalmente: la tabla tenants (migrations/0001_initial_schema.sql)
// no tiene columna status/deleted_at, por lo que no es posible identificar de forma
// segura qué tenants están dados de baja. Borrar por "ausencia de llaves activas"
// eliminaría también auditoría de tenants activos que nunca usaron MCP.
//
// TODO: reactivar cuando exista tenants.status o tenants.deleted_at.
// ---------------------------------------------------------------------------

// TAREA 1
export async function cleanupExpiredAuditLogs(_env: Env): Promise<number> {
  console.warn(
    '[mcp_audit_cleanup] Cleanup deshabilitado: esperando columna `status` en tabla `tenants`.'
  );
  return 0;
}

export { cleanupExpiredAuditLogs as cleanupMcpAuditLogs };
