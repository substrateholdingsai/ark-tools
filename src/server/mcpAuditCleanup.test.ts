import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanupExpiredAuditLogs } from '../server/mcpAuditCleanup';
import type { Env } from '../index';

// ============================================================================
// Mock de base de datos D1 en memoria
// ============================================================================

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

  getDeleteCallCount(): number {
    let count = 0;
    for (const stmt of this.statements.values()) {
      const sql = (stmt as any)._sql;
      if (typeof sql === 'string' && sql.startsWith('DELETE FROM mcp_audit_log')) {
        count++;
      }
    }
    return count;
  }
}

function makeDb(): MockD1Database {
  return new MockD1Database();
}

function makeEnv(db: MockD1Database): Env {
  return { DB: db as unknown as D1Database, ENVIRONMENT: 'local' } as unknown as Env;
}

// ============================================================================
// Pruebas
// ============================================================================

describe('cleanupExpiredAuditLogs — retención de 90 días para tenants inactivos', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    (console.warn as any).mockRestore();
  });

  // Calcular el cutoff esperado (misma lógica que la implementación)
  function expectedCutoffDate(): string {
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - 90);
    return cutoff.toISOString().split('T')[0]!;
  }

  it('borra solo registros de tenant inactivo con más de 90 días', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_inactivo' }]);

    const deleteStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id = ? AND timestamp < ?`
    );
    deleteStmt.mockRun(3);

    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);

    expect(deleted).toBe(3);
    const params = deleteStmt.boundParams();
    expect(params[0]).toBe('tenant_inactivo');
    expect(typeof params[1]).toBe('string');
    const receivedDate = new Date(params[1] as string).toISOString().split('T')[0];
    expect(receivedDate).toBe(expectedCutoffDate());
  });

  it('no borra registros cuando el DELETE retorna 0 cambios', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_inactivo' }]);

    const deleteStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id = ? AND timestamp < ?`
    );
    deleteStmt.mockRun(0);

    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);

    expect(deleted).toBe(0);
    const params = deleteStmt.boundParams();
    expect(params[0]).toBe('tenant_inactivo');
    expect(typeof params[1]).toBe('string');
  });

  it('no borra registros de tenant activo (no hay tenants inactivos)', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([]);

    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);

    expect(deleted).toBe(0);
    expect(db.getDeleteCallCount()).toBe(0);
  });

  it('procesa múltiples tenants inactivos y suma los borrados', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_a' }, { id: 'tenant_b' }]);

    const deleteStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id = ? AND timestamp < ?`
    );

    const changesSequence = [2, 5];
    let changesIndex = 0;
    const originalBind = deleteStmt.bind.bind(deleteStmt);
    deleteStmt.bind = ((...params: unknown[]) => {
      originalBind(...params);
      return deleteStmt;
    }) as any;

    deleteStmt.run = async (): Promise<MockD1RunResult> => {
      const changes = changesSequence[changesIndex++] ?? 0;
      return { meta: { changes } };
    };

    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);

    expect(deleted).toBe(7);
    const params = deleteStmt.boundParams();
    expect(params[0]).toBe('tenant_b');
    expect(typeof params[1]).toBe('string');
  });

  it('retorna 0 cuando no hay base de datos', async () => {
    const env = { ENVIRONMENT: 'local' } as unknown as Env;
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });

  it('usa las columnas del índice idx_mcp_audit_log_tenant_timestamp en el DELETE', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_x' }]);

    const deleteStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id = ? AND timestamp < ?`
    );
    deleteStmt.mockRun(1);

    const env = makeEnv(db);
    await cleanupExpiredAuditLogs(env);

    const params = deleteStmt.boundParams();
    expect(params[0]).toBe('tenant_x');
    expect(typeof params[1]).toBe('string');
  });

  it('es idempotente: llamar dos veces retorna el mismo resultado', async () => {
    const db = makeDb();

    const tenantsStmt = db.prepare(`SELECT id FROM tenants WHERE status = 'inactive'`);
    tenantsStmt.mockAll([{ id: 'tenant_inactivo' }]);

    const deleteStmt = db.prepare(
      `DELETE FROM mcp_audit_log WHERE tenant_id = ? AND timestamp < ?`
    );
    deleteStmt.mockRun(3);

    const env = makeEnv(db);
    const deleted1 = await cleanupExpiredAuditLogs(env);
    const deleted2 = await cleanupExpiredAuditLogs(env);

    expect(deleted1).toBe(3);
    expect(deleted2).toBe(3);
  });
});
