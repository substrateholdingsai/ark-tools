import type { Env } from '../../index';
import { type AuthPrincipal, requireTenantMembership, sha256 } from '../auth';
import { MifielClient, MifielError } from './mifielClient';

const MIFIEL_SANDBOX = 'https://app-sandbox.mifiel.com/api/v1';
const MENSAJE_LIVE_BLOQUEADO =
  'Firma en producci\u00f3n deshabilitada hasta aprobaci\u00f3n escrita de Pavel.';

const HASH_HEX = /^[0-9a-f]{64}$/;
const RFC_SAT = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CAMPOS_DOCUMENTO = new Set([
  'tenant_id',
  'nombre',
  'original_hash',
  'expediente_id',
  'firmantes',
]);
const CAMPOS_FIRMANTE = new Set(['nombre', 'email', 'rfc']);

function json(
  body: Record<string, unknown>,
  corsHeaders: Record<string, string>,
  status = 200
): Response {
  return Response.json(body, {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function enmascararRfc(rfc: string): string {
  return `${rfc.slice(0, 4)}${'*'.repeat(Math.max(0, rfc.length - 7))}${rfc.slice(-3)}`;
}

function ahoraIso(): string {
  return new Date().toISOString();
}

function tokenBase64url(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function requiereAcceso(
  env: Env,
  principal: AuthPrincipal | null,
  tenantId: string,
  corsHeaders: Record<string, string>
): Promise<Response | null> {
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }
  const membresia = await requireTenantMembership(env, principal, tenantId);
  if (!membresia) {
    return json({ error: 'No tienes acceso a este despacho.' }, corsHeaders, 403);
  }
  return null;
}

async function tasaLimitePorTenant(
  env: Env,
  tenantId: string,
  corsHeaders: Record<string, string>
): Promise<Response | null> {
  if (!env.RATE_LIMITER || !tenantId) {
    return null;
  }
  try {
    const resultado = await (env.RATE_LIMITER as any).limit({ key: `firma:${tenantId}` });
    if (resultado && resultado.success === false) {
      return json({ error: 'Demasiadas solicitudes. Intenta m\u00e1s tarde.' }, corsHeaders, 429);
    }
  } catch {
    // Fail-open: si el binding falla, no se bloquea.
  }
  return null;
}

async function handleCrearDocumento(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null,
  db: D1Database
): Promise<Response> {
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Cuerpo JSON inv\u00e1lido.' }, corsHeaders, 400);
  }

  const tenantId = body.tenant_id || request.headers.get('x-tenant-id');
  if (!tenantId || typeof tenantId !== 'string') {
    return json({ error: 'tenant_id es requerido.' }, corsHeaders, 400);
  }

  const accesoTenant = await requiereAcceso(env, principal, tenantId, corsHeaders);
  if (accesoTenant) return accesoTenant;

  const accesoTasa = await tasaLimitePorTenant(env, tenantId, corsHeaders);
  if (accesoTasa) return accesoTasa;

  const claves = Object.keys(body || {});
  for (const clave of claves) {
    if (!CAMPOS_DOCUMENTO.has(clave)) {
      return json({ error: `Campo no permitido: ${clave}.` }, corsHeaders, 400);
    }
  }

  const { nombre, original_hash, expediente_id, firmantes } = body;
  if (typeof nombre !== 'string' || !nombre.trim()) {
    return json({ error: 'nombre es requerido.' }, corsHeaders, 400);
  }
  if (typeof original_hash !== 'string' || !HASH_HEX.test(original_hash)) {
    return json(
      { error: 'original_hash inv\u00e1lido (64 caracteres hexadecimales min\u00fasculas).' },
      corsHeaders,
      400
    );
  }
  if (expediente_id !== undefined && expediente_id !== null && typeof expediente_id !== 'string') {
    return json({ error: 'expediente_id inv\u00e1lido.' }, corsHeaders, 400);
  }
  if (!Array.isArray(firmantes) || firmantes.length < 1 || firmantes.length > 10) {
    return json({ error: 'Se requieren entre 1 y 10 firmantes.' }, corsHeaders, 400);
  }

  const firmantesValidos: Array<{ nombre: string; email: string; rfc: string }> = [];
  for (const f of firmantes) {
    if (typeof f !== 'object' || f === null || Array.isArray(f)) {
      return json({ error: 'Firmante inv\u00e1lido.' }, corsHeaders, 400);
    }
    for (const clave of Object.keys(f)) {
      if (!CAMPOS_FIRMANTE.has(clave)) {
        return json({ error: `Campo no permitido en firmante: ${clave}.` }, corsHeaders, 400);
      }
    }
    if (typeof f.nombre !== 'string' || !f.nombre.trim()) {
      return json({ error: 'nombre del firmante requerido.' }, corsHeaders, 400);
    }
    if (typeof f.email !== 'string' || !CORREO.test(f.email)) {
      return json({ error: 'correo del firmante inv\u00e1lido.' }, corsHeaders, 400);
    }
    if (typeof f.rfc !== 'string' || !RFC_SAT.test(f.rfc)) {
      return json({ error: 'RFC del firmante con formato SAT inv\u00e1lido.' }, corsHeaders, 400);
    }
    firmantesValidos.push({ nombre: f.nombre.trim(), email: f.email, rfc: f.rfc });
  }

  const token = tokenBase64url();
  const tokenHash = await sha256(token);
  const callbackUrl = `${env.APP_URL}/api/webhooks/mifiel/${token}`;

  const client = new MifielClient(env.MIFIEL_BASE_URL!, env.MIFIEL_APP_ID!, env.MIFIEL_APP_SECRET!);
  let mifielDoc: any;
  try {
    mifielDoc = await client.crearDocumentoPorHuella({
      original_hash,
      name: nombre.trim(),
      signatories: firmantesValidos.map((f) => ({
        name: f.nombre,
        email: f.email,
        tax_id: f.rfc,
      })),
      callback_url: callbackUrl,
    });
  } catch (err: any) {
    if (err instanceof MifielError) {
      if (err.status === 401 || err.status === 403) {
        return json(
          { error: 'Mifiel rechaz\u00f3 la solicitud.', status_mifiel: err.status },
          corsHeaders,
          502
        );
      }
      return json(
        { error: err.message || 'Error de Mifiel.', status_mifiel: err.status },
        corsHeaders,
        err.status >= 400 && err.status < 600 ? err.status : 502
      );
    }
    return json({ error: 'Error al comunicarse con Mifiel.' }, corsHeaders, 502);
  }

  const documentoId = crypto.randomUUID();
  const ahora = ahoraIso();
  await db
    .prepare(
      `INSERT INTO firma_documentos (
        id, tenant_id, expediente_id, mifiel_document_id, nombre, original_hash,
        estado, callback_token_hash, signed_at, xml_sha256, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'pendiente', ?, NULL, NULL, ?, ?, ?)`
    )
    .bind(
      documentoId,
      tenantId,
      expediente_id ?? null,
      mifielDoc.id,
      nombre.trim(),
      original_hash,
      tokenHash,
      principal.id,
      ahora,
      ahora
    )
    .run();

  let orden = 0;
  for (const f of firmantesValidos) {
    orden += 1;
    await db
      .prepare(
        `INSERT INTO firma_firmantes (documento_id, orden, nombre, email, rfc_enmascarado, signed, signed_at)
         VALUES (?, ?, ?, ?, ?, 0, NULL)`
      )
      .bind(documentoId, orden, f.nombre, f.email, enmascararRfc(f.rfc))
      .run();
  }

  await db
    .prepare(
      `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
       VALUES (?, ?, 'creado', ?, ?, ?)`
    )
    .bind(
      documentoId,
      tenantId,
      JSON.stringify({ mifiel_document_id: mifielDoc.id, firmantes: firmantesValidos.length }),
      principal.id,
      ahora
    )
    .run();

  return json(
    {
      ok: true,
      documento: {
        id: documentoId,
        mifiel_document_id: mifielDoc.id,
        tenant_id: tenantId,
        nombre: nombre.trim(),
        original_hash,
        estado: 'pendiente',
        created_at: ahora,
      },
    },
    corsHeaders,
    201
  );
}

async function handleListarDocumentos(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null,
  db: D1Database
): Promise<Response> {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant_id') || request.headers.get('x-tenant-id');
  if (!tenantId || typeof tenantId !== 'string') {
    return json({ error: 'tenant_id es requerido.' }, corsHeaders, 400);
  }
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }
  const acceso = await requiereAcceso(env, principal, tenantId, corsHeaders);
  if (acceso) return acceso;

  const accesoTasa = await tasaLimitePorTenant(env, tenantId, corsHeaders);
  if (accesoTasa) return accesoTasa;

  const resultado = await db
    .prepare(
      `SELECT id, tenant_id, expediente_id, mifiel_document_id, nombre, original_hash, estado,
              signed_at, xml_sha256, created_by, created_at, updated_at
       FROM firma_documentos
       WHERE tenant_id = ?
       ORDER BY created_at DESC
       LIMIT 50`
    )
    .bind(tenantId)
    .all<{ id: string; tenant_id: string }>();
  return json({ documentos: resultado.results || [] }, corsHeaders);
}

async function handleVerDocumento(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null,
  db: D1Database,
  documentoId: string
): Promise<Response> {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant_id') || request.headers.get('x-tenant-id');
  if (!tenantId || typeof tenantId !== 'string') {
    return json({ error: 'tenant_id es requerido.' }, corsHeaders, 400);
  }
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }
  const acceso = await requiereAcceso(env, principal, tenantId, corsHeaders);
  if (acceso) return acceso;

  const accesoTasa = await tasaLimitePorTenant(env, tenantId, corsHeaders);
  if (accesoTasa) return accesoTasa;

  const row = await db
    .prepare(
      `SELECT id, tenant_id, expediente_id, mifiel_document_id, nombre, original_hash, estado,
              signed_at, xml_sha256, created_by, created_at, updated_at
       FROM firma_documentos WHERE id = ? AND tenant_id = ? LIMIT 1`
    )
    .bind(documentoId, tenantId)
    .first<any>();
  if (!row) {
    return json({ error: 'Documento no encontrado.' }, corsHeaders, 404);
  }

  if (row.estado === 'pendiente') {
    try {
      const client = new MifielClient(
        env.MIFIEL_BASE_URL!,
        env.MIFIEL_APP_ID!,
        env.MIFIEL_APP_SECRET!
      );
      const mifielDoc = await client.obtenerDocumento(row.mifiel_document_id);
      let estado = row.estado;
      let signedAt = row.signed_at;
      const updates: string[] = [];
      const params: unknown[] = [];

      if (mifielDoc.signed_by_all && estado !== 'firmado') {
        estado = 'firmado';
        signedAt = mifielDoc.signed_at ?? ahoraIso();
        updates.push('estado = ?', 'signed_at = ?', 'updated_at = ?');
        params.push(estado, signedAt, ahoraIso());
      }

      const firmantesRows = await db
        .prepare(`SELECT * FROM firma_firmantes WHERE documento_id = ? ORDER BY orden`)
        .bind(documentoId)
        .all<any>();
      const firmantesMifiel = mifielDoc.signatures || [];
      let firmantesActualizados = 0;
      for (const fr of firmantesRows.results || []) {
        const mf = firmantesMifiel.find((s: any) => s.email === fr.email);
        if (mf && mf.signed && fr.signed !== 1) {
          await db
            .prepare(
              `UPDATE firma_firmantes SET signed = 1, signed_at = ? WHERE documento_id = ? AND orden = ?`
            )
            .bind(mf.signed_at ?? ahoraIso(), documentoId, fr.orden)
            .run();
          firmantesActualizados += 1;
        }
      }

      if (updates.length > 0 || firmantesActualizados > 0) {
        updates.push('updated_at = ?');
        params.push(ahoraIso());
        await db
          .prepare(
            `UPDATE firma_documentos SET ${updates.join(', ')} WHERE id = ? AND tenant_id = ?`
          )
          .bind(...params, documentoId, tenantId)
          .run();
        await db
          .prepare(
            `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
             VALUES (?, ?, 'estado_actualizado', ?, ?, ?)`
          )
          .bind(
            documentoId,
            tenantId,
            JSON.stringify({ firmantes_actualizados: firmantesActualizados }),
            'usuario',
            ahoraIso()
          )
          .run();
      }
      Object.assign(row, { estado, signed_at: signedAt });
    } catch (err: any) {
      await db
        .prepare(
          `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
           VALUES (?, ?, 'error_mifiel', ?, ?, ?)`
        )
        .bind(
          documentoId,
          tenantId,
          JSON.stringify({ error: String(err?.message || err) }),
          'sistema',
          ahoraIso()
        )
        .run();
    }
  }

  const firmantes = await db
    .prepare(`SELECT * FROM firma_firmantes WHERE documento_id = ? ORDER BY orden`)
    .bind(documentoId)
    .all<any>();
  return json({ documento: row, firmantes: firmantes.results || [] }, corsHeaders);
}

