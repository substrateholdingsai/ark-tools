-- Esquema de llaves de API (MCP) y bitácora de auditoría para ARK LEDGER
-- SQLite (D1) — completamente idempotente
-- No almacena secretos en texto plano.

CREATE TABLE IF NOT EXISTS mcp_keys (
  key_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  secret_hash TEXT NOT NULL, -- SHA-256 del secreto nunca se guarda en texto plano
  scopes TEXT NOT NULL, -- JSON array de strings
  environment TEXT NOT NULL CHECK (environment IN ('local', 'production')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at TEXT NOT NULL,
  expires_at TEXT,
  last_used_at TEXT,
  rotated_from TEXT,
  created_by TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mcp_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  key_id TEXT,
  tenant_id TEXT,
  agent_id TEXT,
  tool TEXT,
  status TEXT NOT NULL CHECK (status IN ('ok', 'rate_limited', 'validation_error', 'unauthorized')),
  duration_ms INTEGER,
  operator TEXT NOT NULL DEFAULT 'runtime'
);

-- Índices para consultas rápidas en mcp_keys
CREATE INDEX IF NOT EXISTS idx_mcp_keys_tenant_agent ON mcp_keys(tenant_id, agent_id);
CREATE INDEX IF NOT EXISTS idx_mcp_keys_status ON mcp_keys(status);
CREATE INDEX IF NOT EXISTS idx_mcp_keys_environment ON mcp_keys(environment);

-- Índices para mcp_audit_log (retención de 90 días y conteos diarios)
CREATE INDEX IF NOT EXISTS idx_mcp_audit_log_timestamp ON mcp_audit_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_mcp_audit_log_tenant_timestamp ON mcp_audit_log(tenant_id, timestamp);
