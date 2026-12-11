import type { Env } from '../../index';
import { sha256 } from '../auth';
import { MifielClient } from './mifielClient';

const MIFIEL_SANDBOX = 'https://app-sandbox.mifiel.com/api/v1';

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

function ahoraIso(): string {
  return new Date().toISOString();
}

export async function handleMifielWebhook(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>
): Promise<Response | null> {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/api\/webhooks\/mifiel\/([^/]+)$/);
  if (!match || request.method !== 'POST') {
    return null;
  }

  const db = env.ARK_TOOLS_DB;
  if (!db) {
    return json({ error: 'Base de datos no disponible.' }, corsHeaders, 503);
  }

  const token = decodeURIComponent(match[1]!);
  const tokenHash = await sha256(token);
  const row = await db
    .prepare(`SELECT * FROM firma_documentos WHERE callback_token_hash = ? LIMIT 1`)
    .bind(tokenHash)
    .first<any>();
  if (!row) {
    return json({ error: 'Token de webhook no encontrado.' }, corsHeaders, 404);
  }

  const esLive = env.MIFIEL_BASE_URL !== MIFIEL_SANDBOX;
  const tieneCreds = Boolean(env.MIFIEL_APP_ID) && Boolean(env.MIFIEL_APP_SECRET);

  let motivoNoConfig: string | null = null;
  if (esLive) {
    motivoNoConfig = 'mifiel_live_disabled';
  } else if (!tieneCreds) {
    motivoNoConfig = 'mifiel_no_configurado';
  }

  const client =
    motivoNoConfig === null
      ? new MifielClient(env.MIFIEL_BASE_URL!, env.MIFIEL_APP_ID!, env.MIFIEL_APP_SECRET!)
      : null;

  let mifielDoc: any = null;
  if (client) {
    try {
      mifielDoc = await client.obtenerDocumento(row.mifiel_document_id);
    } catch (err: any) {
      await db
        .prepare(
          `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
           VALUES (?, ?, 'error_mifiel', ?, ?, ?)`
        )
        .bind(
          row.id,
          row.tenant_id,
          JSON.stringify({ error: String(err?.message || err) }),
          'mifiel_webhook',
          ahoraIso()
        )
        .run();
      return json({ ok: true }, corsHeaders);
    }
  } else {
    await db
      .prepare(
        `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
         VALUES (?, ?, 'error_mifiel', ?, ?, ?)`
      )
      .bind(
        row.id,
        row.tenant_id,
        JSON.stringify({ motivo: motivoNoConfig }),
        'mifiel_webhook',
        ahoraIso()
      )
      .run();
    return json({ ok: true }, corsHeaders);
  }

  // No se conf\u00eda en el cuerpo del aviso: el estado se toma de la consulta autenticada a Mifiel.
  if (mifielDoc.original_hash !== row.original_hash) {
    await db
      .prepare(
        `UPDATE firma_documentos SET estado = 'huella_no_coincide', signed_at = NULL, updated_at = ? WHERE id = ?`
      )
      .bind(ahoraIso(), row.id)
      .run();
    await db
      .prepare(
        `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
         VALUES (?, ?, 'huella_no_coincide', ?, ?, ?)`
      )
      .bind(
        row.id,
        row.tenant_id,
        JSON.stringify({
          original_hash_guardado: row.original_hash,
          original_hash_mifiel: mifielDoc.original_hash,
        }),
        'mifiel_webhook',
        ahoraIso()
      )
      .run();
    return json({ ok: true }, corsHeaders);
  }

  let cambios = false;
  let estado = row.estado;
  let signedAt = row.signed_at;

  if (mifielDoc.signed_by_all && estado !== 'firmado') {
    estado = 'firmado';
    signedAt = mifielDoc.signed_at ?? ahoraIso();
    cambios = true;
  }

  const firmantes = await db
    .prepare(`SELECT * FROM firma_firmantes WHERE documento_id = ? ORDER BY orden`)
    .bind(row.id)
    .all<any>();
  const firmantesMifiel = mifielDoc.signatures || [];
  for (const fr of firmantes.results || []) {
    const mf = firmantesMifiel.find((s: any) => s.email === fr.email);
    if (mf && mf.signed && fr.signed !== 1) {
      await db
        .prepare(
          `UPDATE firma_firmantes SET signed = 1, signed_at = ? WHERE documento_id = ? AND orden = ?`
        )
        .bind(mf.signed_at ?? ahoraIso(), row.id, fr.orden)
        .run();
      cambios = true;
    }
  }

  if (cambios) {
    await db
      .prepare(`UPDATE firma_documentos SET estado = ?, signed_at = ?, updated_at = ? WHERE id = ?`)
      .bind(estado, signedAt, ahoraIso(), row.id)
      .run();
    await db
      .prepare(
        `INSERT INTO firma_eventos (documento_id, tenant_id, tipo, detalle, actor, created_at)
         VALUES (?, ?, 'estado_actualizado', ?, ?, ?)`
      )
      .bind(
        row.id,
        row.tenant_id,
        JSON.stringify({
          original_hash_guardado: row.original_hash,
          original_hash_mifiel: mifielDoc.original_hash,
        }),
        'mifiel_webhook',
        ahoraIso()
      )
      .run();
  }

  return json({ ok: true }, corsHeaders);
}
