import type { Env } from '../index';
import { logAuditEvent, type AuditData } from './mcpAuditLog';

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

const DEFAULT_PER_MINUTE_LIMIT = 60;
const DEFAULT_DAILY_LIMIT = 10_000;

// ---------------------------------------------------------------------------
// Límite por minuto — almacenamiento en memoria (fallback cuando no hay
// binding RATE_LIMITER de Cloudflare).
//
// Nota: en Workers distribuidos (múltiples isolates) este Map no se comparte,
// por lo que el límite es aproximado por isolate. Cuando se configura
// env.RATE_LIMITER (plan con Rate Limiting binding), se usa el binding nativo
// que aplica por ubicación y es aproximado (según la documentación de Cloudflare).
// ---------------------------------------------------------------------------
const perMinuteStore = new Map<string, { count: number; windowStart: number }>();

// Tope de escritura de bitácora para eventos rate_limited: 1 registro por
// minuto por keyId, para evitar que una inundación agote las escrituras D1.
const rateLimitedLogStore = new Map<string, number>(); // keyId -> lastLogTimestamp

function getPerMinuteLimit(env: Env): number {
  const val = Number(env.MCP_PER_MINUTE_LIMIT);
  return Number.isFinite(val) && val > 0 ? val : DEFAULT_PER_MINUTE_LIMIT;
}

function getDailyLimit(env: Env): number {
  const val = Number(env.MCP_DAILY_LIMIT);
  return Number.isFinite(val) && val > 0 ? val : DEFAULT_DAILY_LIMIT;
}

function checkPerMinuteLimitInMemory(keyId: string, limit: number, now: number): RateLimitResult {
  const windowStart = Math.floor(now / 60_000) * 60_000; // ventana fija de 1 min
  const entry = perMinuteStore.get(keyId);

  if (!entry || entry.windowStart !== windowStart) {
    perMinuteStore.set(keyId, { count: 1, windowStart });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    const retryAfter = Math.ceil((entry.windowStart + 60_000 - now) / 1000);
    return { allowed: false, retryAfterSeconds: Math.max(1, retryAfter) };
  }

  entry.count++;
  return { allowed: true };
}

async function checkPerMinuteLimitCloudflare(
  env: Env,
  keyId: string,
  _limit: number
): Promise<RateLimitResult | null> {
  const limiter = env.RATE_LIMITER;
  if (!limiter) {
    console.warn(
      '[mcp_rate_limit] binding RATE_LIMITER no configurado; usando fallback en memoria (por isolate, no consistente entre isolates).'
    );
    return null;
  }

  try {
    const result = await (limiter as any).limit({ key: `mcp:${keyId}` });
    if (!result || result.success === false) {
      return {
        allowed: false,
        retryAfterSeconds: typeof result?.resetAfter === 'number' ? result.resetAfter : 60,
      };
    }
    return { allowed: true };
  } catch {
    // Si el binding falla, caemos a memoria.
    console.warn(
      '[mcp_rate_limit] binding RATE_LIMITER no disponible o firma incorrecta; usando fallback en memoria (aproximado por isolate).'
    );
    return null;
  }
}

function shouldLogRateLimited(keyId: string, now: number): boolean {
  const last = rateLimitedLogStore.get(keyId);
  if (!last || now - last > 60_000) {
    rateLimitedLogStore.set(keyId, now);
    return true;
  }
  return false;
}

// TAREA 1
export async function checkRateLimit(
  env: Env,
  keyId: string,
  _tenantId: string,
  _agentId: string
): Promise<RateLimitResult> {
  const now = Date.now();
  const perMinuteLimit = getPerMinuteLimit(env);

  // a) Límite por minuto: binding de Cloudflare si está disponible, si no memoria.
  const cfResult = await checkPerMinuteLimitCloudflare(env, keyId, perMinuteLimit);
  if (cfResult) {
    if (!cfResult.allowed) return cfResult;
  } else {
    const memResult = checkPerMinuteLimitInMemory(keyId, perMinuteLimit, now);
    if (!memResult.allowed) return memResult;
  }

  // b) Límite por día: COUNT indexado sobre mcp_audit_log (tenant_id, timestamp).
  const db = env.DB ?? env.ARK_TOOLS_DB;
  if (db) {
    const dailyLimit = getDailyLimit(env);
    const dayStart = new Date(now);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayStartIso = dayStart.toISOString();

    try {
      const row = await db
        .prepare(
          `SELECT COUNT(*) AS cnt FROM mcp_audit_log
           WHERE tenant_id = ? AND timestamp >= ?`
        )
        .bind(_tenantId, dayStartIso)
        .first<{ cnt: number }>();

      const count = row?.cnt ?? 0;
      if (count >= dailyLimit) {
        const endOfDay = new Date(now);
        endOfDay.setUTCHours(23, 59, 59, 999);
        const retryAfter = Math.ceil((endOfDay.getTime() - now) / 1000);
        return { allowed: false, retryAfterSeconds: Math.max(1, retryAfter) };
      }
    } catch (err) {
      // Si la consulta de conteo falla, permitimos pasar (fail-open para día).
      // Decisión de disponibilidad: preferimos no bloquear llamadas legítimas ante
      // una incidencia transitoria de D1. El límite por minuto ya aplicó, lo que
      // mitiga ráfagas. Se registra telemetría técnica sin datos sensibles.
      console.warn(
        '[mcp_rate_limit] falló el conteo diario de auditoría; fail-open aplicado.',
        err
      );
    }
  }

  return { allowed: true };
}

// TAREA 2 — helper para registrar rechazo rate_limited con tope de 1/min/key.
export async function logRateLimitedEvent(
  env: Env,
  keyId: string | null,
  tenantId: string | null,
  agentId: string | null,
  tool: string
): Promise<void> {
  const now = Date.now();

  if (keyId && !shouldLogRateLimited(keyId, now)) {
    return; // tope: ya se registró un rate_limited para esta key en el último minuto
  }

  const auditData: AuditData = {
    keyId: keyId ?? undefined,
    tenantId: tenantId ?? undefined,
    agentId: agentId ?? undefined,
    tool,
    status: 'rate_limited',
    durationMs: null,
  };

  try {
    await logAuditEvent(env, auditData);
  } catch {
    // logAuditEvent ya traga errores; esto es doble seguro.
  }
}
