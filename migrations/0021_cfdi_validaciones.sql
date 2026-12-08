-- Migración 0021: Registro de validaciones de CFDI hechas por MCP (validar_cfdi)
--
-- Trazabilidad sin guardar el documento. Decisión de Pavel (2026-12-08):
-- se guarda la huella y el resultado, NUNCA el XML ni nombres.
--   - xml_sha256: SHA-256 (hex) del texto XML tal como llegó al Worker.
--   - RFC de emisor y receptor solo enmascarados (3 primeros + 3 últimos).
--   - reglas_falladas: arreglo JSON de {codigo, severidad}; sin descripciones
--     ni valores, porque el detalle de una regla puede citar RFC o importes.
-- Retención: un año desde created_at (decisión de Pavel, 2026-12-08); la borra
-- el cron horario con limpiarValidacionesCfdiVencidas.

CREATE TABLE IF NOT EXISTS cfdi_validaciones (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    key_id TEXT,
    agent_id TEXT,
    xml_sha256 TEXT NOT NULL CHECK (length(xml_sha256) = 64),
    xml_bytes INTEGER NOT NULL CHECK (xml_bytes >= 0),
    cfdi_uuid TEXT,
    cfdi_version TEXT,
    tipo_comprobante TEXT,
    rfc_emisor_mask TEXT,
    rfc_receptor_mask TEXT,
    total_centavos INTEGER,
    moneda TEXT,
    estatus TEXT NOT NULL CHECK (estatus IN ('aprobado', 'advertencia', 'rechazado')),
    score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
    errores INTEGER NOT NULL DEFAULT 0,
    advertencias INTEGER NOT NULL DEFAULT 0,
    reglas_falladas TEXT NOT NULL DEFAULT '[]',
    motor_version TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cfdi_validaciones_tenant_fecha
    ON cfdi_validaciones (tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_cfdi_validaciones_sha256
    ON cfdi_validaciones (xml_sha256);
CREATE INDEX IF NOT EXISTS idx_cfdi_validaciones_uuid
    ON cfdi_validaciones (cfdi_uuid);
