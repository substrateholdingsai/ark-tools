-- Migración 0019: Agregar columna status e inactive_at a la tabla tenants
-- Permite identificar tenants dados de baja para el cleanup de la bitácora de auditoría MCP (90 días)
-- El diseño original de tenants (0001_initial_schema.sql) no tiene columna status.
-- Esta migración la agrega con valor por defecto 'active' para no romper tenants existentes.

ALTER TABLE tenants ADD COLUMN status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive'));
ALTER TABLE tenants ADD COLUMN inactive_at TEXT;
