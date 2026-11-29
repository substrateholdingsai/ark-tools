import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanupExpiredAuditLogs } from '../server/mcpAuditCleanup';
import type { Env } from '../index';

type BoundParams = unknown[];

interface MockD1RunResult {
  meta: { changes: number };
}

class MockD1Statement {
  _sql = '';
  private _boundParams: BoundParams = [];
  private _runResult: MockD1RunResult | null = null;
  private _allResult: { results: unknown[] } | null = null;

  boundParams(): BoundParams {
    return this._boundParams;
  }

  mockRun(changes: number): MockD1Statement {
    this._runResult = { meta: { changes } };
    return this;
  }

  mockAll<T = unknown>(results: T[]): MockD1Statement {
    this._allResult = { results: results as unknown[] };
    return this;
  }

  bind(...params: unknown[]): MockD1Statement {
    this._boundParams = Array.from(params);
    return this;
  }

  async run(): Promise<MockD1RunResult> {
    return this._runResult ?? { meta: { changes: 0 } };
  }

  async all<T = unknown>(): Promise<{ results: T[] }> {
    return { results: (this._allResult?.results ?? []) as T[] };
  }

  async first<T = unknown>(): Promise<T | null> {
    return null;
  }
}

class MockD1Database {
  private statements: Map<string, MockD1Statement> = new Map();

  prepare(sql: string): MockD1Statement {
    const normalized = sql.trim().replace(/\s+/g, ' ');
    let stmt = this.statements.get(normalized);
    if (!stmt) {
      stmt = new MockD1Statement();
      this.statements.set(normalized, stmt);
    }
    return stmt;
  }
}

function makeDb(): MockD1Database {
  return new MockD1Database();
}

function makeEnv(db: MockD1Database): Env {
  return { DB: db as unknown as D1Database, ENVIRONMENT: 'local' } as unknown as Env;
}

describe('cleanupExpiredAuditLogs — retención de 90 días para tenants inactivos', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.warn as any).mockRestore();
  });

  it('borra todo cuando inactive_at tiene más de 90 días', async () => {
    const db = makeDb();
    const oldDate = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_inactivo', inactive_at: oldDate }]);
    const deleteStmt = db.prepare(`DELETE FROM mcp_audit_log WHERE tenant_id = ?`);
    deleteStmt.mockRun(5);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(5);
    expect(deleteStmt.boundParams()[0]).toBe('tenant_inactivo');
  });

  it('no borra cuando inactive_at tiene 89 días', async () => {
    const db = makeDb();
    const recentDate = new Date(Date.now() - 89 * 24 * 60 * 60 * 1000).toISOString();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_inactivo', inactive_at: recentDate }]);
    const deleteStmt = db.prepare(`DELETE FROM mcp_audit_log WHERE tenant_id = ?`);
    deleteStmt.mockRun(3);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });

  it('no borra registros de tenant activo (no hay tenants inactivos)', async () => {
    const db = makeDb();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([]);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });

  it('despacho activo no se borra', async () => {
    const db = makeDb();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([]);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });

  it('columna ausente no lanza excepción', async () => {
    const db = makeDb();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.all = async () => {
      throw new Error('no such column: inactive_at');
    };
    const env = makeEnv(db);
    await expect(cleanupExpiredAuditLogs(env)).resolves.toBe(0);
  });

  it('retorna 0 cuando no hay base de datos', async () => {
    const env = { ENVIRONMENT: 'local' } as unknown as Env;
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });
});

describe('cleanupExpiredAuditLogs — retención de 1 año para tenants activos', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.warn as any).mockRestore();
  });

  it('borra registros de tenant activo con timestamp mayor a 365 días', async () => {
    const db = makeDb();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([]);
    const deleteActiveStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id IN (SELECT id FROM tenants WHERE status = 'active') AND timestamp < ?`
    );
    deleteActiveStmt.mockRun(4);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(4);
    // El parámetro vinculado debe ser una fecha ISO (cutoff de 365 días).
    const bound = deleteActiveStmt.boundParams()[0];
    expect(typeof bound).toBe('string');
    expect(new Date(bound as string).getTime()).toBeLessThan(Date.now());
  });

  it('no borra registros de tenant activo con timestamp menor a 365 días', async () => {
    const db = makeDb();
    const tenantsStmt = db.prepare(`SELECT id, inactive_at FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([]);
    const deleteActiveStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id IN (SELECT id FROM tenants WHERE status = 'active') AND timestamp < ?`
    );
    deleteActiveStmt.mockRun(0);
    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
    // El parámetro vinculado debe ser una fecha ISO (cutoff de 365 días).
    const bound = deleteActiveStmt.boundParams()[0];
    expect(typeof bound).toBe('string');
    expect(new Date(bound as string).getTime()).toBeLessThan(Date.now());
  });
});
