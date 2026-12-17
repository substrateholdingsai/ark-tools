import type { Env } from '../index';
import { requireTenantMembership } from './auth';
import { STAYPUFT_OPERATOR_ID } from './staypuft/staypuftConnector';
import { hasStayPuftHeader } from './staypuft/staypuftConnector';
import { resolveTenantById } from './staypuft/staypuftConnector';
import { timingSafeEqual } from './canacoConektaService';
import { executeAiTool } from './ai/tools';
import { makeMcpToolError, type McpToolError } from './ai/mcpErrors';
import { MCP_FIRST_RELEASE_TOOL_NAMES } from './mcpFirstReleaseTools';
import { checkRateLimit, logRateLimitedEvent } from './mcpRateLimit';
import { verifyApiKey } from './mcpKeyAuth';
import { logAuditEvent } from './mcpAuditLog';
import { MCP_TOOL_DEFINITIONS } from './mcpToolDefinitions';
import { VALIDAR_CFDI_TOOL_NAME, ejecutarValidarCfdi } from './cfdiValidacion';
import { MCP_HERRAMIENTAS_SEGURAS } from './mcpHerramientasSeguras';

const MCP_FIRST_RELEASE_TOOL_NAME_SET = new Set<string>(MCP_FIRST_RELEASE_TOOL_NAMES);

export const MCP_FIRST_RELEASE_TOOLS = MCP_TOOL_DEFINITIONS.filter((t) =>
  MCP_FIRST_RELEASE_TOOL_NAME_SET.has(t.name)
);

export const MAX_USER_TEXT_LENGTH = 200;
import type { AiToolFunction } from './ai/types';
import { generateLlmsTxt } from './llmsTxt';

function extractToken(request: Request): string | null {
  const auth = request.headers.get('Authorization') || request.headers.get('authorization');
  if (typeof auth === 'string') {
    const m = auth.match(/^Bearer\s+(.+)$/i);
    if (m && m[1]) return m[1].trim();
  }
  const apiKey =
    request.headers.get('X-API-Key') ||
    request.headers.get('x-api-key') ||
    request.headers.get('X-Api-Key');
  if (apiKey && apiKey.trim()) return apiKey.trim();
  return null;
}

async function resolvePrincipal(request: Request, env: Env): Promise<any | null> {
  // Solo la llave de entorno LEDGER_MCP_API_KEY/MCP_API_KEY se acepta por este
  // camino. La sesion de usuario y el token de 64 hex quedan reservados para el
  // futuro gateway; NO son bearer validos del endpoint MCP.
  const token = extractToken(request);
  if (!token) return null;

  const configured = env.LEDGER_MCP_API_KEY || env.MCP_API_KEY;
  if (configured) {
    try {
      if (timingSafeEqual(token, configured)) {
        return {
          id: 'mcp-api-key',
          email: 'mcp@ark',
          fullName: 'MCP API Key',
          platformRole: 'user',
        };
      }
    } catch {
      // fail closed
    }
  }

  return null;
}

