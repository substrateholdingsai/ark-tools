# Sistema de Llaves MCP y Bitácora de Auditoría — Procedimiento del Operador

Documento oficial para la gestión de llaves de API del endpoint MCP (ARK LEDGER).
Destinado a operadores autorizados que emitan, rotén, revóquen y listen llaves.

---

## 1. Introducción

El sistema de llaves MCP permite autenticar y autorizar llamadas al endpoint MCP (`/mcp` y `/api/mcp`) del Worker de Cloudflare de ARK LEDGER.

Cada llave tiene el formato:

```
ark_live_<key_id>_<secreto>
```

- `key_id`: identificador alfanumérico de la llave (clave primaria en `mcp_keys`).
- `secreto`: valor generado en el servidor, codificado en base64url, mostrado una sola vez.

El secreto **nunca** se almacena en texto plano. Solo se guarda su hash SHA-256 en la columna `secret_hash` de la tabla `mcp_keys`.

Las llaves están asociadas a un `tenant_id` (despacho) y un `agent_id` (agente), y portan una lista de scopes (herramientas MCP) que determinan qué operaciones puede ejecutar.

---

## 2. Requisitos previos

El operador necesita:

- Node.js >= 20 y `pnpm` instalados.
- Acceso al repositorio `ark-ledger`.
- El script se ejecuta con `tsx`:

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts <comando> [opciones]
```

- Acceso a la base de datos D1:
  - **Local**: `wrangler dev` levantado (D1 local).
  - **Remoto**: credenciales de wrangler configuradas (`wrangler whoami`).

No se expone ningún endpoint HTTP. El script es de ejecución local por un operador autorizado.

---

## 3. Emisión de una llave nueva

### Comando

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts emit \
  --tenant <tenant_id> \
  --agent <agent_id> \
  --scopes <scope1,scope2,...> \
  --env <local|production> \
  --created-by <operador>
```

### Ejemplo

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts emit \
  --tenant canaco-merida \
  --agent agente-01 \
  --scopes calc_isn,calc_sbc,get_fiscal_values \
  --env local \
  --created-by operador-01
```

### Parámetros

| Parámetro      | Descripción                                   | Requisito                                          |
| -------------- | --------------------------------------------- | -------------------------------------------------- |
| `--tenant`     | ID del despacho/tenant                        | 3-32 chars, minúsculas, números y guiones          |
| `--agent`      | ID del agente                                 | 3-32 chars, minúsculas, números y guiones          |
| `--scopes`     | Lista de herramientas MCP separadas por comas | Deben estar en la lista cerrada de 13 herramientas |
| `--env`        | Entorno de la llave                           | `local` o `production`                             |
| `--created-by` | Operador que emite la llave                   | Cualquier texto que identifique al operador        |

### Scopes válidos

La lista cerrada de 13 herramientas MCP:

- `calc_isn`
- `calc_sbc`
- `calc_nomina`
- `calc_finiquito`
- `calc_resico`
- `calc_modalidad40`
- `calc_recargos`
- `calc_retencion_clinicas`
- `get_fiscal_values`
- `validar_cfdi`
- `calc_comision_clip`
- `consultar_guia_sat_imss`
- `consultar_mapa_activos_virtuales`

### Advertencia crítica

El token completo (`ark_live_<key_id>_<secreto>`) se muestra **UNA SOLA VEZ** en la terminal. No se guarda en ningún archivo, log ni en la base de datos. Si se pierde, debe rotarse o emitirse una llave nueva.

---

## 4. Rotación de una llave

### Comando

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts rotate \
  --key-id <key_id> \
  --created-by <operador>
```

### Ejemplo

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts rotate \
  --key-id abc123def456 \
  --created-by operador-02
```

### Qué ocurre

1. Se busca la llave existente por `key_id`. Si no existe o ya está revocada, se emite un error.
2. Se genera una nueva llave con el mismo `tenant_id`, `agent_id`, `scopes` y `environment`.
3. La nueva llave recibe el campo `rotated_from` apuntando al `key_id` de la llave anterior.
4. **La nueva llave se inserta ANTES de revocar la anterior** (atomicidad: nunca hay un momento en que no exista una llave válida).
5. La llave anterior se marca como `revoked`.
6. Se imprime el nuevo token `ark_live_<nuevo_key_id>_<nuevo_secreto>` una sola vez.
7. Se registran dos eventos en la bitácora: `mcp:rotate` (nueva llave) y `mcp:revoke` (llave anterior).

---

## 5. Revocación de una llave

### Comando

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts revoke \
  --key-id <key_id> \
  --created-by <operador>
```

### Ejemplo

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts revoke \
  --key-id abc123def456 \
  --created-by operador-03
