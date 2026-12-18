import { describe, it, expect, vi } from 'vitest';
import { execFileSync } from 'child_process';
import {
  emitKey,
  rotateKey,
  revokeKey,
  deactivateTenant,
  listKeys,
  runCli,
  RemoteDb,
  d1Executor,
  wranglerInvocation,
  parseArgs,
  validateTenantId,
  validateAgentId,
  validateOperator,
  validateScopes,
  validateEnvironment,
  validateKeyId,
  hashSecret,
  type EmitArgs,
} from './mcp-keys-cli';

// ============================================================================
// Mock de base de datos D1 en memoria
// ============================================================================

interface StoredKey {
  key_id: string;
  tenant_id: string;
  agent_id: string;
  secret_hash: string;
  scopes: string;
  environment: string;
  status: string;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
  rotated_from: string | null;
  created_by: string;
}

interface StoredAudit {
  timestamp: string;
  key_id: string | null;
  tenant_id: string | null;
  agent_id: string | null;
  tool: string;
  status: string;
  duration_ms: number | null;
  operator: string;
}

interface StoredTenant {
  id: string;
  status: string;
  inactive_at: string | null;
}

class MockD1Statement {
  private sql: string;
  params: unknown[] = [];
  private db: MockD1Database;

  constructor(db: MockD1Database, sql: string) {
    this.db = db;
    this.sql = sql;
  }

  bind(...params: unknown[]): MockD1Statement {
    this.params = params;
    return this;
  }

  async run(): Promise<{ meta: { changes: number } }> {
    if (this.db.failingSql && this.sql.includes(this.db.failingSql)) {
      throw new Error('error simulado en el paso de rotación');
    }
    const normalizedSql = this.sql.replace(/\s+/g, ' ');

    if (normalizedSql.includes('INSERT INTO mcp_keys')) {
      const params = this.params as unknown as string[];
      const hasRotatedFrom = normalizedSql.includes('rotated_from');

      let key_id: string;
      let tenant_id: string;
      let agent_id: string;
      let secret_hash: string;
      let scopes: string;
      let environment: string;
      let created_at: string;
      let expires_at: string;
      let created_by: string;
      let rotated_from: string | null = null;

      if (hasRotatedFrom) {
        // 10 params: key_id, tenant_id, agent_id, secret_hash, scopes, environment, created_at, expires_at, rotated_from, created_by
        [
          key_id,
          tenant_id,
          agent_id,
          secret_hash,
          scopes,
          environment,
          created_at,
          expires_at,
          rotated_from,
          created_by,
        ] = params;
      } else {
        // 9 params: key_id, tenant_id, agent_id, secret_hash, scopes, environment, created_at, expires_at, created_by
        [
          key_id,
          tenant_id,
          agent_id,
          secret_hash,
          scopes,
          environment,
          created_at,
          expires_at,
          created_by,
        ] = params;
      }

      this.db.keys.set(key_id, {
        key_id,
        tenant_id,
        agent_id,
        secret_hash,
        scopes,
        environment,
        status: 'active',
        created_at,
        expires_at,
        last_used_at: null,
        rotated_from,
        created_by,
      });
      return { meta: { changes: 1 } };
    }

    if (normalizedSql.includes('UPDATE mcp_keys SET status =')) {
      if (normalizedSql.includes('WHERE tenant_id')) {
        const [tenantId] = this.params as unknown as [string];
        let revoked = 0;
        for (const row of this.db.keys.values()) {
          if (row.tenant_id === tenantId && row.status === 'active') {
            row.status = 'revoked';
            revoked++;
          }
        }
        return { meta: { changes: revoked } };
      }
      const [keyId] = this.params as unknown as [string];
      const row = this.db.keys.get(keyId);
      if (row) {
        row.status = 'revoked';
      }
      return { meta: { changes: 1 } };
    }

    if (normalizedSql.includes('UPDATE tenants SET status =')) {
      const [_inactiveAt, tenantId] = this.params as unknown as [string, string];
      const tenant = this.db.tenants.get(tenantId);
      if (!tenant) {
        return { meta: { changes: 0 } };
      }
      if (tenant.status !== 'active') {
        return { meta: { changes: 0 } };
      }
      tenant.status = 'inactive';
      tenant.inactive_at = _inactiveAt;
      return { meta: { changes: 1 } };
    }

    if (normalizedSql.includes('INSERT INTO mcp_audit_log')) {
      const [timestamp, key_id, tenant_id, agent_id, tool, operator] = this.params as unknown as [
        string,
        string,
        string,
        string,
        string,
        string,
      ];
      this.db.auditLog.push({
        timestamp,
        key_id,
        tenant_id,
        agent_id,
        tool,
        status: 'ok',
        duration_ms: null,
        operator,
      });
      return { meta: { changes: 1 } };
    }

    return { meta: { changes: 0 } };
  }

