import { describe, expect, it, vi, beforeEach } from 'vitest';
import { handleFirmaApiRequest } from './firmaApi';
import { sha256 } from '../auth';
import type { Env } from '../../index';
import type { AuthPrincipal } from '../auth';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Authorization, x-tenant-id, X-Tenant-ID, Date, Content-MD5',
};

const HASH = 'ab'.repeat(32); // 64 caracteres hex minúsculas

const owner: AuthPrincipal = {
  id: 'user-owner-1',
  email: 'owner@despacho-a.test',
  fullName: 'Dueño Despacho A',
  platformRole: 'user',
};
const invitado: AuthPrincipal = {
  id: 'user-invitado',
  email: 'invitado@despacho-a.test',
  fullName: 'Invitado Despacho A',
  platformRole: 'user',
};
const externo: AuthPrincipal = {
  id: 'user-externo',
  email: 'otro@despacho-b.test',
  fullName: 'Otro Despacho',
  platformRole: 'user',
};

function solicitud(
  method: string,
  pathname: string,
  body?: unknown,
  headers?: Record<string, string>
): Request {
  return new Request(`https://ledger.arksystems.site${pathname}`, {
    method,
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
  docs: any[] = [];
  firmantes: any[] = [];
  eventos: any[] = [];
  members: any[] = [
    {
      id: 'tenant-a',
      name: 'Despacho A',
      slug: 'despacho-a',
      role: 'owner',
      user_id: 'user-owner-1',
    },
    {
      id: 'tenant-a',
      name: 'Despacho A',
      slug: 'despacho-a',
      role: 'member',
      user_id: 'user-invitado',
    },
  ];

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
            if (key.startsWith('INSERT INTO firma_documentos')) {
              this.docs.push({
                id: params[0],
                tenant_id: params[1],
                expediente_id: params[2],
                mifiel_document_id: params[3],
                nombre: params[4],
                original_hash: params[5],
                estado: 'pendiente',
                callback_token_hash: params[6],
                signed_at: null,
                xml_sha256: null,
                created_by: params[7],
                created_at: params[8],
                updated_at: params[9],
              });
            } else if (key.startsWith('INSERT INTO firma_firmantes')) {
              this.firmantes.push({
                documento_id: params[0],
                orden: params[1],
                nombre: params[2],
                email: params[3],
                rfc_enmascarado: params[4],
                signed: 0,
                signed_at: null,
              });
            } else if (key.startsWith('INSERT INTO firma_eventos')) {
              this.eventos.push({
                documento_id: params[0],
                tenant_id: params[1],
                tipo: tipoEventoDelSql(key),
                detalle: params[2],
                actor: params[3],
                created_at: params[4],
              });
            } else if (key.startsWith('UPDATE firma_documentos')) {
              if (key.includes('xml_sha256')) {
                const doc = this.docs.find((d) => d.id === params[2] && d.tenant_id === params[3]);
                if (doc) {
                  doc.xml_sha256 = params[0];
                  doc.updated_at = params[1];
                }
              } else {
                const doc = this.docs.find(
                  (d) =>
                    d.id === params[params.length - 2] && d.tenant_id === params[params.length - 1]
                );
                if (doc) {
                  if (key.includes('estado = ?')) {
                    doc.estado = params[0];
                    if (params[1] !== undefined && key.includes('signed_at = ?'))
                      doc.signed_at = params[1];
                  }
                  const updIdx = key.includes('updated_at = ?') ? params.length - 3 : -1;
                  if (updIdx >= 0) doc.updated_at = params[updIdx];
                }
              }
            } else if (key.startsWith('UPDATE firma_firmantes')) {
              const firmante = this.firmantes.find(
                (f) => f.documento_id === params[1] && f.orden === params[2]
              );
              if (firmante) {
                firmante.signed = 1;
                firmante.signed_at = params[0];
              }
            }
            return { success: true, meta: { changes: 1 } };
          },
          all: async () => {
            if (key.startsWith('SELECT t.id')) {
              const m = this.members.find(
                (mem: any) => mem.user_id === params[0] && mem.id === params[1]
              );
              return { results: m ? [m] : [] };
            }
            if (key.includes('FROM firma_documentos') && key.includes('WHERE tenant_id')) {
              return { results: this.docs.filter((d) => d.tenant_id === params[0]) };
            }
            if (key.includes('FROM firma_firmantes')) {
              return { results: this.firmantes.filter((f) => f.documento_id === params[0]) };
            }
            return { results: [] };
          },
          first: async () => {
            if (key.startsWith('SELECT t.id')) {
              const m = this.members.find(
                (mem: any) => mem.user_id === params[0] && mem.id === params[1]
              );
              return m || null;
            }
            if (key.includes('FROM firma_documentos') && key.includes('WHERE id')) {
              return this.docs.find((d) => d.id === params[0] && d.tenant_id === params[1]) || null;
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
  overrides: { baseUrl?: string; appId?: string; appSecret?: string; db?: MockD1 } = {}
): Env {
  const db = overrides.db ?? new MockD1();
  return {
    ENVIRONMENT: 'test',
    APP_NAME: 'ARK LEDGER',
    APP_VERSION: '1.0.0',
    APP_URL: 'https://ledger.arksystems.site',
    COMPANY_NAME: 'ARK Systems',
    COMPANY_EMAIL: 'soporte@mail.arksystems.site',
    SUPPORT_URL: 'https://arksystems.site',
    ASSETS: { fetch: vi.fn() } as unknown as Fetcher,
    ARK_TOOLS_DB: db as unknown as D1Database,
    MIFIEL_BASE_URL: overrides.baseUrl ?? 'https://app-sandbox.mifiel.com/api/v1',
    MIFIEL_APP_ID: overrides.appId ?? 'app-test',
    MIFIEL_APP_SECRET: overrides.appSecret ?? 'secret-test',
  } as Env;
}

const cuerpoValido = {
  tenant_id: 'tenant-a',
  nombre: 'Contrato de servicios',
  original_hash: HASH,
  expediente_id: 'exp-1',
  firmantes: [
    { nombre: 'Ana Pérez', email: 'ana@example.com', rfc: 'EKU9003173C9' },
    { nombre: 'Luis Gómez', email: 'luis@example.com', rfc: 'GODE561231GR8' },
  ],
};

describe('Firma API — handleFirmaApiRequest (fetch simulado)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('sin sesión responde 401 y no llama a Mifiel', async () => {
    const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      crearEnv(),
      corsHeaders,
      null
    );
    expect(res?.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('usuario sin membresía del despacho responde 403 y no llama a Mifiel', async () => {
    const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      crearEnv(),
      corsHeaders,
      externo
    );
    expect(res?.status).toBe(403);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('invitado con membresía sí puede crear', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel_ok',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      crearEnv(),
      corsHeaders,
      invitado
    );
    expect(res?.status).toBe(201);
    const json = (await res?.json()) as any;
    expect(json.ok).toBe(true);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('MIFIEL_BASE_URL de producción responde 403 mifiel_live_disabled y fetch no se llama', async () => {
    const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
    const env = crearEnv({ baseUrl: 'https://www.mifiel.com/api/v1' });
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(403);
    const json = (await res?.json()) as any;
    expect(json.blocked_reason).toBe('mifiel_live_disabled');
    expect(json.error).toContain(
      'Firma en producción deshabilitada hasta aprobación escrita de Pavel.'
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sin credenciales Mifiel responde 503 y fetch no se llama', async () => {
    const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
    const env = crearEnv({ appId: '', appSecret: '' });
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(503);
    expect(await res?.json()).toMatchObject({ error: 'Firma electrónica no configurada.' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('cuerpo con campo prohibido (file, cer, key, password, campo_desconocido) responde 400 y fetch no se llama', async () => {
    for (const campo of ['file', 'cer', 'key', 'password', 'campo_desconocido']) {
      const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
      const res = await handleFirmaApiRequest(
        solicitud('POST', '/api/firma/documentos', { ...cuerpoValido, [campo]: 'valor-prohibido' }),
        crearEnv(),
        corsHeaders,
        owner
      );
      expect(res?.status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    }
  });

  it('firmante con campo desconocido responde 400 y fetch no se llama', async () => {
    const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', {
        ...cuerpoValido,
        firmantes: [{ ...cuerpoValido.firmantes[0], domicilio: 'x' }],
      }),
      crearEnv(),
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('huella inválida (63 caracteres, mayúsculas, no hex) responde 400', async () => {
    for (const [, hash] of [
      ['huella 63 caracteres', 'ab'.repeat(31) + 'a'],
      ['huella mayúsculas', 'AB'.repeat(32)],
      ['huella no hex', 'gg'.repeat(32)],
    ]) {
      const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
      const res = await handleFirmaApiRequest(
        solicitud('POST', '/api/firma/documentos', { ...cuerpoValido, original_hash: hash }),
        crearEnv(),
        corsHeaders,
        owner
      );
      expect(res?.status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    }
  });

  it('reglas de firmantes: vacíos, más de 10, RFC inválido o correo inválido responden 400', async () => {
    for (const [, cuerpo] of [
      ['sin firmantes', { ...cuerpoValido, firmantes: [] }],
      [
        'once firmantes',
        {
          ...cuerpoValido,
          firmantes: Array.from({ length: 11 }, (_, i) => ({
            nombre: `F ${i}`,
            email: `f${i}@example.com`,
            rfc: 'EKU9003173C9',
          })),
        },
      ],
      [
        'RFC 11 caracteres',
        { ...cuerpoValido, firmantes: [{ ...cuerpoValido.firmantes[0], rfc: 'EKU9003173C' }] },
      ],
      [
        'RFC minúsculas',
        { ...cuerpoValido, firmantes: [{ ...cuerpoValido.firmantes[0], rfc: 'eku9003173c9' }] },
      ],
      [
        'correo inválido',
        { ...cuerpoValido, firmantes: [{ ...cuerpoValido.firmantes[0], email: 'no-arroba' }] },
      ],
    ]) {
      const fetch = mockFetch(jsonRespuesta({ id: 'm1' }));
      const res = await handleFirmaApiRequest(
        solicitud('POST', '/api/firma/documentos', cuerpo),
        crearEnv(),
        corsHeaders,
        owner
      );
      expect(res?.status).toBe(400);
      expect(fetch).not.toHaveBeenCalled();
    }
  });

  it('RFC SAT de 12 y 13 caracteres son válidos', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel_ok',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', {
        ...cuerpoValido,
        firmantes: [{ nombre: 'Ana', email: 'ana@example.com', rfc: 'EKU9003173C9' }],
      }),
      crearEnv(),
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(201);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('alta correcta: fila pendiente, RFC enmascarado, evento creado, callback_url con token base64url y solo sha256(token) en D1', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-doc-1',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const db = new MockD1();
    const env = crearEnv({ db });
    const res = await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(201);

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${env.MIFIEL_BASE_URL}/documents`);
    const cuerpo = JSON.parse(String(init.body));
    expect(cuerpo.file).toBeUndefined();
    expect(cuerpo.original_hash).toBe(HASH);
    expect(cuerpo.name).toBe('Contrato de servicios');
    expect(cuerpo.signatories).toEqual([
      { name: 'Ana Pérez', email: 'ana@example.com', tax_id: 'EKU9003173C9' },
      { name: 'Luis Gómez', email: 'luis@example.com', tax_id: 'GODE561231GR8' },
    ]);
    const token = cuerpo.callback_url.split('/').pop();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(cuerpo.callback_url).toBe(`${env.APP_URL}/api/webhooks/mifiel/${token}`);

    expect(db.docs).toHaveLength(1);
    const doc = db.docs[0];
    expect(doc.estado).toBe('pendiente');
    expect(doc.mifiel_document_id).toBe('mifiel-doc-1');
    expect(doc.nombre).toBe('Contrato de servicios');
    expect(doc.original_hash).toBe(HASH);
    expect(doc.callback_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(doc.callback_token_hash).toBe(await sha256(token!));

    expect(db.firmantes).toHaveLength(2);
    expect(db.firmantes[0].rfc_enmascarado).toBe('EKU9*****3C9');
    expect(db.firmantes[1].rfc_enmascarado).toBe('GODE******GR8');
    expect(db.firmantes.every((f) => f.signed === 0 && f.signed_at === null)).toBe(true);
    expect(db.firmantes[0].email).toBe('ana@example.com');
    expect(db.firmantes[0].nombre).toBe('Ana Pérez');
    for (const prohibido of ['EKU9003173C9', 'GODE561231GR8']) {
      expect(JSON.stringify(db.firmantes)).not.toContain(prohibido);
    }

    expect(db.eventos).toHaveLength(1);
    expect(db.eventos[0].tipo).toBe('creado');
    expect(db.eventos[0].actor).toBe('user-owner-1');
    const detalle = JSON.parse(db.eventos[0].detalle);
    expect(detalle.mifiel_document_id).toBe('mifiel-doc-1');
    expect(detalle.firmantes).toBe(2);

    const json = (await res?.json()) as any;
    expect(json.ok).toBe(true);
    expect(json.documento.estado).toBe('pendiente');
    expect(json.documento.mifiel_document_id).toBe('mifiel-doc-1');
    expect(json.documento.callback_token_hash).toBeUndefined();
  });

  it('listar devuelve solo documentos del despacho propio (últimos 50)', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'm',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const db = new MockD1();
    const env = crearEnv({ db });
    await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', { ...cuerpoValido }),
      env,
      corsHeaders,
      owner
    );
    await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', { ...cuerpoValido, nombre: 'Segundo' }),
      env,
      corsHeaders,
      owner
    );
    db.docs.push({ id: 'doc-b', tenant_id: 'tenant-b', nombre: 'Ajeno', estado: 'pendiente' });

    fetch.mockClear();
    const res = await handleFirmaApiRequest(
      solicitud('GET', '/api/firma/documentos?tenant_id=tenant-a'),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(200);
    const json = (await res?.json()) as any;
    expect(json.documentos ?? []).toHaveLength(2);
    expect(json.documentos.every((d: any) => d.tenant_id === 'tenant-a')).toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('ver estado de documento ajeno del otro despacho responde 404', async () => {
    const db = new MockD1();
    const env = crearEnv({ db });
    db.docs.push({
      id: 'doc-b',
      tenant_id: 'tenant-b',
      mifiel_document_id: 'mifiel-b',
      nombre: 'Ajeno',
      original_hash: HASH,
      estado: 'pendiente',
    });

    const res = await handleFirmaApiRequest(
      solicitud('GET', '/api/firma/documentos/doc-b?tenant_id=tenant-a'),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(404);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('ver estado propio refresca contra Mifiel si está pendiente y devuelve firmantes', async () => {
    const fetch = mockFetch(
      jsonRespuesta({
        id: 'mifiel-a',
        original_hash: HASH,
        signed: true,
        signed_by_all: true,
        signed_at: '2026-12-10T10:00:00Z',
        signatures: [
          {
            email: 'ana@example.com',
            signed: true,
            signed_at: '2026-12-10T10:00:00Z',
            tax_id: 'EKU9003173C9',
          },
        ],
      })
    );
    const db = new MockD1();
    const env = crearEnv({ db });
    await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', cuerpoValido),
      env,
      corsHeaders,
      owner
    );
    const docId = db.docs[0].id;
    const mifielId = db.docs[0].mifiel_document_id;

    const res = await handleFirmaApiRequest(
      solicitud('GET', `/api/firma/documentos/${docId}?tenant_id=tenant-a`),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(200);
    const json = (await res?.json()) as any;
    expect(json.documento.estado).toBe('firmado');
    expect(json.documento.signed_at).toBe('2026-12-10T10:00:00Z');
    expect(json.firmantes).toHaveLength(2);
    expect(json.firmantes[0].signed).toBe(1);
    expect(fetch).toHaveBeenCalledWith(
      `${env.MIFIEL_BASE_URL}/documents/${mifielId}`,
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('GET :id/xml hace proxy a Mifiel, devuelve application/xml con Cache-Control no-store y registra evento descarga_xml con SHA-256', async () => {
    const xml = '<firmas><firma email="ana@example.com" signed="true"/></firmas>';
    const fetch = vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/xml')) {
        return new Response(xml, { status: 200, headers: { 'content-type': 'application/xml' } });
      }
      return jsonRespuesta({
        id: 'mifiel-xml-1',
        original_hash: HASH,
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      });
    });
    globalThis.fetch = fetch;
    const db = new MockD1();
    const env = crearEnv({ db });
    await handleFirmaApiRequest(
      solicitud('POST', '/api/firma/documentos', {
        ...cuerpoValido,
        firmantes: [cuerpoValido.firmantes[0]],
      }),
      env,
      corsHeaders,
      owner
    );
    const docId = db.docs[0].id;
    const mifielId = db.docs[0].mifiel_document_id;

    const res = await handleFirmaApiRequest(
      solicitud('GET', `/api/firma/documentos/${docId}/xml?tenant_id=tenant-a`),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(200);
    expect(res?.headers.get('content-type')).toBe('application/xml');
    expect(res?.headers.get('cache-control')).toBe('no-store');
    expect(await res?.text()).toBe(xml);

    const [url, init] = fetch.mock.calls[1]!;
    expect(url).toBe(`${env.MIFIEL_BASE_URL}/documents/${mifielId}/xml`);
    expect(String(init.headers.get('authorization'))).toMatch(/^APIAuth app-test:/);

    const eventosXml = db.eventos.filter((e) => e.tipo === 'descarga_xml');
    expect(eventosXml).toHaveLength(1);
    expect(JSON.parse(eventosXml[0].detalle).xml_sha256).toBe(await sha256(xml));
    expect(db.docs[0].xml_sha256).toBe(await sha256(xml));
  });

  it('GET :id/firmado con 404 de Mifiel reporta no disponible en modo huella', async () => {
    const fetch = mockFetch(new Response(null, { status: 404 }));
    const db = new MockD1();
    const env = crearEnv({ db });
    db.docs.push({
      id: 'doc-f',
      tenant_id: 'tenant-a',
      mifiel_document_id: 'mifiel-f',
      nombre: 'X',
      original_hash: HASH,
      estado: 'pendiente',
    });
    const docId = 'doc-f';

    const res = await handleFirmaApiRequest(
      solicitud('GET', `/api/firma/documentos/${docId}/firmado?tenant_id=tenant-a`),
      env,
      corsHeaders,
      owner
    );
    expect(res?.status).toBe(200);
    const json = (await res?.json()) as any;
    expect(json.disponible).toBe(false);
    expect(json.motivo).toBe('no disponible en modo huella');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
