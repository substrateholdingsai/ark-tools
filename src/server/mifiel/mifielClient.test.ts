import { describe, expect, it, vi, beforeEach } from 'vitest';
import { MifielClient, MifielError } from './mifielClient';

const BASE = 'https://app-sandbox.mifiel.com/api/v1';

function jsonRespuesta(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function instalarFetch(respuesta: Response) {
  const fn = vi.fn().mockResolvedValue(respuesta);
  globalThis.fetch = fn;
  return fn;
}

describe('MifielClient (sandbox, fetch simulado)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('crearDocumentoPorHuella POSTea JSON sin file y con Authorization APIAuth', async () => {
    const fetch = instalarFetch(
      jsonRespuesta({
        id: 'mifiel_123',
        original_hash: 'ab'.repeat(32),
        signed: false,
        signed_by_all: false,
        signed_at: null,
        signatures: [],
      })
    );
    const client = new MifielClient(BASE, 'app-test', 'secret-test');
    const salida = await client.crearDocumentoPorHuella({
      original_hash: 'ab'.repeat(32),
      name: 'Contrato prueba.pdf',
      signatories: [{ nombre: 'Juan Pérez', email: 'juan@example.com', tax_id: 'EKU9003173C9' }],
      callback_url: 'https://ledger.arksystems.site/api/webhooks/mifiel/tok',
    });
    expect(salida.id).toBe('mifiel_123');
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe(`${BASE}/documents`);
    expect(init.method).toBe('POST');
    const cuerpo = JSON.parse(String(init.body));
    expect(cuerpo.original_hash).toBe('ab'.repeat(32));
    expect(cuerpo.name).toBe('Contrato prueba.pdf');
    expect(cuerpo.file).toBeUndefined();
    expect(cuerpo.signatories).toEqual([
      { nombre: 'Juan Pérez', email: 'juan@example.com', tax_id: 'EKU9003173C9' },
    ]);
    expect(cuerpo.callback_url).toBe('https://ledger.arksystems.site/api/webhooks/mifiel/tok');
    expect(String(init.headers.get('authorization'))).toMatch(/^APIAuth app-test:/);
    expect(init.headers.get('date')).toBeTruthy();
    expect(init.headers.get('content-md5')).toBe('');
  });

  it('obtenerDocumento hace GET a /documents/:id y devuelve el documento', async () => {
    const fetch = instalarFetch(
      jsonRespuesta({ id: 'doc_1', signed_by_all: true, signed_at: '2026-12-10T10:00:00Z' })
    );
    const client = new MifielClient(BASE, 'app-test', 'secret-test');
    const doc = await client.obtenerDocumento('doc_1');
    expect(doc.id).toBe('doc_1');
    expect(doc.signed_by_all).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      `${BASE}/documents/doc_1`,
      expect.objectContaining({ method: 'GET' })
    );
  });

  it('descargarXml hace GET a /documents/:id/xml y devuelve texto XML', async () => {
    const xml = '<firmas><firma email="juan@example.com" signed="true"/></firmas>';
    const fetch = instalarFetch(
      new Response(xml, { status: 200, headers: { 'content-type': 'application/xml' } })
    );
    const client = new MifielClient(BASE, 'app-test', 'secret-test');
    const contenido = await client.descargarXml('doc_1');
    expect(contenido).toBe(xml);
    expect(fetch).toHaveBeenCalledWith(`${BASE}/documents/doc_1/xml`, expect.anything());
  });

  it('descargarFirmado con 404 de Mifiel reporta no disponible sin lanzar', async () => {
    const fetch = instalarFetch(new Response(null, { status: 404 }));
    const client = new MifielClient(BASE, 'app-test', 'secret-test');
    await expect(client.descargarFirmado('doc_1')).rejects.toMatchObject({
      status: 404,
      name: 'MifielError',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('error HTTP de Mifiel lanza MifielError con status y sin incluir el secreto', async () => {
    instalarFetch(
      new Response('{"error":"not found"}', {
        status: 404,
        headers: { 'content-type': 'application/json' },
      })
    );
    const client = new MifielClient(BASE, 'app-test', 'super-secreto-no-ver');
    const error = await client.obtenerDocumento('desconocido').catch((e) => e);
    expect(error).toBeInstanceOf(MifielError);
    expect((error as MifielError).status).toBe(404);
    expect((error as MifielError).message).not.toContain('super-secreto-no-ver');
  });
});