async function handleDescargarXml(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null,
  db: D1Database,
  documentoId: string
): Promise<Response> {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant_id') || request.headers.get('x-tenant-id');
  if (!tenantId || typeof tenantId !== 'string') {
    return json({ error: 'tenant_id es requerido.' }, corsHeaders, 400);
  }
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }
  const acceso = await requiereAcceso(env, principal, tenantId, corsHeaders);
  if (acceso) return acceso;

  const accesoTasa = await tasaLimitePorTenant(env, tenantId, corsHeaders);
  if (accesoTasa) return accesoTasa;

  const row = await db
    .prepare(
      `SELECT id, tenant_id, expediente_id, mifiel_document_id, nombre, original_hash, estado,
              signed_at, xml_sha256, created_by, created_at, updated_at
       FROM firma_documentos WHERE id = ? AND tenant_id = ? LIMIT 1`
    )
    .bind(documentoId, tenantId)
    .first<any>();
  if (!row) {
    return json({ error: 'Documento no encontrado.' }, corsHeaders, 404);
  }

  const client = new MifielClient(env.MIFIEL_BASE_URL!, env.MIFIEL_APP_ID!, env.MIFIEL_APP_SECRET!);
  let xml: string;
  try {
    xml = await client.descargarXml(row.mifiel_document_id);
  } catch (err: any) {
    return json({ error: err?.message || 'Error al descargar XML de Mifiel.' }, corsHeaders, 502);
  }

  const sha = await sha256(xml);
  const ahora = ahoraIso();
  await db
    .prepare(
      `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
       VALUES (?, ?, 'descarga_xml', ?, ?, ?)`
    )
    .bind(documentoId, tenantId, JSON.stringify({ xml_sha256: sha }), principal.id, ahora)
    .run();

  await db
    .prepare(
      `UPDATE firma_documentos SET xml_sha256 = ?, updated_at = ? WHERE id = ? AND tenant_id = ?`
    )
    .bind(sha, ahora, documentoId, tenantId)
    .run();

  return new Response(xml, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/xml',
      'Cache-Control': 'no-store',
    },
  });
}