  async first<T = unknown>(): Promise<T | null> {
    const normalizedSql = this.sql.replace(/\s+/g, ' ');

    if (normalizedSql.includes('FROM mcp_keys WHERE key_id')) {
      const [keyId] = this.params as unknown as [string];
      const row = this.db.keys.get(keyId);
      return (row ?? null) as T;
    }

    if (normalizedSql.includes('FROM tenants WHERE id')) {
      const [tenantId] = this.params as unknown as [string];
      const tenant = this.db.tenants.get(tenantId);
      if (!tenant) {
        return null;
      }
      return { id: tenant.id, status: tenant.status } as T;
    }

    return null;
  }

  async all<T = unknown>(): Promise<{ results: T[] }> {
    const normalizedSql = this.sql.replace(/\s+/g, ' ');

    if (normalizedSql.includes('FROM mcp_keys ORDER BY')) {
      return { results: Array.from(this.db.keys.values()) as T[] };
    }

    return { results: [] };
  }
}

class MockD1Database {
  keys = new Map<string, StoredKey>();
  tenants = new Map<string, StoredTenant>();
  auditLog: StoredAudit[] = [];
  failingSql: string | null = null;

  prepare(sql: string): MockD1Statement {
    return new MockD1Statement(this, sql);
  }

  async batch(
    statements: MockD1Statement[]
  ): Promise<{ results: Array<{ meta: { changes: number } }> }> {
    const results: Array<{ meta: { changes: number } }> = [];
    const insertedKeys: string[] = [];
    try {
      for (const stmt of statements) {
        const res = await stmt.run();
        results.push(res);
        if (stmt.sql.includes('INSERT INTO mcp_keys')) {
          insertedKeys.push(String(stmt.params[0]));
        }
      }
      return { results };
    } catch (err) {
      // Rollback: deshacer inserciones de llaves realizadas en este lote.
      for (const keyId of insertedKeys) {
        this.keys.delete(keyId);
      }
      throw err;
    }
  }
}

function makeDb(): MockD1Database {
  return new MockD1Database();
}

function makeEmitArgs(overrides: Partial<EmitArgs> = {}): EmitArgs {
  return {
    tenant: 'canaco-merida',
    agent: 'agente-01',
    scopes: ['calc_isn', 'calc_sbc'],
    env: 'local',
    createdBy: 'operador-01',
    ...overrides,
  };
}

// ============================================================================
// Pruebas: validaciones
// ============================================================================

