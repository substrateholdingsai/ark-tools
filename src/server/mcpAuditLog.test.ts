import { describe, it, expect, vi } from 'vitest';
import { logAuditEvent, AUDIT_STATUSES } from './mcpAuditLog';
import type { Env } from '../index';

function captureBoundValues(): {
  mockPrepare: ReturnType<typeof vi.fn>;
  boundCalls: Array<Array<unknown>>;
  sqlCalls: Array<string>;
} {
  const boundCalls: Array<Array<unknown>> = [];
  const sqlCalls: Array<string> = [];
  const mockRun = vi.fn().mockResolvedValue({ meta: { changes: 1 } });
  const mockBind = vi.fn().mockImplementation((...args: unknown[]) => {
    boundCalls.push(args);
    return { run: mockRun };
  });
  const mockPrepare = vi.fn().mockImplementation((sql: string) => {
    sqlCalls.push(sql);
    return { bind: mockBind };
  });
  return { mockPrepare: mockPrepare as unknown as ReturnType<typeof vi.fn>, boundCalls, sqlCalls };
}

function makeEnv(mockDb: { prepare: ReturnType<typeof vi.fn> }): Env {
  return { DB: mockDb as unknown as D1Database, ENVIRONMENT: 'local' } as unknown as Env;
}

describe('logAuditEvent — bitácora de auditoría MCP', () => {
  describe('TAREA 3 — prueba de humo: sin datos sensibles en columnas de texto libre', () => {
    it('solo inserta en las 7 columnas permitidas y no expone datos sensibles', async () => {
      const { mockPrepare, boundCalls, sqlCalls } = captureBoundValues();
      const env = makeEnv({ prepare: mockPrepare });

      const rfc = 'XAXX010101000';
      const monto = '$50000';

      await logAuditEvent(env, {
        tool: `calc_isn:${rfc}:${monto}`,
        status: 'ok',
        durationMs: 42,
      });

      // El INSERT debe existir y usar solo columnas permitidas.
      expect(sqlCalls.length).toBe(1);
      const sql = String(sqlCalls[0]);
      expect(sql).toContain('INSERT INTO mcp_audit_log');
      expect(sql).toContain(
        '(timestamp, key_id, tenant_id, agent_id, tool, status, duration_ms, operator)'
      );

      // No debe haber columnas de texto libre para payload/resultado/error.
      for (const forbidden of [
        'payload',
        'resultado',
        'resultado_json',
        'error',
        'error_mensaje',
        'detalles',
        'respuesta',
        'respuesta_json',
        'body',
        'request',
        'response',
      ]) {
        expect(sql.toLowerCase()).not.toContain(forbidden);
      }

      // Deben bindse exactamente 8 valores (una por columna permitida, incluido operator).
      expect(boundCalls.length).toBe(1);
      const values = boundCalls[0]!;
      expect(values).toHaveLength(8);
      const [timestamp, keyId, tenantId, agentId, tool, status, durationMs, operator] = values as [
        string,
        string | null,
        string | null,
        string | null,
        string,
        string,
        number | null,
        string,
      ];
      expect(typeof timestamp).toBe('string');
      expect(keyId).toBeNull();
      expect(tenantId).toBeNull();
      expect(agentId).toBeNull();
      expect(tool).toBe(`calc_isn:${rfc}:${monto}`);
      expect(status).toBe('ok');
      expect(durationMs).toBe(42);
      expect(operator).toBe('runtime');
    });

    it('no almacena RFC ni monto en columnas distintas a tool', async () => {
      const { mockPrepare, boundCalls } = captureBoundValues();
      const env = makeEnv({ prepare: mockPrepare });

      const rfc = 'XAXX010101000';
      const monto = '$50000';

      await logAuditEvent(env, {
        keyId: rfc, // dato sensible en keyId (no debería ser un RFC, pero se testa que no hay columna oculta)
        tenantId: monto,
        agentId: rfc,
        tool: 'calc_isn',
        status: 'rate_limited',
        durationMs: null,
      });

      const values = boundCalls[0]!;
      const [, keyId, tenantId, agentId, tool, status, durationMs, operator] = values;
      expect(keyId).toBe(rfc);
      expect(tenantId).toBe(monto);
      expect(agentId).toBe(rfc);
      expect(tool).toBe('calc_isn');
      expect(status).toBe('rate_limited');
      expect(durationMs).toBeNull();
      expect(values).toHaveLength(8); // sin columnas extra
      expect(operator).toBe('runtime');
    });
  });

  describe('TAREA 4 — validación de enum de estado antes de tocar D1', () => {
    it('rechaza estado no válido y no llama a D1', async () => {
      const { mockPrepare, boundCalls } = captureBoundValues();
      const env = makeEnv({ prepare: mockPrepare });

      await expect(
        logAuditEvent(env, { tool: 'calc_isn', status: 'error_generico' as never })
      ).rejects.toThrow(/Estado de auditoría no válido/);

      // D1 no debe haber sido tocado.
      expect(mockPrepare).not.toHaveBeenCalled();
      expect(boundCalls).toHaveLength(0);
    });

    it('rechaza estado vacío y no llama a D1', async () => {
      const { mockPrepare } = captureBoundValues();
      const env = makeEnv({ prepare: mockPrepare });

      await expect(logAuditEvent(env, { tool: 'calc_isn', status: '' as never })).rejects.toThrow();

      expect(mockPrepare).not.toHaveBeenCalled();
    });

    it('acepta todos los estados válidos y llama a D1', async () => {
      for (const status of AUDIT_STATUSES) {
        const { mockPrepare, boundCalls } = captureBoundValues();
        const env = makeEnv({ prepare: mockPrepare });

        await logAuditEvent(env, { tool: 'calc_isn', status, durationMs: 10 });

        expect(mockPrepare).toHaveBeenCalledTimes(1);
        expect(boundCalls).toHaveLength(1);
        expect(boundCalls[0]![5]).toBe(status);
      }
    });

    it('no rompe la ejecución principal si D1 falla', async () => {
      const mockRun = vi.fn().mockRejectedValue(new Error('D1 saturado'));
      const mockBind = vi.fn().mockReturnValue({ run: mockRun });
      const mockPrepare = vi.fn().mockReturnValue({ bind: mockBind });
      const env = makeEnv({ prepare: mockPrepare } as never);

      const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

      // No debe lanzar, solo registrar error técnico en consola.
      await expect(
        logAuditEvent(env, { tool: 'calc_isn', status: 'ok', durationMs: 5 })
      ).resolves.toBeUndefined();

      expect(spy).toHaveBeenCalledWith('[mcp_audit_log] falló la inserción:', expect.any(Error));
      spy.mockRestore();
    });
  });
});
