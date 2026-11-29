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

Como no hay acceso a Cloudflare desde este entorno, el valor de `ENVIRONMENT` del worker `ark-tools-test-mcp` debe consultarse en la consola de Cloudflare o con Wrangler si se tiene sesión autenticada en la cuenta:

### Opción A — Dashboard de Cloudflare

1. Ir a **Workers & Pages** → seleccionar el worker `ark-tools-test-mcp`.
2. **Settings** → **Variables** (o **Environment variables**).
3. Leer el valor de la variable `ENVIRONMENT` (los valores sensibles enmascarados; `ENVIRONMENT` suele ser texto plano).
4. Posibles valores esperados: `development`, `staging`, `production`, `testing` o `local`.

### Opción B — Wrangler (requiere `wrangler whoami` autenticado)

```powershell
# Listar desplegamientos del worker (historia, no valores de variables)
npx wrangler deployments list --name ark-tools-test-mcp

# Listar secretos (solo nombres, no valores)
npx wrangler secret list --name ark-tools-test-mcp
```

> Nota: Wrangler no expone el valor de variables de entorno no secretas por CLI en esta versión; el valor definitivo se lee en el dashboard.

### Opción C — Desplegado

Si el worker está desplegado, su variable `ENVIRONMENT` afecta a la respuesta de `verifyApiKey` (entorno `production` se compara contra la columna `environment` de `mcp_keys`; cualquier otro valor se trata como `local`) y a los encabezados CORS del endpoint `/mcp`.

## 4. Confirmación pendiente

**Pavel debe confirmar el valor de `ENVIRONMENT` del worker `ark-tools-test-mcp`.** Este documento queda como registro de la evidencia pendiente hasta que se aporte el valor.

## 5. Registro

| Campo                        | Valor                                                            |
| ---------------------------- | ---------------------------------------------------------------- |
| Worker                       | `ark-tools-test-mcp`                                             |
| URL de pruebas               | `https://ark-tools-test-mcp.substrateholdingsai.workers.dev/mcp` |
| Declarado en `wrangler.toml` | No                                                               |
| `ENVIRONMENT`                | Pendiente de confirmación por Pavel                              |