describe('validaciones', () => {
  describe('validateTenantId', () => {
    it('acepta tenant_ids válidos (incluidos guiones bajos y hasta 64 chars)', () => {
      expect(() => validateTenantId('canaco-merida')).not.toThrow();
      expect(() => validateTenantId('canaco_merida')).not.toThrow();
      expect(() => validateTenantId('abc')).not.toThrow();
      expect(() => validateTenantId('a'.repeat(64))).not.toThrow();
    });

    it('rechaza tenant_ids demasiado cortos', () => {
      expect(() => validateTenantId('ab')).toThrow();
    });

    it('rechaza tenant_ids demasiado largos', () => {
      expect(() => validateTenantId('a'.repeat(65))).toThrow();
    });

    it('rechaza mayúsculas en tenant_id', () => {
      expect(() => validateTenantId('Canaco')).toThrow();
    });

    it('rechaza caracteres especiales en tenant_id', () => {
      expect(() => validateTenantId('canaco@merida')).toThrow();
    });
  });

  describe('validateAgentId', () => {
    it('acepta agent_ids válidos (solo guiones, hasta 32 chars)', () => {
      expect(() => validateAgentId('agente-01')).not.toThrow();
      expect(() => validateAgentId('abc')).not.toThrow();
    });

    it('rechaza agent_ids demasiado cortos', () => {
      expect(() => validateAgentId('ab')).toThrow();
    });

    it('rechaza agent_ids demasiado largos', () => {
      expect(() => validateAgentId('a'.repeat(33))).toThrow();
    });

    it('rechaza mayúsculas en agent_id', () => {
      expect(() => validateAgentId('Agente')).toThrow();
    });

    it('rechaza guiones bajos en agent_id', () => {
      expect(() => validateAgentId('agente_01')).toThrow();
    });

    it('rechaza caracteres especiales en agent_id', () => {
      expect(() => validateAgentId('agente@01')).toThrow();
    });
  });

  describe('validateScopes', () => {
    it('acepta scopes válidos', () => {
      expect(() => validateScopes(['calc_isn', 'calc_sbc'])).not.toThrow();
      expect(() => validateScopes(['get_fiscal_values'])).not.toThrow();
    });

    it('rechaza scopes inválidos', () => {
      expect(() => validateScopes(['calc_invalido'])).toThrow();
      expect(() => validateScopes(['calc_isn', 'scope_falso'])).toThrow();
    });

    it('acepta los 3 scopes nuevos de D3 (calc_comision_clip, consultar_guia_sat_imss, consultar_mapa_activos_virtuales)', () => {
      expect(() =>
        validateScopes([
          'calc_comision_clip',
          'consultar_guia_sat_imss',
          'consultar_mapa_activos_virtuales',
        ])
      ).not.toThrow();
    });
  });

  describe('validateEnvironment', () => {
    it('acepta local y production', () => {
      expect(() => validateEnvironment('local')).not.toThrow();
      expect(() => validateEnvironment('production')).not.toThrow();
    });

    it('rechaza otros entornos', () => {
      expect(() => validateEnvironment('staging')).toThrow();
      expect(() => validateEnvironment('development')).toThrow();
    });
  });

  describe('validateKeyId', () => {
    it('acepta key_ids alfanuméricos', () => {
      expect(() => validateKeyId('abc123')).not.toThrow();
      expect(() => validateKeyId('key1')).not.toThrow();
    });

    it('rechaza key_ids con guiones bajos', () => {
      expect(() => validateKeyId('key_1')).toThrow();
    });

    it('rechaza key_ids con guiones', () => {
      expect(() => validateKeyId('key-1')).toThrow();
    });
  });

  describe('validateOperator', () => {
    it('acepta operadores válidos', () => {
      expect(() => validateOperator('ScubaAI')).not.toThrow();
      expect(() => validateOperator('operador-01')).not.toThrow();
      expect(() => validateOperator('Pavel A.')).not.toThrow();
      expect(() => validateOperator('user@ark.systems.site')).not.toThrow();
      expect(() => validateOperator('a')).not.toThrow();
      expect(() => validateOperator('a'.repeat(64))).not.toThrow();
    });

    it('rechaza operador vacío', () => {
      expect(() => validateOperator('')).toThrow();
    });

    it('rechaza operador demasiado largo', () => {
      expect(() => validateOperator('a'.repeat(65))).toThrow();
    });

    it('rechaza caracteres no permitidos en operador', () => {
      expect(() => validateOperator('op#rador')).toThrow();
      expect(() => validateOperator('op/rador')).toThrow();
      expect(() => validateOperator('op|rador')).toThrow();
    });
  });
});

// ============================================================================
// Pruebas: hashSecret
// ============================================================================

describe('hashSecret', () => {
  it('produce un hash SHA-256 de 64 caracteres hexadecimales', async () => {
    const hash = await hashSecret('mi_secreto_de_prueba');
    expect(hash).toHaveLength(64);
    expect(/^[0-9a-f]+$/.test(hash)).toBe(true);
  });

  it('produce el mismo hash para el mismo secreto', async () => {
    const h1 = await hashSecret('secreto');
    const h2 = await hashSecret('secreto');
    expect(h1).toBe(h2);
  });

  it('produce hashes diferentes para secretos diferentes', async () => {
    const h1 = await hashSecret('secreto_a');
    const h2 = await hashSecret('secreto_b');
    expect(h1).not.toBe(h2);
  });
});

// ============================================================================
// Pruebas: emit
// ============================================================================

