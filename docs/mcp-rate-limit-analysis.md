# Análisis de escrituras — Rate Limiting MCP (ARK LEDGER)

## Estado de confirmación del plan

> **Pavel debe confirmar el plan** de Cloudflare del Worker MCP (`Free` o `Paid`).
> Los cálculos de esta sección se presentan como supuestos para ambos planes hasta que se confirme el valor real.

## Supuestos del plan

Según documentación actual de Cloudflare D1:

| Plan         | Escrituras D1 / día | Lecturas D1 / día    |
| ------------ | ------------------- | -------------------- |
| Workers Free | 100,000             | 5,000,000            |
| Workers Paid | 50,000,000 / mes    | 25,000,000,000 / mes |

## Escrituras por llamada MCP

Cada llamada autorizada al endpoint `/mcp` genera las siguientes escrituras D1:

| Operación                    | Tabla           | Condición                               | Escrituras por llamada                                         |
| ---------------------------- | --------------- | --------------------------------------- | -------------------------------------------------------------- |
| Bitácora de auditoría        | `mcp_audit_log` | Siempre                                 | 1                                                              |
| Actualización `last_used_at` | `mcp_keys`      | Solo si pasaron >10 min desde la última | 0 o 1 (amortizado ≈ 0.16 por llamada si 1 llamada cada 10 min) |
| **Total por llamada**        |                 |                                         | **1 a 2**                                                      |

> Nota: el rechazo por rate limit (`429`) también escribe en `mcp_audit_log` con estado `rate_limited`, pero con un tope de **1 registro por minuto por keyId** (implementado en `logRateLimitedEvent` vía `rateLimitedLogStore`). Esto evita que una inundación agote las escrituras.

## Lecturas por llamada MCP

| Operación                      | Tabla           | Condición                  | Lecturas por llamada         |
| ------------------------------ | --------------- | -------------------------- | ---------------------------- |
| Clave (verifyApiKey)           | `mcp_keys`      | Siempre                    | 1                            |
| Tenant (verifyApiKey)          | `tenants`       | Siempre                    | 1                            |
| Conteo diario (checkRateLimit) | `mcp_audit_log` | Siempre (si D1 disponible) | COUNT(*) sobre filas del día |

## Cálculo de margen por despacho al día

| Llamadas/día | Escrituras bitácora | Escrituras `last_used_at` (máx.) | Total escrituras/día | Lecturas clave+tenant | Lecturas conteo diario |
| ------------ | ------------------- | -------------------------------- | -------------------- | --------------------- | ---------------------- |
| 100          | 100                 | 100                              | 200                  | 200                   | 100                    |
| 1,000        | 1,000               | 1,000                            | 2,000                | 2,000                 | 1,000                  |
| 10,000       | 10,000              | 10,000                           | 20,000               | 20,000                | 10,000                 |

## Conclusiones

1. **Plan Free (100,000 escrituras/día, 5,000,000 lecturas/día):** Soporta hasta ~50,000 llamadas/día por despacho por escrituras y ~250,000 llamadas/día por lecturas (clave+tenant+conteo ≈ 3 lecturas/llamada). El límite real es el de escrituras: ~50,000 llamadas/día. No recomendado para producción MCP de alto volumen, pero suficiente para despachos pequeños.

2. **Plan Paid (50,000,000 escrituras/mes ≈ 1,666,667/día, 25,000,000,000 lecturas/mes ≈ 833,333,333/día):** Soporta cómodamente hasta ~800,000 llamadas/día por despacho. Con 10,000 llamadas/día se consume ~1.2% del cupo mensual de escrituras.

3. El tope de 1 rate_limited/min/key es crítico: sin él, un atacante podría generar miles de escrituras de bitácora por minuto saturando D1. Con el tope, el máximo es 1,440 escrituras de rechazo por día por keyId.

4. **Recomendación:** Desplegar MCP en plan Paid para producción. Monitorear `mcp_audit_log` crecimiento y ajustar `MCP_DAILY_LIMIT` y `MCP_PER_MINUTE_LIMIT` según uso real. El plan Free falla al exceder su límite diario a partir del 1 de septiembre de 2026; incluir en el calendario de mantenimiento.

## Decisión de Fail-Open (aceptada con condiciones)

El límite por día en `mcpRateLimit.ts` falla abierto (`fail-open`) ante errores de D1 en la consulta de conteo diario (`COUNT(*)` sobre `mcp_audit_log`). Condiciones aceptadas: el límite por minuto funciona (C5), queda log estructurado, y se documenta. La autenticación nunca falla abierta.

## Opciones para el límite diario (pendiente de decisión de Claude/Pavel)

No se implementa ninguna solución nueva en este commit. Se documentan las dos opciones para que Claude y Pavel decidan:

### Opción A: contador atómico propio (Durable Object)

Reemplazar la consulta `COUNT(*)` sobre `mcp_audit_log` por un contador atómico alojado en un Durable Object de Cloudflare, con una instancia por tenant (o por `tenant_id:day`).

- **Ventajas:** consistencia fuerte y lectura rápida (O(1)) sin escanear `mcp_audit_log`; evita el costo de lectura del COUNT diario a medida que la bitácora crece; fail-closed natural si el DO no responde.
- **Desventajas:** nueva dependencia de Durable Objects (costo y complejo operativo); requiere migración del código actual y coordinación con el plan de Cloudflare; los DO tienen su propio modelo de facturación y límites de concurrencia.
- **Estado:** propuesta, no implementada.

### Opción B: aceptar el COUNT actual con fail-open documentado

Mantener la implementación actual de `mcpRateLimit.ts`: conteo `COUNT(*)` sobre las filas del día de `mcp_audit_log` con fail-open ante errores de D1.

- **Ventajas:** no requiere nueva infraestructura; ya está implementado y probado; el tope de `1 rate_limited/min/key` protege contra inundaciones de escrituras.
- **Desventajas:** el COUNT escanea la bitácora del día y su costo crece con el volumen; el fail-open permite llamadas por encima del límite diario ante incidencias transitorias de D1 (riesgo aceptado y documentado).
- **Estado:** implementado actual; aceptado con condiciones pendiente de confirmación del plan de Cloudflare (Free vs Paid).

**Recomendación del análisis:** si el plan es Free, Option B con un `MCP_DAILY_LIMIT` conservador y monitoreo del crecimiento de `mcp_audit_log`. Si el plan es Paid y el volumen crece, reevaluar Option A.

## Variables de entorno configurables

| Variable               | Default          | Descripción                                                   |
| ---------------------- | ---------------- | ------------------------------------------------------------- |
| `MCP_PER_MINUTE_LIMIT` | 60               | Máximo de requests por minuto por keyId                       |
| `MCP_DAILY_LIMIT`      | 10,000           | Máximo de entradas de bitácora por día por tenantId           |
| `RATE_LIMITER`         | (no configurado) | Binding de Cloudflare Rate Limiting (consistente globalmente) |
