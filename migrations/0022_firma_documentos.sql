-- Migración 0022: Firma electrónica Mifiel (solo huella, entorno sandbox)
-- Tabla de documentos por firmar, firmantes y bitácora de eventos (solo INSERT).
-- Pavel (2026-12-11): se envía a Mifiel solo original_hash (SHA-256) y nombre.
-- Ledger nunca recibe ni reenvía el PDF. Sin e.firma en Ledger.

CREATE TABLE IF NOT EXISTS firma_documentos (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    expediente_id TEXT,
    mifiel_document_id TEXT UNIQUE,
    nombre TEXT NOT NULL,
    original_hash TEXT NOT NULL CHECK (length(original_hash) = 64),
    estado TEXT NOT NULL CHECK (estado IN ('pendiente','firmado','huella_no_coincide','error','cancelado')),
    callback_token_hash TEXT NOT NULL UNIQUE,
    signed_at TEXT,
    xml_sha256 TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_firma_documentos_tenant
    ON firma_documentos (tenant_id);
CREATE INDEX IF NOT EXISTS idx_firma_documentos_tenant_fecha
    ON firma_documentos (tenant_id, created_at);

CREATE TABLE IF NOT EXISTS firma_firmantes (
    documento_id TEXT NOT NULL,
    orden INTEGER NOT NULL,
    nombre TEXT NOT NULL,
    email TEXT NOT NULL,
    rfc_enmascarado TEXT NOT NULL,
    signed INTEGER NOT NULL DEFAULT 0,
    signed_at TEXT,
    PRIMARY KEY (documento_id, orden)
);

CREATE TABLE IF NOT EXISTS firma_eventos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    documento_id TEXT NOT NULL,
    tenant_id TEXT NOT NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('creado','estado_actualizado','huella_no_coincide','descarga_xml','error_mifiel')),
    detalle TEXT,
    actor TEXT,
    created_at TEXT NOT NULL
);