describe('emitKey', () => {
  it('emite una llave y almacena solo el hash, nunca el secreto en texto plano', async () => {
    const db = makeDb();
    const args = makeEmitArgs();

    const token = await emitKey(db, args);

    // El token debe tener el formato correcto
    expect(token).toMatch(/^ark_live_[a-zA-Z0-9]+_[A-Za-z0-9_-]+$/);

    // Verificar que la llave está en la base de datos
    const row = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(token.split('_')[2])
      .first<any>();
    expect(row).not.toBeNull();
    expect(row.status).toBe('active');
    expect(row.tenant_id).toBe(args.tenant);
    expect(row.agent_id).toBe(args.agent);
    expect(row.environment).toBe(args.env);
    expect(row.created_by).toBe(args.createdBy);

    // El secret_hash debe estar presente (no vacío)
    expect(row.secret_hash).toBeTruthy();
    expect(row.secret_hash.length).toBe(64);

    // El secreto en texto plano NO debe estar en la base de datos
    const secreto = token.split('_').slice(3).join('_');
    expect(row.secret_hash).not.toBe(secreto);
    expect(row.scopes).not.toContain(secreto);

    // Verificar evento de auditoría de emisión
    const auditRows = db.auditLog.filter((a) => a.tool === 'mcp:emit');
    expect(auditRows.length).toBe(1);
    expect(auditRows[0].status).toBe('ok');
    expect(auditRows[0].operator).toBe(args.createdBy);
    expect(auditRows[0].key_id).toBe(row.key_id);
  });

  it('rechaza tenant_id inválido', async () => {
    const db = makeDb();
    await expect(emitKey(db, { ...makeEmitArgs(), tenant: 'AB' })).rejects.toThrow();
  });

  it('rechaza scope inválido', async () => {
    const db = makeDb();
    await expect(emitKey(db, { ...makeEmitArgs(), scopes: ['calc_invalido'] })).rejects.toThrow();
  });

  it('rechaza environment inválido', async () => {
    const db = makeDb();
    await expect(emitKey(db, { ...makeEmitArgs(), env: 'staging' })).rejects.toThrow();
  });

  it('imprime advertencia de que el secreto no se volverá a mostrar', async () => {
    const db = makeDb();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    await emitKey(db, makeEmitArgs());

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('ÚNICAMENTE una vez'));
    logSpy.mockRestore();
  });
});

// ============================================================================
// Pruebas: rotate
// ============================================================================

describe('rotateKey', () => {
  it('rota una llave: la anterior queda revocada, la nueva tiene rotated_from', async () => {
    const db = makeDb();
    const args = makeEmitArgs();

    // Primero emitir una llave
    const firstToken = await emitKey(db, args);
    const firstKeyId = firstToken.split('_')[2];

    // Insertar manualmente la llave en la BD para simular que ya existía
    // (emitKey ya la insertó, así que la obtenemos)
    const originalRow = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(firstKeyId)
      .first<any>();
    expect(originalRow).not.toBeNull();
    expect(originalRow.status).toBe('active');

    // Rotar
    const newToken = await rotateKey(db, { keyId: firstKeyId, createdBy: 'operador_02' });
    const newKeyId = newToken.split('_')[2];

    // La nueva llave debe existir y estar activa
    const newRow = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(newKeyId)
      .first<any>();
    expect(newRow).not.toBeNull();
    expect(newRow.status).toBe('active');
    expect(newRow.rotated_from).toBe(firstKeyId);
    expect(newRow.tenant_id).toBe(originalRow.tenant_id);
    expect(newRow.agent_id).toBe(originalRow.agent_id);
    expect(newRow.environment).toBe(originalRow.environment);
    expect(newRow.scopes).toBe(originalRow.scopes);

    // La llave anterior debe estar revocada
    const oldRow = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(firstKeyId)
      .first<any>();
    expect(oldRow).not.toBeNull();
    expect(oldRow.status).toBe('revoked');

    // Debe haber eventos de auditoría: rotate + revoke
    const rotateEvents = db.auditLog.filter((a) => a.tool === 'mcp:rotate');
    const revokeEvents = db.auditLog.filter((a) => a.tool === 'mcp:revoke');
    expect(rotateEvents.length).toBe(1);
    expect(revokeEvents.length).toBe(1);
    expect(rotateEvents[0].key_id).toBe(newKeyId);
    expect(rotateEvents[0].operator).toBe('operador_02');
    expect(revokeEvents[0].key_id).toBe(firstKeyId);
    expect(revokeEvents[0].operator).toBe('operador_02');
  });

  it('rechaza rotar llave inexistente', async () => {
    const db = makeDb();
    await expect(rotateKey(db, { keyId: 'no_existe', createdBy: 'op' })).rejects.toThrow();
  });

  it('rechaza rotar llave ya revocada', async () => {
    const db = makeDb();
    // Emitir y luego revocar
    const token = await emitKey(db, makeEmitArgs());
    const keyId = token.split('_')[2];
    await revokeKey(db, { keyId, createdBy: 'op' });

    // Intentar rotar la llave revocada
    await expect(rotateKey(db, { keyId, createdBy: 'op' })).rejects.toThrow();
  });

  it('hace rollback si el segundo paso de rotación falla (no queda nueva llave activa)', async () => {
    const db = makeDb();
    const token = await emitKey(db, makeEmitArgs());
    const originalKeyId = token.split('_')[2];

    const originalBefore = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(originalKeyId)
      .first<any>();
    expect(originalBefore.status).toBe('active');

    // Forzar fallo en el paso UPDATE (revocación) para probar rollback atómico.
    db.failingSql = 'UPDATE mcp_keys SET status =';

    await expect(rotateKey(db, { keyId: originalKeyId, createdBy: 'operador_02' })).rejects.toThrow(
      'error simulado en el paso de rotación'
    );

    // Rollback: solo debe quedar la llave original, activa y sin rotadas.
    expect(db.keys.size).toBe(1);
    const originalAfter = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(originalKeyId)
      .first<any>();
    expect(originalAfter).not.toBeNull();
    expect(originalAfter.status).toBe('active');
    expect(originalAfter.rotated_from).toBeNull();
  });
});

