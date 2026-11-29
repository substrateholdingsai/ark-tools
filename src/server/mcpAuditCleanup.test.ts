import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanupExpiredAuditLogs } from '../server/mcpAuditCleanup';
import type { Env } from '../index';

// ============================================================================
// Mock de base de datos D1 en memoria
// ============================================================================

class MockD1Statement {
  bind(..._params: unknown[]): MockD1Statement {
    return this;
  }

  async run(): Promise<{ meta: { changes: number } }> {
    return { meta: { changes: 0 } };
  }

  async all<T = unknown>(): Promise<{ results: T[] }> {
    return { results: [] };
  }

  async first<T = unknown>(): Promise<T | null> {
    return null;
  }
}

class MockD1Database {
  prepare(_sql: string): MockD1Statement {
    return new MockD1Statement();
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

describe('cleanupExpiredAuditLogs — cleanup deshabilitado', () => {
  const realDateNow = Date.now;

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    (globalThis as any).Date.now = vi.fn(() => new Date('2026-11-28T00:00:00Z').getTime());
  });

  afterEach(() => {
    (console.warn as any).mockRestore();
    (globalThis as any).Date.now = realDateNow;
  });

  it('retorna 0 y no borra registros (cleanup deshabilitado)', async () => {
    const db = makeDb();

    const env = makeEnv(db);
    const deleted = await cleanupExpiredAuditLogs(env);

    expect(deleted).toBe(0);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('Cleanup deshabilitado'));
  });

  it('no borra nada cuando no hay base de datos', async () => {
    const env = { ENVIRONMENT: 'local' } as unknown as Env;
    const deleted = await cleanupExpiredAuditLogs(env);
    expect(deleted).toBe(0);
  });

  it('es idempotente: llamar dos veces retorna 0', async () => {
    const db = makeDb();
    const env = makeEnv(db);

    const deleted1 = await cleanupExpiredAuditLogs(env);
    expect(deleted1).toBe(0);

    const deleted2 = await cleanupExpiredAuditLogs(env);
    expect(deleted2).toBe(0);
  });
});