```

### Efecto inmediato

La llave se marca como `revoked` en la tabla `mcp_keys`. A partir de ese momento, cualquier petición que use su token será rechazada con 401 (no autorizado). La revocación es efectiva inmediatamente en todas las peticiones posteriores.

Se registra un evento `mcp:revoke` en la bitácora con el operador que la ejecutó.

---

## 6. Listado de llaves

### Comando

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts list
```

### Ejemplo de salida

```
--------------------------------------------------------------------------------------
key_id              | tenant_id      | agent_id       | status    | created_at           | expires_at           | last_used_at         |
--------------------------------------------------------------------------------------
abc123def456        | canaco-merida  | agente-01      | active    | 2026-11-28T00:00:00Z | 2027-11-28T00:00:00Z | 2026-11-28T10:00:00Z |
--------------------------------------------------------------------------------------
Total: 1 llave(s)
```

### Qué se muestra

| Campo          | Descripción                            |
| -------------- | -------------------------------------- |
| `key_id`       | Identificador alfanumérico de la llave |
| `tenant_id`    | ID del despacho                        |
| `agent_id`     | ID del agente                          |
| `status`       | `active` o `revoked`                   |
| `created_at`   | Fecha de creación (ISO 8601)           |
| `expires_at`   | Fecha de expiración (ISO 8601) o `-`   |
| `last_used_at` | Último uso (ISO 8601) o `-`            |

### Qué NO se muestra

- El secreto (`secreto`) nunca se muestra ni se almacena.
- El hash SHA-256 (`secret_hash`) nunca se muestra en el listado.

---

## 7. Baja de un despacho (tenant)

### Marcar un tenant como inactivo

Cuando un despacho se da de baja, sus llaves deben revocarse. Actualmente no existe una columna `status` en la tabla `tenants` (solo `id, name, slug, created_at`). El operador debe:

1. Revocar todas las llaves activas del tenant usando el comando `revoke` para cada `key_id`.
2. Marcar al tenant como `inactive` en la tabla `tenants` (columna `status`, agregada en la migración `0019_tenant_status.sql`).

### Qué pasa con las llaves del tenant

Todas las llaves asociadas a un tenant dado de baja deben estar en estado `revoked`. Una llave revocada no puede usarse para autenticarse en el endpoint MCP.

### Política de retención de la bitácora

La bitácora de auditoría (`mcp_audit_log`) sigue una política de **90 días**:

- Cuando un tenant se da de baja (status = 'inactive'), sus llaves se revocan.
- Los registros de bitácora de ese tenant se conservan durante **90 días** después de la fecha de baja.
- Pasados los 90 días, un trabajo programado (Cron Trigger del Worker, ejecutado cada hora) borra los registros vencidos de tenants inactivos:

```sql
DELETE FROM mcp_audit_log
WHERE tenant_id = ? AND timestamp < ahora - 90 días
```

Este trabajo es idempotente: puede ejecutarse repetidamente sin riesgo de borrar datos no vencidos. Solo afecta a tenants con `status = 'inactive'`; los registros de tenants activos se conservan indefinidamente.

### Retención de la bitácora para tenants activos

La bitácora de tenants activos (`mcp_audit_log` con `tenant_id` de un tenant `status = 'active'`) crece sin límite: no hay un trabajo programado que borre sus registros antiguos. Se recomienda definir una política de retención (por ejemplo, 1 año) para tenants activos, o un archivado de registros antiguos, antes de que el volumen de la bitácora afecte los costos de escritura y lectura de D1. Pendiente de decisión de Claude/Pavel.

---

## 8. Qué se registra en la bitácora (`mcp_audit_log`)

Cada evento relevante se registra con las siguientes columnas:

| Columna       | Tipo    | Descripción                                                                               |
| ------------- | ------- | ----------------------------------------------------------------------------------------- |
| `id`          | INTEGER | Identificador autoincremental del registro                                                |
| `timestamp`   | TEXT    | Fecha y hora del evento (ISO 8601)                                                        |
| `key_id`      | TEXT    | ID de la llave MCP involucrada (puede ser null)                                           |
| `tenant_id`   | TEXT    | ID del despacho (puede ser null)                                                          |
| `agent_id`    | TEXT    | ID del agente (puede ser null)                                                            |
| `tool`        | TEXT    | Acción realizada (ej. `calc_isn`, `mcp:emit`, `mcp:rotate`, `mcp:revoke`, `rate_limited`) |
| `status`      | TEXT    | Estado del evento                                                                         |
| `duration_ms` | INTEGER | Duración en milisegundos (para llamadas a herramientas) o null                            |
| `operator`    | TEXT    | Operador que ejecutó la acción administrativa (emit/rotate/revoke)                        |

### Estados permitidos (`status`)

| Estado             | Significado                                               |
| ------------------ | --------------------------------------------------------- |
| `ok`               | La operación se completó correctamente                    |
| `rate_limited`     | La petición fue rechazada por exceder el límite de tasa   |
| `validation_error` | Los argumentos de la herramienta no pasaron la validación |
| `unauthorized`     | La llave no tiene permiso para la herramienta solicitada  |