async function handleDescargarFirmado(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null,
  db: D1Database,
  documentoId: string
): Promise<Response> {
  const url = new URL(request.url);
  const tenantId = url.searchParams.get('tenant_id') || request.headers.get('x-tenant-id');
  if (!tenantId || typeof tenantId !== 'string') {
    return json({ error: 'tenant_id es requerido.' }, corsHeaders, 400);
  }
  if (!principal) {
    return json({ error: 'Autenticaci\u00f3n requerida.' }, corsHeaders, 401);
  }
  const acceso = await requiereAcceso(env, principal, tenantId, corsHeaders);
  if (acceso) return acceso;

  const accesoTasa = await tasaLimitePorTenant(env, tenantId, corsHeaders);
  if (accesoTasa) return accesoTasa;

  const row = await db
    .prepare(
      `SELECT id, tenant_id, expediente_id, mifiel_document_id, nombre, original_hash, estado,
              signed_at, xml_sha256, created_by, created_at, updated_at
       FROM firma_documentos WHERE id = ? AND tenant_id = ? LIMIT 1`
    )
    .bind(documentoId, tenantId)
    .first<any>();
  if (!row) {
    return json({ error: 'Documento no encontrado.' }, corsHeaders, 404);
  }

  const client = new MifielClient(env.MIFIEL_BASE_URL!, env.MIFIEL_APP_ID!, env.MIFIEL_APP_SECRET!);
  let firmado: { buffer: ArrayBuffer; status: number; contentType: string };
  try {
    firmado = await client.descargarFirmado(row.mifiel_document_id);
  } catch (err: any) {
    if (err instanceof MifielError && (err.status === 404 || err.status === 422)) {
      return json(
        { ok: true, disponible: false, motivo: 'no disponible en modo huella' },
        corsHeaders
      );
    }
    return json(
      { error: err?.message || 'Error al descargar documento firmado de Mifiel.' },
      corsHeaders,
      502
    );
  }

  return new Response(firmado.buffer, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': firmado.contentType,
      'Cache-Control': 'no-store',
    },
  });
}