async function authorizeTenant(
  request: Request,
  url: URL,
  env: Env,
  principal: any
): Promise<{ tenantId: string } | { error: Response }> {
  const requested =
    url.searchParams.get('tenantId')?.trim() ||
    url.searchParams.get('tenant_id')?.trim() ||
    url.searchParams.get('tenant')?.trim() ||
    request.headers.get('X-Tenant-ID')?.trim() ||
    request.headers.get('x-tenant-id')?.trim() ||
    'ark';

  const isSuperAdmin =
    principal.platformRole === 'super_admin' || principal.id === STAYPUFT_OPERATOR_ID;

  if (isSuperAdmin) {
    const resolution = await resolveTenantById(requested, env);
    if (!resolution.valid) {
      return {
        error: new Response(JSON.stringify({ error: 'Tenant no válido.' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }),
      };
    }
    return { tenantId: resolution.tenantId || requested };
  }

  if (principal.id === 'mcp-api-key') {
    const allowed = env.LEDGER_MCP_TENANT_ID?.trim();
    if (!allowed) {
      return {
        error: new Response(JSON.stringify({ error: 'No tienes acceso a este despacho.' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }),
      };
    }
    if (requested !== allowed) {
      return {
        error: new Response(JSON.stringify({ error: 'No tienes acceso a este despacho.' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        }),
      };
    }
    return { tenantId: requested };
  }

  const membership = await requireTenantMembership(env, principal, requested);
  if (!membership) {
    return {
      error: new Response(JSON.stringify({ error: 'No tienes acceso a este despacho.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }),
    };
  }
  return { tenantId: requested };
}

async function authenticateMcp(
  request: Request,
  env: Env,
  url: URL
): Promise<{ tenantId: string } | { error: Response }> {
  if (hasStayPuftHeader(request)) {
    return {
      error: new Response(JSON.stringify({ error: 'No autorizado.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }),
    };
  }

  const principal = await resolvePrincipal(request, env);
  if (!principal) {
    return {
      error: new Response(JSON.stringify({ error: 'Autenticación requerida.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      }),
    };
  }

  const authz = await authorizeTenant(request, url, env, principal);
  if ('error' in authz) return authz;
  return { tenantId: authz.tenantId };
}

function jsonRpcError(id: unknown, code: number, message: string) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

function validateToolArgs(
  tool: AiToolFunction,
  args: Record<string, unknown>
): McpToolError | null {
  const schema = tool.parameters;
  if (args === null || typeof args !== 'object' || Array.isArray(args)) {
    return makeMcpToolError('VALIDATION_ERROR', 'Los argumentos deben ser un objeto.', null);
  }
  const props = schema.properties || {};
  const propKeys = Object.keys(props);
  for (const req of schema.required || []) {
    if (!(req in args)) {
      return makeMcpToolError('VALIDATION_ERROR', `Falta el campo requerido: ${req}.`, req);
    }
  }
  if (schema.additionalProperties === false) {
    for (const k of Object.keys(args)) {
      if (!propKeys.includes(k)) {
        return makeMcpToolError('VALIDATION_ERROR', `Campo no permitido: ${k}.`, k);
      }
    }
  }
  for (const [k, v] of Object.entries(args)) {
    const pschema = props[k] as
      | { type?: string; enum?: unknown[]; minimum?: number; maximum?: number; maxLength?: number }
      | undefined;
    if (!pschema) continue;
    if (pschema.type === 'number' && typeof v !== 'number') {
      return makeMcpToolError('VALIDATION_ERROR', `El campo ${k} debe ser numérico.`, k);
    }
    if (pschema.type === 'string' && typeof v !== 'string') {
      return makeMcpToolError('VALIDATION_ERROR', `El campo ${k} debe ser texto.`, k);
    }
    const maxLength = pschema.maxLength ?? MAX_USER_TEXT_LENGTH;
    if (typeof v === 'string' && v.length > maxLength) {
      return makeMcpToolError(
        'VALIDATION_ERROR',
        `El campo ${k} excede ${maxLength} caracteres.`,
        k
      );
    }
    if (pschema.type === 'boolean' && typeof v !== 'boolean') {
      return makeMcpToolError('VALIDATION_ERROR', `El campo ${k} debe ser booleano.`, k);
    }
    if (pschema.enum && !pschema.enum.includes(v)) {
      return makeMcpToolError('VALIDATION_ERROR', `El campo ${k} tiene un valor no permitido.`, k);
    }
    if (typeof v === 'number') {
      if (pschema.minimum !== undefined && v < pschema.minimum) {
        return makeMcpToolError(
          'VALIDATION_ERROR',
          `El campo ${k} debe ser mayor o igual a ${pschema.minimum}.`,
          k
        );
      }
      if (pschema.maximum !== undefined && v > pschema.maximum) {
        return makeMcpToolError(
          'VALIDATION_ERROR',
          `El campo ${k} debe ser menor o igual a ${pschema.maximum}.`,
          k
        );
      }
    }
  }
  return null;
}

async function handleOneImpl(
  req: any,
  env: Env,
  tenantId: string,
  scopes?: string[],
  keyId: string | null = null,
  agentId: string | null = null
): Promise<any | null> {
  if (!req || typeof req !== 'object' || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    return jsonRpcError(req?.id, -32600, 'Invalid Request');
  }

  const id = req.id;
  const isNotification = id === undefined;

  switch (req.method) {
    case 'initialize':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: '2024-11-05',
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'ARK LEDGER MCP', version: env.APP_VERSION || '1.0.0' },
          instructions: generateLlmsTxt(),
        },
      };
    case 'notifications/initialized':
    case 'initialized':
      return null;
    case 'ping':
      return { jsonrpc: '2.0', id, result: {} };
    case 'tools/list':
      return {
        jsonrpc: '2.0',
        id,
        result: {
          tools: MCP_FIRST_RELEASE_TOOLS.filter((t: AiToolFunction) =>
            scopes ? scopes.includes(t.name) : true
          ).map((t: AiToolFunction) => {
            const tool: Record<string, unknown> = {
              name: t.name,
              description: t.description,
              inputSchema: t.parameters,
            };
            if (t.annotations) tool.annotations = { ...t.annotations };
            return tool;
          }),
        },
      };
    case 'tools/call': {
      const name = req.params?.name;
      const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
      if (typeof name !== 'string' || !name) {
        const err = makeMcpToolError(
          'VALIDATION_ERROR',
          'Falta el nombre de la herramienta.',
          null
        );
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(err) }],
            isError: true,
            error: err,
          },
        };
      }

      const exposed = MCP_FIRST_RELEASE_TOOLS.find((t) => t.name === name);
      if (!exposed) {
        const err = makeMcpToolError('UNKNOWN_TOOL', `Herramienta desconocida: "${name}".`, null);
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(err) }],
            isError: true,
            error: err,
          },
        };
      }

      const validationError = validateToolArgs(exposed, args || {});
      if (validationError) {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(validationError) }],
            isError: true,
            error: validationError,
          },
        };
      }

      try {
        const secureHandler = MCP_HERRAMIENTAS_SEGURAS[name];
        const result =
          name === VALIDAR_CFDI_TOOL_NAME
            ? await ejecutarValidarCfdi(env, args, { tenantId, keyId, agentId })
            : secureHandler
              ? secureHandler(args)
              : await executeAiTool(name, args, env, tenantId);
        if (!result.success) {
          const err =
            result.mcpError ||
            makeMcpToolError(
              'INTERNAL_ERROR',
              typeof result.error === 'string' ? result.error : 'Error al ejecutar la herramienta.',
              null
            );
          return {
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: JSON.stringify(err) }],
              isError: true,
              error: err,
            },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(result.data) }],
            isError: false,
          },
        };
      } catch {
        const err = makeMcpToolError(
          'INTERNAL_ERROR',
          `Error al ejecutar la herramienta "${name}".`,
          null
        );
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify(err) }],
            isError: true,
            error: err,
          },
        };
      }
    }
    default:
      if (isNotification) return null;
      return jsonRpcError(id, -32601, `Method not found: ${req.method}`);
  }
}

