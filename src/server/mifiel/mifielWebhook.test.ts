import { describe, expect, it, vi, beforeEach } from 'vitest';
import { handleMifielWebhook } from './mifielWebhook';
import { sha256 } from '../auth';
import type { Env } from '../../index';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const BASE = 'https://app-sandbox.mifiel.com/api/v1';
const HASH = 'ab'.repeat(32);
const OTRO_HASH = 'cd'.repeat(32);
const TOKEN = 'tok-webhook-1';

function solicitud(pathname: string, body?: unknown, headers?: Record<string, string>): Request {
  return new Request(`https://ledger.arksystems.site${pathname}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function jsonRespuesta(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function mockFetch(respuesta: Response) {
  const fn = vi.fn().mockImplementation(async () => respuesta.clone());
  globalThis.fetch = fn;
  return fn;
}

const TIPOS_EVENTO = [
  'creado',
  'estado_actualizado',
  'huella_no_coincide',
  'descarga_xml',
  'error_mifiel',
];
function tipoEventoDelSql(key: string): string {
  for (const t of TIPOS_EVENTO) {
    if (key.includes(`'${t}'`)) {
      return t;
    }
  }
  return 'desconocido';
}

class MockD1 {
  statements: { sql: string; params: unknown[] }[] = [];
  doc: any = null;
  firmantes: any[] = [];
  eventos: any[] = [];

  prepare(sql: string) {
    const key = sql.replace(/\s+/g, ' ').trim();
    return {
      bind: (...params: unknown[]) => {
        const placeholders = (key.match(/\?/g) || []).length;
        if (params.length !== placeholders) {
          throw new Error(
            `bind arity mismatch: ${params.length} values for ${placeholders} placeholders`
          );
        }
        this.statements.push({ sql: key, params });
        return {
          run: async () => {
            if (key.startsWith('UPDATE firma_documentos')) {
              if (this.doc && key.includes('huella_no_coincide')) {
                this.doc.estado = 'huella_no_coincide';
                this.doc.signed_at = null;
                this.doc.updated_at = params[0];
              } else if (this.doc && params.length >= 4) {
                this.doc.estado = params[0];
                this.doc.signed_at = params[1];
                this.doc.updated_at = params[2];
              }
            } else if (key.startsWith('UPDATE firma_firmantes')) {
              const firmante = this.firmantes.find(
                (f) => f.documento_id === params[1] && f.orden === params[2]
              );
              if (firmante) {
                firmante.signed = 1;
                firmante.signed_at = params[0];
              }
            } else if (key.startsWith('INSERT INTO firma_eventos')) {
              this.eventos.push({
                documento_id: params[0],
                tenant_id: params[1],
                detalle: params[2],
                tipo: tipoEventoDelSql(key),
                actor: params[3],
                created_at: params[4],
              });
            }
            return { success: true, meta: { changes: 1 } };
          },
          all: async () => {
            if (key.startsWith('SELECT * FROM firma_firmantes WHERE documento_id')) {
              return { results: this.firmantes.filter((f) => f.documento_id === params[0]) };
            }
            return { results: [] };
          },
          first: async () => {
            if (key.startsWith('SELECT * FROM firma_documentos WHERE callback_token_hash')) {
              return this.doc;
            }
            return null;
          },
        };
      },
    };
  }

  batch = async () => [];
}

function crearEnv(
  db: MockD1,
  overrides: { baseUrl?: string; appId?: string; appSecret?: string } = {}
): Env {
  return {
    ENVIRONMENT: 'test',
    APP_NAME: 'ARK LEDGER',
    APP_VERSION: '1.0.0',
    APP_URL: 'https://ledger.arksystems.site',
    ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    ARK_TOOLS_DB: db as unknown as D1Database,
    MIFIEL_BASE_URL: overrides.baseUrl ?? BASE,
    MIFIEL_APP_ID: overrides.appId ?? 'app-test',
    MIFIEL_APP_SECRET: overrides.appSecret ?? 'secret-test',
  } as Env;
}

describe('mifielWebhook — POST /api/webhooks/mifiel/:token (fetch simulado)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('token desconocido responde 404 y fetch no se llama', async () => {
    const fetch = mockFetch(jsonRespuesta({ signed_by_all: true }));
    const db = new MockD1();
    db.doc = null;
    const env = crearEnv(db);
    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('token válido: Mifiel signed_by_all → estado firmado, signed_at, firma_firmantes y evento estado_actualizado', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-1',
        original_hash: HASH,
        signed: true,
        signed_by_all: true,
        signed_at: '2026-12-10T12:00:00Z',
        signatures: [
          {
            email: 'ana@example.com',
            signed: true,
            signed_at: '2026-12-10T12:00:00Z',
            tax_id: 'EKU9003173C9',
          },
        ],
      })
    );
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    db.firmantes = [
      {
        documento_id: 'doc-1',
        orden: 1,
        nombre: 'Ana',
        email: 'ana@example.com',
        rfc_enmascarado: 'XAX0******ABC',
        signed: 0,
        signed_at: null,
      },
    ];
    const env = crearEnv(db);

    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(200);
    expect(await res?.json()).toMatchObject({ ok: true });

    expect(db.doc.estado).toBe('firmado');
    expect(db.doc.signed_at).toBe('2026-12-10T12:00:00Z');
    expect(db.firmantes[0].signed).toBe(1);

    const eventos = db.eventos.filter((e) => e.tipo === 'estado_actualizado');
    expect(eventos).toHaveLength(1);
    expect(eventos[0].actor).toBe('mifiel_webhook');

    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${BASE}/documents/mifiel-1`);
    expect(String(init.headers.get('authorization'))).toMatch(/^APIAuth app-test:/);
  });

  it('no se confía en el cuerpo del aviso: signed_by_all true en el aviso pero Mifiel responde false → queda pendiente', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-1',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    db.firmantes = [
      {
        documento_id: 'doc-1',
        orden: 1,
        nombre: 'Ana',
        email: 'ana@example.com',
        rfc_enmascarado: 'XAX0******ABC',
        signed: 0,
        signed_at: null,
      },
    ];
    const env = crearEnv(db);

    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(200);
    expect(db.doc.estado).toBe('pendiente');
    expect(db.firmantes[0].signed).toBe(0);
    expect(db.eventos.filter((e) => e.tipo === 'estado_actualizado')).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('Mifiel devuelve original_hash distinto → huella_no_coincide, evento con ambas huellas, no firmado', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-1',
        original_hash: OTRO_HASH,
        signed: true,
        signed_by_all: true,
        signed_at: '2026-12-10T12:00:00Z',
        signatures: [],
      })
    );
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    const env = crearEnv(db);

    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, {}),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(200);
    expect(db.doc.estado).toBe('huella_no_coincide');
    expect(db.doc.signed_at).toBeNull();
    const evento = db.eventos.find((e) => e.tipo === 'huella_no_coincide');
    expect(evento).toBeDefined();
    const detalle = JSON.parse(evento.detalle);
    expect(detalle.original_hash_guardado).toBe(HASH);
    expect(detalle.original_hash_mifiel).toBe(OTRO_HASH);
    expect(db.eventos.filter((e) => e.tipo === 'estado_actualizado')).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('idempotente: repetir el mismo aviso no duplica evento de cambio de estado', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-1',
        original_hash: HASH,
        signed: true,
        signed_by_all: true,
        signed_at: '2026-12-10T12:00:00Z',
        signatures: [
          {
            email: 'ana@example.com',
            signed: true,
            signed_at: '2026-12-10T12:00:00Z',
            tax_id: 'EKU9003173C9',
          },
        ],
      })
    );
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    db.firmantes = [
      {
        documento_id: 'doc-1',
        orden: 1,
        nombre: 'Ana',
        email: 'ana@example.com',
        rfc_enmascarado: 'XAX0******ABC',
        signed: 0,
        signed_at: null,
      },
    ];
    const env = crearEnv(db);

    await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );
    await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );

    expect(db.eventos.filter((e) => e.tipo === 'estado_actualizado')).toHaveLength(1);
    expect(db.doc.estado).toBe('firmado');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('sin header Origin el POST al webhook pasa (endpoint público)', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-1',
        original_hash: HASH,
        signed: true,
        signed_by_all: true,
        signed_at: '2026-12-10T12:00:00Z',
        signatures: [],
      })
    );
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    const env = crearEnv(db);

    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, { signed_by_all: true }),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(200);
    expect(await res?.json()).toMatchObject({ ok: true });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('Mifiel falla → responde 200 ok y registra error_mifiel sin provocar reintentos', async () => {
    const fetch = mockFetch(new Response(null, { status: 502 }));
    const db = new MockD1();
    db.doc = {
      id: 'doc-1',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-1',
      nombre: 'Contrato',
      original_hash: HASH,
      estado: 'pendiente',
      signed_at: null,
      callback_token_hash: await sha256(TOKEN),
    };
    const env = crearEnv(db);

    const res = await handleMifielWebhook(
      solicitud(`/api/webhooks/mifiel/${TOKEN}`, {}),
      env,
      corsHeaders
    );
    expect(res?.status).toBe(200);
    expect(await res?.json()).toMatchObject({ ok: true });
    expect(db.eventos.filter((e) => e.tipo === 'error_mifiel')).toHaveLength(1);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