---

## 9. Qué NO se registra (lo que NUNCA se guarda)

La bitácora de auditoría **no contiene** ninguno de los siguientes elementos. Está prohibido almacenarlos en cualquier columna de `mcp_audit_log`:

- ❌ **Secretos de API en texto plano**: nunca el valor `<secreto>` del token.
- ❌ **Payloads de entrada**: no se guardan los argumentos enviados a cada herramienta MCP.
- ❌ **Resultados de cálculo**: no se guarda el resultado numérico o textual de las herramientas fiscales.
- ❌ **Mensajes de error detallados**: no se almacenan trazas de error, mensajes de excepción ni detalles de falla.
- ❌ **Datos sensibles del contribuyente**: RFC, CURP, montos, salarios, ni cualquier dato fiscal personal.
- ❌ **Cuerpo de peticiones HTTP**: no se registra el body de las llamadas al endpoint.
- ❌ **Respuestas del servidor**: no se guarda el contenido de las respuestas.

La bitácora es un registro de **metadatos de acceso** (quién, cuándo, qué herramienta, qué resultado), no un almacén de datos de cálculo.

---

## 10. Solución de problemas

| Código  | Significado             | Qué hacer                                                                                                                                                                                                                      |
| ------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **401** | No autorizado           | Verificar que el token tenga el formato `ark_live_<key_id>_<secreto>`, que la llave exista, esté `active` y que el hash del secreto coincida. Verificar que el `environment` coincida con el Worker (`local` vs `production`). |
| **403** | Prohibido               | La llave es válida pero no tiene el scope requerido para la herramienta, o el tenant no tiene acceso. Verificar los scopes de la llave y el tenant solicitado.                                                                 |
| **429** | Límite de tasa excedido | Demasiadas peticiones por minuto o por día. Esperar el tiempo indicado en la cabecera `Retry-After` y reintentar. Si persiste, revisar `MCP_PER_MINUTE_LIMIT` y `MCP_DAILY_LIMIT`.                                             |

### Verificación rápida

Para confirmar que una llave está activa:

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts list
```

Buscar el `key_id` y verificar que su `status` sea `active`. Si es `revoked`, la llave ya no funciona y debe emitirse una nueva o rotarse.

---

## 11. Limitaciones del modo remoto (commit `300f5a5`)

Con este commit, `rotate` y `deactivate` no funcionan en modo remoto (fallan con mensaje claro). `emit` y `revoke` sí funcionan. `deactivate` (baja de despachos) debe resolverse antes del piloto; propuesta pendiente.

---

## 12. Ampliar scopes de una llave existente (D3)

Las llaves emitidas NO ven las 3 herramientas nuevas de D3 (`calc_comision_clip`, `consultar_guia_sat_imss`, `consultar_mapa_activos_virtuales`): sus scopes están fijos en `mcp_keys.scopes` (JSON) al momento de la emisión.

Opción recomendada: emitir una llave nueva con los scopes ampliados y revocar la anterior cuando el despacho confirme el cambio:

```powershell
pnpm exec tsx scripts/mcp-keys-cli.ts emit --remote --tenant <t> --agent <a> --scopes calc_isn,calc_sbc,calc_nomina,calc_finiquito,calc_resico,calc_modalidad40,calc_recargos,calc_retencion_clinicas,get_fiscal_values,validar_cfdi,calc_comision_clip,consultar_guia_sat_imss,consultar_mapa_activos_virtuales --env production --created-by <op>
```

`rotate` copia los scopes viejos, así que no sirve para ampliar scopes.

Alternativa (requiere aprobación escrita de Pavel por llave):

```sql
UPDATE mcp_keys SET scopes = '<JSON nuevo>' WHERE key_id = '<id>';
```

Ejecutar solo en D1 de producción. Escríbela como ejemplo: **no la corras**.

Requisito previo antes de ampliar cualquier llave externa: revisión humana del contenido (ver "Pendiente legal").

No se agregan comandos nuevos a `scripts/mcp-keys-cli.ts`.

---

## Apéndice: comandos de referencia

```powershell
# Emitir nueva llave
pnpm exec tsx scripts/mcp-keys-cli.ts emit --tenant <t> --agent <a> --scopes <s1,s2> --env local --created-by <op>

# Rotar llave
pnpm exec tsx scripts/mcp-keys-cli.ts rotate --key-id <id> --created-by <op>

# Revocar llave
pnpm exec tsx scripts/mcp-keys-cli.ts revoke --key-id <id> --created-by <op>

# Listar todas las llaves
pnpm exec tsx scripts/mcp-keys-cli.ts list

# Aplicar esquema SQL en D1 local
npx wrangler d1 execute ark_tools_db --local --file=./scripts/sql/mcp_keys_schema.sql
```

---

_Este documento es parte de ARK LEDGER. No contiene secretos, claves ni valores de producción._