async function handleOne(
  req: any,
  env: Env,
  tenantId: string,
  keyId: string | null = null,
  agentId: string | null = null,
  scopes?: string[]
): Promise<any | null> {
  const startedAt = Date.now();
  const result = await handleOneImpl(req, env, tenantId, scopes, keyId, agentId);
  if (req?.method === 'tools/call') {
    const status =
      result?.result?.isError === true ? (result.result.error?.code ?? 'error') : 'success';
    // eslint-disable-next-line no-console
    console.log(
      `[MCP] tool=${String(req?.params?.name)} tenant=${tenantId} status=${status} duration=${Date.now() - startedAt}ms`
    );

    // Bitácora de TODAS las llamadas a herramientas.
    const toolName = String(req?.params?.name ?? 'unknown');
    let auditStatus: 'ok' | 'validation_error' | 'unauthorized' | 'rate_limited' = 'ok';
    if (result?.result?.isError === true) {
      const code = result.result.error?.code;
      if (code === 'VALIDATION_ERROR' || code === 'UNKNOWN_TOOL') auditStatus = 'validation_error';
      else if (code === 'UNAUTHORIZED') auditStatus = 'unauthorized';
      else auditStatus = 'validation_error';
    }
    try {
      await logAuditEvent(env, {
        keyId,
        tenantId,
        agentId,
        tool: toolName,
        status: auditStatus,
        durationMs: Date.now() - startedAt,
      });
    } catch {
      // no bloquear
    }
  }
  return result;
}

