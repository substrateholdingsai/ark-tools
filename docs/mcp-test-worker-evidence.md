# Evidencia — Worker de pruebas `ark-tools-test-mcp` (C8)

## 1. Qué es `ark-tools-test-mcp`

`ark-tools-test-mcp` es el Worker de Cloudflare destinado a pruebas del endpoint MCP de ARK LEDGER. Se referencia como endpoint de pruebas:

```
https://ark-tools-test-mcp.substrateholdingsai.workers.dev/mcp
```

## 2. ¿Está declarado en el repo?

No. El archivo `wrangler.toml` del repositorio declara un solo Worker:

- Nombre: `ark-tools`
- Entornos declarados: `staging` (`ark-tools-staging`) y `production` (`ark-tools-production`, ruta `ledger.arksystems.site`).

No existe ningún `[env.*]`, `name` ni `[[workers]]` para `ark-tools-test-mcp` en `wrangler.toml`, ni en ningún otro archivo de configuración del repo (se buscó el string `ark-tools-test-mcp` en todo el repositorio; la única aparición es el endpoint arriba en `manual-session-prompts.md`, un archivo de notas sin rastreo).

Por lo tanto, el valor de la variable de entorno `ENVIRONMENT` de `ark-tools-test-mcp` **no se puede obtener desde el repositorio**.

## 3. Cómo obtener su `ENVIRONMENT`

El valor real de la variable de entorno `ENVIRONMENT` del worker `ark-tools-test-mcp` es `test`, confirmado mediante `wrangler versions view`:

```
wrangler versions view b17d56d0-df15-4ab0-bf01-69c67378f089 --name ark-tools-test-mcp
```

Salida relevante:

```
env.ENVIRONMENT ("test")                                     Environment Variable
```

Fecha de confirmación: 2026-11-29.

Este valor se toma de la versión desplegada `b17d56d0-df15-4ab0-bf01-69c67378f089` (subida 2026-11-28T21:13:16.550Z por substrateholdingsai@gmail.com).

### Opción A — Dashboard de Cloudflare

1. Ir a **Workers & Pages** → seleccionar el worker `ark-tools-test-mcp`.
2. **Settings** → **Variables** (o **Environment variables**).
3. Leer el valor de la variable `ENVIRONMENT` (los valores sensibles enmascarados; `ENVIRONMENT` suele ser texto plano).
4. Posibles valores esperados: `development`, `staging`, `production`, `testing`, `local` o `test`.

### Opción B — Wrangler (requiere `wrangler whoami` autenticado)

```powershell
# Consultar una versión específica para ver sus variables de entorno
npx wrangler versions view b17d56d0-df15-4ab0-bf01-69c67378f089 --name ark-tools-test-mcp

# Listar secretos (solo nombres, no valores)
npx wrangler secret list --name ark-tools-test-mcp
```

> Nota: Wrangler no expone el valor de variables de entorno no secretas por CLI en esta versión; el valor definitivo se lee en el dashboard o en la salida de `wrangler versions view` cuando está disponible.

## 4. Valores que acepta `verifyApiKey`

Independientemente del valor de `ENVIRONMENT` del worker, `verifyApiKey` (`src/server/mcpKeyAuth.ts:96-97`) mapea el entorno de la siguiente forma:

| `ENVIRONMENT` del worker                                        | `dbEnvironment` usado en la consulta `mcp_keys` |
| --------------------------------------------------------------- | ----------------------------------------------- |
| `production`                                                    | `production`                                    |
| cualquier otro (`development`, `test`, `local`, `staging`, ...) | `local`                                         |

Esto significa que una llave con columna `environment = 'production'` solo autentica contra un worker cuyo `ENVIRONMENT` sea exactamente `production`. Si `ark-tools-test-mcp` tiene `ENVIRONMENT = 'test'`, una llave con `environment = 'production'` se rechaza con 401 (la consulta `WHERE environment = 'local'` no encuentra la fila).

## 5. Registro

| Campo                        | Valor                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------ |
| Worker                       | `ark-tools-test-mcp`                                                           |
| URL de pruebas               | `https://ark-tools-test-mcp.substrateholdingsai.workers.dev/mcp`               |
| Declarado en `wrangler.toml` | No                                                                             |
| `ENVIRONMENT`                | `test` (confirmado vía `wrangler versions view`, versión b17d56d0, 2026-11-29) |

Staging no hereda variables, D1 ni IA. Las llaves solo se prueban contra el Worker de pruebas `ark-tools-test-mcp` (ENVIRONMENT=test).

## 6. Comando de deploy y `ENVIRONMENT=test`

El Worker `ark-tools-test-mcp` **no está declarado** en el `wrangler.toml` de este repositorio (ver Sección 2), por lo que ningún script de despliegue de `package.json` lo despliega ni puede fijar su `ENVIRONMENT`.

| Script              | Comando wrangler                                 | `ENVIRONMENT` resultante | ¿Aplica a `ark-tools-test-mcp`? |
| ------------------- | ------------------------------------------------ | ------------------------ | ------------------------------- |
| `deploy:preview`    | `pnpm build && wrangler deploy`                  | `development`            | No                              |
| `deploy:staging`    | `pnpm build && wrangler deploy --env staging`    | `staging`                | No                              |
| `deploy:production` | `pnpm build && wrangler deploy --env production` | `production`             | No                              |

**No es posible fijar `ENVIRONMENT=test` mediante un comando de deploy de este repositorio.** No existe un `[env.test]` ni un `name = "ark-tools-test-mcp"` en `wrangler.toml`.

El valor `ENVIRONMENT = "test"` de `ark-tools-test-mcp` se confirmó sobre la versión desplegada `b17d56d0-df15-4ab0-bf01-69c67378f089` vía:

```
wrangler versions view b17d56d0-df15-4ab0-bf01-69c67378f089 --name ark-tools-test-mcp
```

Salida:

```
env.ENVIRONMENT ("test")                                     Environment Variable
```

Para desplegar `ark-tools-test-mcp` con `ENVIRONMENT=test` hay que dirigir el despliegue a ese Worker por separado (su propio proyecto/wrangler.toml o el Dashboard de Cloudflare) y fijar allí la variable `ENVIRONMENT = "test"`.
