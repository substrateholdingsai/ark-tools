# Análisis de escrituras — Rate Limiting MCP (ARK LEDGER)

## Supuestos del plan

| Plan | Escrituras D1 / día |
| ---- | ------------------- |
| Free | 1,000               |
| Pro  | 100,000             |

## Escrituras por llamada MCP

Cada llamada autorizada al endpoint `/mcp` genera las siguientes escrituras D1:

| Operación                    | Tabla           | Condición                               | Escrituras por llamada                                         |
| ---------------------------- | --------------- | --------------------------------------- | -------------------------------------------------------------- |
| Bitácora de auditoría        | `mcp_audit_log` | Siempre                                 | 1                                                              |
| Actualización `last_used_at` | `mcp_keys`      | Solo si pasaron >10 min desde la última | 0 o 1 (amortizado ≈ 0.16 por llamada si 1 llamada cada 10 min) |
| **Total por llamada**        |                 |                                         | **1 a 2**                                                      |

> Nota: el rechazo por rate limit (`429`) también escribe en `mcp_audit_log` con estado `rate_limited`, pero con un tope de **1 registro por minuto por keyId** (implementado en `logRateLimitedEvent` vía `rateLimitedLogStore`). Esto evita que una inundación agote las escrituras.

## Cálculo de margen por despacho al día

| Llamadas/día | Escrituras bitácora | Escrituras `last_used_at` (máx.) | Total escrituras/día | Margen Free (1,000) | Margen Pro (100,000) |
| ------------ | ------------------- | -------------------------------- | -------------------- | ------------------- | -------------------- |
| 100          | 100                 | 100                              | 200                  | 800 restante        | 99,800 restante      |
| 1,000        | 1,000               | 1,000                            | 2,000                | **Excede Free**     | 98,000 restante      |
| 10,000       | 10,000              | 10,000                           | 20,000               | **Excede Free**     | 80,000 restante      |

## Conclusiones

1. **Plan Free (1,000 escrituras/día):** Solo soporta hasta ~500 llamadas/día por despacho (1 escritura de bitácora + hasta 1 de `last_used_at`). No recomendado para producción MCP.

2. **Plan Pro (100,000 escrituras/día):** Soporta cómodamente hasta 50,000 llamadas/día por despacho. Con 10,000 llamadas/día se consume ~20% del cupo.

3. **El tope de 1 rate_limited/min/key** es crítico: sin él, un atacante podría generar miles de escrituras de bitácora por minuto saturando D1. Con el tope, el máximo es 1,440 escrituras de rechazo por día por keyId.

4. **Recomendación:** Desplegar MCP en plan Pro o superior. Monitorear `mcp_audit_log` crecimiento y ajustar `MCP_DAILY_LIMIT` y `MCP_PER_MINUTE_LIMIT` según uso real.

## Decisión de Fail-Open (pendiente de aprobación de Claude/Pavel)

**SÍ** — El límite por día en `mcpRateLimit.ts` falla abierto (`fail-open`) ante errores de D1 en la consulta de conteo diario (`COUNT(*)` sobre `mcp_audit_log`). Cuando la consulta falla (D1 saturado, error de red, etc.), el código atrapa el error, registra una advertencia en consola y permite que la petición pase (`allowed: true`).

**Razón:** Priorizar la disponibilidad sobre la consistencia del límite diario. El límite por minuto (en memoria o vía binding `RATE_LIMITER` de Cloudflare) ya se aplicó antes del conteo diario, lo que mitiga ráfagas de tráfico. Ante una incidencia transitoria de D1, se prefiere no bloquear llamadas legítimas.

**Consecuencia real:** Durante el fallo de D1, el límite diario no se aplica. Se registra telemetría técnica en consola sin exponer datos sensibles.

**Estado:** Pendiente de aprobación por Claude y Pavel. Si se requiere fail-closed, cambiar el bloque `catch` en `checkRateLimit` para retornar `{ allowed: false, retryAfterSeconds: 60 }` en lugar de permitir el paso.

## Variables de entorno configurables

| Variable               | Default          | Descripción                                                   |
| ---------------------- | ---------------- | ------------------------------------------------------------- |
| `MCP_PER_MINUTE_LIMIT` | 60               | Máximo de requests por minuto por keyId                       |
| `MCP_DAILY_LIMIT`      | 10,000           | Máximo de entradas de bitácora por día por tenantId           |
| `RATE_LIMITER`         | (no configurado) | Binding de Cloudflare Rate Limiting (consistente globalmente) |
