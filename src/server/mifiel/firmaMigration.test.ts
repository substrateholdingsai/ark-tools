import { readFileSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as {
  DatabaseSync: typeof DatabaseSyncType;
};

const MIGRACION_PATH = join(__dirname, '../../../migrations/0022_firma_documentos.sql');
const SRC_MIFIEL_DIR = join(__dirname);

function tablas(sqlite: DatabaseSyncType): string[] {
  return (
    sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all() as Array<{ name: string }>
  ).map((t) => t.name);
}

describe('migración 0022_firma_documentos', () => {
  it('crea las tres tablas firma_documentos, firma_firmantes y firma_eventos', () => {
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec(readFileSync(MIGRACION_PATH, 'utf8'));
    const nombres = tablas(sqlite);
    expect(nombres).toContain('firma_documentos');
    expect(nombres).toContain('firma_firmantes');
    expect(nombres).toContain('firma_eventos');

    const nombresColumnas = (
      sqlite.prepare('PRAGMA table_info(firma_documentos)').all() as Array<{ name: string }>
    ).map((c) => c.name);
    for (const columna of [
      'id',
      'tenant_id',
      'expediente_id',
      'mifiel_document_id',
      'nombre',
      'original_hash',
      'estado',
      'callback_token_hash',
      'signed_at',
      'xml_sha256',
      'created_by',
      'created_at',
      'updated_at',
    ]) {
      expect(nombresColumnas).toContain(columna);
    }

    const columnasFirmantes = sqlite.prepare('PRAGMA table_info(firma_firmantes)').all() as Array<{
      name: string;
    }>;
    expect(columnasFirmantes.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        'documento_id',
        'orden',
        'nombre',
        'email',
        'rfc_enmascarado',
        'signed',
        'signed_at',
      ])
    );

    const columnasEventos = sqlite.prepare('PRAGMA table_info(firma_eventos)').all() as Array<{
      name: string;
    }>;
    expect(columnasEventos.map((c) => c.name)).toEqual(
      expect.arrayContaining([
        'id',
        'documento_id',
        'tenant_id',
        'tipo',
        'detalle',
        'actor',
        'created_at',
      ])
    );
  });

  it('firma_eventos no tiene UPDATE ni DELETE desde el código de src/server/mifiel (solo INSERT)', () => {
    const archivos = readdirSync(SRC_MIFIEL_DIR).filter(
      (f) => f.endsWith('.ts') && !f.endsWith('.test.ts')
    );
    let origen = '';
    for (const archivo of archivos) {
      origen += readFileSync(join(SRC_MIFIEL_DIR, archivo), 'utf8') + '\n';
    }
    expect(origen).not.toMatch(/\bUPDATE\s+firma_eventos\b/);
    expect(origen).not.toMatch(/\bDELETE\s+FROM\s+firma_eventos\b/);
    expect(origen).not.toMatch(/firma_eventos\s+SET\b/);
  });
});