export async function handleFirmaApiRequest(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  principal: AuthPrincipal | null
): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith('/api/firma/')) {
    return null;
  }

  const db = env.ARK_TOOLS_DB;
  if (!db) {
    return json({ error: 'Base de datos no disponible.' }, corsHeaders, 503);
  }

  const baseUrl = env.MIFIEL_BASE_URL;
  const esLive = typeof baseUrl === 'string' && baseUrl !== MIFIEL_SANDBOX;
  if (esLive) {
    return json(
      {
        error: MENSAJE_LIVE_BLOQUEADO,
        preview_only: true,
        sandbox_required: true,
        blocked_reason: 'mifiel_live_disabled',
      },
      corsHeaders,
      403
    );
  }
  if (!env.MIFIEL_APP_ID || !env.MIFIEL_APP_SECRET) {
    return json({ error: 'Firma electr\u00f3nica no configurada.' }, corsHeaders, 503);
  }

  if (url.pathname === '/api/firma/documentos' && request.method === 'POST') {
    return handleCrearDocumento(request, env, corsHeaders, principal, db);
  }
  if (url.pathname === '/api/firma/documentos' && request.method === 'GET') {
    return handleListarDocumentos(request, env, corsHeaders, principal, db);
  }

  const docMatch = url.pathname.match(/^\/api\/firma\/documentos\/([^/]+)(\/(xml|firmado))?$/);
  if (docMatch && request.method === 'GET') {
    const documentoId = decodeURIComponent(docMatch[1]!);
    const sub = docMatch[3];
    if (sub === 'xml') {
      return handleDescargarXml(request, env, corsHeaders, principal, db, documentoId);
    }
    if (sub === 'firmado') {
      return handleDescargarFirmado(request, env, corsHeaders, principal, db, documentoId);
    }
    return handleVerDocumento(request, env, corsHeaders, principal, db, documentoId);
  }

  return null;
}