// ============================================================================
// Pruebas: revoke
// ============================================================================

describe('revokeKey', () => {
  it('revoca una llave y registra el evento', async () => {
    const db = makeDb();
    const token = await emitKey(db, makeEmitArgs());
    const keyId = token.split('_')[2];

    // Verificar que está activa antes
    const before = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId)
      .first<any>();
    expect(before.status).toBe('active');

    // Revocar
    await revokeKey(db, { keyId, createdBy: 'operador_03' });

    // Verificar que está revocada después
    const after = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId)
      .first<any>();
    expect(after.status).toBe('revoked');

    // Verificar evento de auditoría
    const revokeEvents = db.auditLog.filter((a) => a.tool === 'mcp:revoke' && a.key_id === keyId);
    expect(revokeEvents.length).toBe(1);
    expect(revokeEvents[0].operator).toBe('operador_03');
    expect(revokeEvents[0].status).toBe('ok');
  });

  it('rechaza revocar llave inexistente', async () => {
    const db = makeDb();
    await expect(revokeKey(db, { keyId: 'no_existe', createdBy: 'op' })).rejects.toThrow();
  });

  it('rechaza revocar llave ya revocada', async () => {
    const db = makeDb();
    const token = await emitKey(db, makeEmitArgs());
    const keyId = token.split('_')[2];
    await revokeKey(db, { keyId, createdBy: 'op' });

    await expect(revokeKey(db, { keyId, createdBy: 'op' })).rejects.toThrow();
  });
});

// ============================================================================
// Pruebas: deactivate (baja de tenant)
// ============================================================================

