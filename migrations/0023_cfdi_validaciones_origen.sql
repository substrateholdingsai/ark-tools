-- Migración 0022: origen de cada validación de CFDI (web o MCP) y usuario
--
-- Decisión de Pavel (2026-12-08): la web de Ledger también valida en el servidor
-- y deja el mismo registro que la herramienta MCP validar_cfdi.
--   - origen: 'mcp' (Claude u otro agente con llave ark_live_) o 'web' (sesión).
--   - user_id: usuario con sesión que subió el XML (solo origen web).
-- Las filas existentes vienen de MCP.

ALTER TABLE cfdi_validaciones ADD COLUMN origen TEXT NOT NULL DEFAULT 'mcp' CHECK (origen IN ('mcp', 'web'));
ALTER TABLE cfdi_validaciones ADD COLUMN user_id TEXT;