export async function handleMcpApiRequest(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string> = {},
  _principal: any = null
): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }

  const authHeader = request.headers.get('Authorization');

  let tenantId: string;
  let mcpKeyId: string | null = null;
  let mcpAgentId: string | null = null;
  let mcpScopes: string[] = [...MCP_FIRST_RELEASE_TOOL_NAMES];

  const arkLiveMatch = typeof authHeader === 'string' && /^Bearer\s+ark_live_/i.test(authHeader);
  if (arkLiveMatch) {
    const verify = await verifyApiKey(env, authHeader as string, undefined, corsHeaders);
    if (verify instanceof Response) {
      const errHeaders = new Headers(verify.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => errHeaders.set(k, v));
      return new Response(verify.body, { status: verify.status, headers: errHeaders });
    }
    tenantId = verify.tenantId;
    mcpKeyId = verify.keyId;
    mcpAgentId = verify.agentId;
    mcpScopes = Array.isArray(verify.scopes) ? verify.scopes : [...MCP_FIRST_RELEASE_TOOL_NAMES];
  } else {
    const auth = await authenticateMcp(request, env, url);
    if ('error' in auth) {
      const errHeaders = new Headers(auth.error.headers);
      Object.entries(corsHeaders).forEach(([k, v]) => errHeaders.set(k, v));
      return new Response(auth.error.body, { status: auth.error.status, headers: errHeaders });
    }
    tenantId = auth.tenantId;
  }

  // Rate limiting por llave de API MCP.
  // Nota: el `tool` no está disponible antes de parsear el cuerpo JSON-RPC (se
  // hace después de este bloque), por lo que se registra como 'unknown'. El
  // `agentId` sí está disponible tras `verifyApiKey`.
  // Nota de alcance: el tope de 1/min/key de logRateLimitedEvent vive en un Map
  // en memoria por isolate; sin el binding RATE_LIMITER de Cloudflare no es
  // consistente entre isolates de un Worker distribuido.
  if (mcpKeyId) {
    const rateLimit = await checkRateLimit(env, mcpKeyId, tenantId, mcpAgentId ?? '');
    if (!rateLimit.allowed) {
      await logRateLimitedEvent(env, mcpKeyId, tenantId, mcpAgentId ?? '', 'unknown');
      const retryAfter = rateLimit.retryAfterSeconds ?? 60;
      const headers = new Headers({
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'Retry-After': String(retryAfter),
      });
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers,
      });
    }
  }

  if (request.method === 'GET') {
    return Response.json(
      { name: 'ARK LEDGER MCP', version: env.APP_VERSION, tools: MCP_TOOL_DEFINITIONS.length },
      { headers: { ...corsHeaders, 'Cache-Control': 'no-store' } }
    );
  }

  if (request.method !== 'POST') {
    return Response.json(
      { error: 'Method Not Allowed' },
      { status: 405, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } }
    );
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json(jsonRpcError(null, -32700, 'Parse error'), {
      status: 400,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }

  // Verificación de scope por herramienta (C2).
  const outOfScopeName = (r: any): string | null => {
    if (!r || r.method !== 'tools/call') return null;
    const name = r?.params?.name;
    if (typeof name !== 'string' || !MCP_FIRST_RELEASE_TOOL_NAME_SET.has(name)) return null;
    if (!mcpScopes.includes(name)) return name;
    return null;
  };

  const items = Array.isArray(body) ? body : [body];
  for (const r of items) {
    const bad = outOfScopeName(r);
    if (bad) {
      await logAuditEvent(env, {
        keyId: mcpKeyId,
        tenantId,
        agentId: mcpAgentId,
        tool: bad,
        status: 'unauthorized',
        durationMs: 0,
      });
      const headers = new Headers({
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      });
      return new Response(JSON.stringify({ error: 'No tienes acceso a esta herramienta.' }), {
        status: 403,
        headers,
      });
    }
  }

  if (Array.isArray(body)) {
    const results = await Promise.all(
      body.map((r) => handleOne(r, env, tenantId, mcpKeyId, mcpAgentId, mcpScopes))
    );
    const responses = results.filter((r) => r !== null);
    return Response.json(responses, {
      status: 200,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }

  const rpcResponse = await handleOne(body, env, tenantId, mcpKeyId, mcpAgentId, mcpScopes);
  if (rpcResponse === null) {
    return new Response(null, {
      status: 202,
      headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
    });
  }
  return Response.json(rpcResponse, {
    status: 200,
    headers: { ...corsHeaders, 'Cache-Control': 'no-store' },
  });
}

export { MCP_FIRST_RELEASE_TOOL_NAMES } from './mcpFirstReleaseTools';
export const handleMcp = handleMcpApiRequest;
export const handleMcpApi = handleMcpApiRequest;