describe('deactivateTenant', () => {
  it('da de baja el tenant, revoca todas sus llaves activas y registra el evento de auditoría', async () => {
    const db = makeDb();
    db.tenants.set('canaco-merida', { id: 'canaco-merida', status: 'active', inactive_at: null });

    const token1 = await emitKey(db, makeEmitArgs({ tenant: 'canaco-merida', agent: 'agente-01' }));
    const token2 = await emitKey(db, makeEmitArgs({ tenant: 'canaco-merida', agent: 'agente-02' }));
    const keyId1 = token1.split('_')[2];
    const keyId2 = token2.split('_')[2];

    // Una llave de otro tenant debe permanecer activa
    const token3 = await emitKey(db, makeEmitArgs({ tenant: 'otro-tenant', agent: 'agente-03' }));
    const keyId3 = token3.split('_')[2];

    await deactivateTenant(db, { tenant: 'canaco-merida', operator: 'operador-01' });

    const tenant = db.tenants.get('canaco-merida');
    expect(tenant.status).toBe('inactive');
    expect(tenant.inactive_at).toBeTruthy();

    const row1 = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId1)
      .first<any>();
    const row2 = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId2)
      .first<any>();
    expect(row1.status).toBe('revoked');
    expect(row2.status).toBe('revoked');

    const row3 = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId3)
      .first<any>();
    expect(row3.status).toBe('active');

    const events = db.auditLog.filter((a) => a.tool === 'mcp:deactivate');
    expect(events.length).toBe(1);
    expect(events[0].operator).toBe('operador-01');
    expect(events[0].tenant_id).toBe('canaco-merida');
    expect(events[0].key_id).toBeNull();
  });

  it('es idempotente: segunda llamada no cambia inactive_at ni revoca llaves ya revocadas', async () => {
    const db = makeDb();
    db.tenants.set('canaco-merida', { id: 'canaco-merida', status: 'active', inactive_at: null });

    const token = await emitKey(db, makeEmitArgs({ tenant: 'canaco-merida', agent: 'agente-01' }));
    const keyId = token.split('_')[2];

    // Primera baja
    await deactivateTenant(db, { tenant: 'canaco-merida', operator: 'operador-01' });

    const tenantAfterFirst = db.tenants.get('canaco-merida');
    const inactiveAtFirst = tenantAfterFirst.inactive_at;
    expect(tenantAfterFirst.status).toBe('inactive');
    expect(inactiveAtFirst).toBeTruthy();

    const rowAfterFirst = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId)
      .first<any>();
    expect(rowAfterFirst.status).toBe('revoked');

    // Segunda baja: no debe cambiar inactive_at ni tocar llaves
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await deactivateTenant(db, { tenant: 'canaco-merida', operator: 'operador-01' });

    const tenantAfterSecond = db.tenants.get('canaco-merida');
    expect(tenantAfterSecond.status).toBe('inactive');
    expect(tenantAfterSecond.inactive_at).toBe(inactiveAtFirst); // no se reescribe

    const rowAfterSecond = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId)
      .first<any>();
    expect(rowAfterSecond.status).toBe('revoked'); // aún revocada, no se toca de nuevo

    // Solo un evento de auditoría (la segunda no agrega evento adicional... en realidad sí agrega uno, ver implementación)
    const events = db.auditLog.filter((a) => a.tool === 'mcp:deactivate');
    expect(events.length).toBe(2); // una por llamada, pero sin cambios

    logSpy.mockRestore();
  });

  it('rechaza dar de baja un tenant inexistente', async () => {
    const db = makeDb();
    await expect(deactivateTenant(db, { tenant: 'no_existe', operator: 'op' })).rejects.toThrow();
  });

  it('ya inactivo: revoca llaves activas sin tocar inactive_at', async () => {
    const db = makeDb();
    db.tenants.set('inactivo-ya', {
      id: 'inactivo-ya',
      status: 'inactive',
      inactive_at: '2026-01-01T00:00:00.000Z',
    });

    // Llave que quedó active en un tenant ya inactivo.
    const token = await emitKey(db, makeEmitArgs({ tenant: 'inactivo-ya', agent: 'agente-01' }));
    const keyId = token.split('_')[2];

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    await deactivateTenant(db, { tenant: 'inactivo-ya', operator: 'operador-01' });

    const tenant = db.tenants.get('inactivo-ya');
    expect(tenant.status).toBe('inactive');
    expect(tenant.inactive_at).toBe('2026-01-01T00:00:00.000Z'); // no se reescribe

    const row = await db
      .prepare('SELECT * FROM mcp_keys WHERE key_id = ?')
      .bind(keyId)
      .first<any>();
    expect(row.status).toBe('revoked');

    const events = db.auditLog.filter((a) => a.tool === 'mcp:deactivate');
    expect(events.length).toBe(1);
    expect(events[0].operator).toBe('operador-01');

    logSpy.mockRestore();
  });

  it('rechaza tenant_id inválido', async () => {
    const db = makeDb();
    await expect(deactivateTenant(db, { tenant: 'AB', operator: 'op' })).rejects.toThrow();
  });
});

// ============================================================================
// Pruebas: list
// ============================================================================

describe('listKeys', () => {
  it('lista llaves sin mostrar secreto ni hash', async () => {
    const db = makeDb();
    await emitKey(db, makeEmitArgs({ tenant: 'tenant-a', agent: 'agent-a' }));
    await emitKey(db, makeEmitArgs({ tenant: 'tenant-b', agent: 'agent-b' }));

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const keys = await listKeys(db);

    expect(keys.length).toBe(2);

    // Verificar que ninguna llave expuesta contiene secreto o hash
    for (const key of keys) {
      expect(key.key_id).toBeTruthy();
      expect(key.tenant_id).toBeTruthy();
      expect(key.agent_id).toBeTruthy();
      expect(key.status).toBe('active');
      expect(key.created_at).toBeTruthy();
      // No debe haber campo de secreto ni hash
      expect((key as any).secret_hash).toBeUndefined();
      expect((key as any).secreto).toBeUndefined();
    }

    logSpy.mockRestore();
  });

  it('retorna arreglo vacío cuando no hay llaves', async () => {
    const db = makeDb();
    const keys = await listKeys(db);
    expect(keys).toEqual([]);
  });
});

// ============================================================================
// Pruebas: runCli, parseArgs y RemoteDb (modo remoto)
// ============================================================================

describe('runCli y parseArgs (--remote)', () => {
  const originalExitCode = process.exitCode;

  afterEach(() => {
    process.exitCode = originalExitCode;
    d1Executor.execute = execFileSync;
  });

  describe('parseArgs', () => {
    it('trata --remote como bandera booleana (no consume siguiente argumento)', () => {
      const parsed = parseArgs(['emit', '--remote', '--tenant', 't1', '--agent', 'a1']);
      expect(parsed.args.remote).toBe('true');
      // '--remote' no se comió '--tenant'
      expect(parsed.args.tenant).toBe('t1');
      expect(parsed.args.agent).toBe('a1');
    });

    it('sin --remote deja remote undefined', () => {
      const parsed = parseArgs(['emit', '--tenant', 't1']);
      expect(parsed.args.remote).toBeUndefined();
    });
  });

  describe('runCli sin --remote', () => {
    it('rechaza con exitCode 1 y no escribe', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      process.exitCode = 0;

      const db = makeDb();
      const prepareSpy = vi.spyOn(db, 'prepare');
      await runCli(db, [
        'emit',
        '--tenant',
        't1',
        '--agent',
        'a1',
        '--scopes',
        'calc_isn',
        '--env',
        'local',
        '--created-by',
        'op',
      ]);

      expect(process.exitCode).toBe(1);
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Falta el argumento requerido: --remote')
      );
      // La base no se tocó: prepare nunca se invocó.
      expect(prepareSpy).not.toHaveBeenCalled();
      errorSpy.mockRestore();
      prepareSpy.mockRestore();
    });
  });

  describe('runCli con --remote', () => {
    afterEach(() => {
      d1Executor.execute = execFileSync;
    });

    it('no rechaza e imprime destino antes de escribir (comando emit)', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      process.exitCode = 0;

      d1Executor.execute = ((_cmd, _args, _opts) =>
        JSON.stringify([{ results: [], success: true, meta: {} }])) as any;

      const db = new RemoteDb();
      await runCli(db, [
        'emit',
        '--remote',
        '--tenant',
        'mcp-test',
        '--agent',
        'agente-01',
        '--scopes',
        'calc_isn',
        '--env',
        'local',
        '--created-by',
        'op',
      ]);

      expect(process.exitCode).not.toBe(1);
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('Destino: D1 remota'));
      errorSpy.mockRestore();
    });
  });
});

describe('RemoteDb (d1Executor simulado)', () => {
  afterEach(() => {
    d1Executor.execute = execFileSync;
  });

  it('usa arreglo de argumentos (sin shell) y escapa comillas simples', () => {
    const calls: Array<[string, string[], any]> = [];
    d1Executor.execute = ((cmd, args, opts) => {
      calls.push([cmd, args, opts]);
      return JSON.stringify([{ results: [], success: true, meta: {} }]);
    }) as any;

    const db = new RemoteDb();
    void db.prepare("SELECT * FROM tenants WHERE name = 'O''Brien';").all();

    expect(calls.length).toBe(1);
    const [cmd, args] = calls[0];
    expect(cmd).toBe('wrangler');
    expect(Array.isArray(args)).toBe(true);
    // --command es un solo elemento del array (no se parte por shell)
    const cmdIdx = args.indexOf('--command');
    expect(cmdIdx).toBeGreaterThanOrEqual(0);
    const sqlArg = args[cmdIdx + 1];
    expect(sqlArg).toContain("O''Brien");
    // No hay ningún otro elemento aparte del sqlArg que contenga el SQL completo
    expect(args.filter((a) => a.startsWith('SELECT') && a !== sqlArg)).toHaveLength(0);
  });

  it('valores con ; o -- no rompen el comando (viajan como un solo argumento)', () => {
    const calls: Array<[string, string[]]> = [];
    d1Executor.execute = ((cmd, args) => {
      calls.push([cmd, args]);
      return JSON.stringify([{ results: [], success: true, meta: {} }]);
    }) as any;

    const db = new RemoteDb();
    void db.prepare("SELECT * FROM tenants WHERE id = 'a; DROP TABLE tenants; --';").all();

    expect(calls.length).toBe(1);
    const [, args] = calls[0];
    const cmdIdx = args.indexOf('--command');
    const sqlArg = args[cmdIdx + 1];
    expect(sqlArg).toContain('a; DROP TABLE tenants; --');
    // Todo el SQL viaja en un solo elemento tras --command (solo ese elemento contiene DROP TABLE)
    expect(args.filter((a) => a.includes('DROP TABLE'))).toHaveLength(1);
  });

  it('batch lanza error claro (no usa transacciones D1)', async () => {
    const db = new RemoteDb();
    const stmt = db.prepare('UPDATE tenants SET status = ? WHERE id = ?').bind('inactive', 'x');
    await expect(db.batch([stmt])).rejects.toThrow('no soportadas en modo remoto');
  });
});

describe('rotate y deactivate con RemoteDb (fallan sin ejecutar)', () => {
  afterEach(() => {
    d1Executor.execute = execFileSync;
  });

  it('rotate falla con mensaje claro (no ejecuta batch)', async () => {
    d1Executor.execute = ((_cmd, _args, _opts) => {
      // Simula que la llave existe (SELECT devuelve una fila)
      return JSON.stringify([
        {
          results: [
            {
              key_id: 'abc123',
              tenant_id: 't1',
              agent_id: 'a1',
              scopes: '[]',
              environment: 'local',
              status: 'active',
              created_at: '2026-01-01',
              expires_at: '2027-01-01',
              rotated_from: null,
              created_by: 'op',
            },
          ],
          success: true,
          meta: {},
        },
      ]);
    }) as any;

    const db = new RemoteDb();
    await expect(rotateKey(db, { keyId: 'abc123', createdBy: 'op' })).rejects.toThrow(
      'no soportadas en modo remoto'
    );
  });

  it('deactivate falla con mensaje claro (no ejecuta batch)', async () => {
    d1Executor.execute = ((_cmd, _args, _opts) => {
      // Simula que el tenant existe y está activo (SELECT devuelve una fila)
      return JSON.stringify([
        {
          results: [{ id: 'mcp-test', status: 'active' }],
          success: true,
          meta: {},
        },
      ]);
    }) as any;

    const db = new RemoteDb();
    await expect(deactivateTenant(db, { tenant: 'mcp-test', operator: 'op' })).rejects.toThrow(
      'no soportadas en modo remoto'
    );
  });
});

describe('wranglerInvocation (Windows: sin depender de wrangler.cmd en PATH)', () => {
  it('invoca el bin JS de wrangler con el mismo node, sin shell', () => {
    const [cmd, args] = wranglerInvocation(['d1', 'execute', 'ark_tools_db', '--remote']);
    expect(cmd).toBe(process.execPath);
    expect(args[0]).toMatch(/wrangler[\\/]bin[\\/]wrangler\.js$/);
    expect(args.slice(1)).toEqual(['d1', 'execute', 'ark_tools_db', '--remote']);
  });

  it('el SQL con comillas sigue viajando como un solo argumento', () => {
    const sql = "SELECT * FROM tenants WHERE name = 'O''Brien';";
    const [, args] = wranglerInvocation([
      'd1',
      'execute',
      'ark_tools_db',
      '--remote',
      '--command',
      sql,
    ]);
    expect(args.filter((a) => a === sql)).toHaveLength(1);
  });
});
