import { beforeEach, describe, expect, it, vi } from 'vitest';
import { XML_DESCUADRADO, XML_VALIDO, d1ConMigracion, filas } from './cfdiValidacion.testkit';

vi.mock('./auth', () => ({
  requireTenantMembership: vi.fn(),
}));

import { requireTenantMembership } from './auth';
import { handleCfdiValidacionApiRequest } from './cfdiValidacionApi';

const membership = requireTenantMembership as unknown as ReturnType<typeof vi.fn>;
const PRINCIPAL = {
  id: 'user-1',
  email: 'contador@example.com',
  fullName: 'Contador',
  platformRole: 'user' as const,
};
const CORS = { 'Access-Control-Allow-Origin': '*' };

function post(body: unknown, path = '/api/cfdi/validar'): Request {
  return new Request(`https://ark.test${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('API web del validador CFDI', () => {
  beforeEach(() => {
    membership.mockReset();
    membership.mockResolvedValue({ id: 'despacho-1', name: 'D', slug: 'd', role: 'owner' });
  });

  it('ignora rutas ajenas', async () => {
    const res = await handleCfdiValidacionApiRequest(
      new Request('https://ark.test/api/otra'),
      {} as any,
      CORS,
      PRINCIPAL
    );
    expect(res).toBeNull();
  });

  it('pide sesión', async () => {
    const res = await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'despacho-1', xml: XML_VALIDO }),
      {} as any,
      CORS,
      null
    );
    expect(res?.status).toBe(401);
  });

  it('pide pertenencia al despacho', async () => {
    membership.mockResolvedValue(null);
    const { sqlite, db } = d1ConMigracion();
    const res = await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'otro', xml: XML_VALIDO }),
      { DB: db } as any,
      CORS,
      PRINCIPAL
    );
    expect(res?.status).toBe(403);
    expect(filas(sqlite)).toHaveLength(0);
  });

  it('valida, responde el dictamen y registra origen web con el usuario', async () => {
    const { sqlite, db } = d1ConMigracion();
    const res = await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'despacho-1', xml: XML_VALIDO }),
      { DB: db } as any,
      CORS,
      PRINCIPAL
    );
    expect(res?.status).toBe(200);
    const data = (await res!.json()) as any;
    expect(data.estatus).toBe('aprobado');
    expect(data.registro.guardado).toBe(true);
    expect(membership).toHaveBeenCalledWith(expect.anything(), PRINCIPAL, 'despacho-1');

    const rows = filas(sqlite);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: data.registro.id,
      tenant_id: 'despacho-1',
      origen: 'web',
      user_id: 'user-1',
      key_id: null,
      rfc_emisor_mask: 'EKU******3C9',
    });
    expect(JSON.stringify(rows)).not.toContain('ESCUELA KEMPER');
  });

  it('acepta el despacho por encabezado', async () => {
    const { db } = d1ConMigracion();
    const req = new Request('https://ark.test/api/cfdi/validar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Tenant-ID': 'despacho-1' },
      body: JSON.stringify({ xml: XML_VALIDO }),
    });
    const res = await handleCfdiValidacionApiRequest(req, { DB: db } as any, CORS, PRINCIPAL);
    expect(res?.status).toBe(200);
  });

  it('rechaza falta de despacho, JSON inválido y xml vacío', async () => {
    const env = { DB: d1ConMigracion().db } as any;
    expect(
      (await handleCfdiValidacionApiRequest(post({ xml: XML_VALIDO }), env, CORS, PRINCIPAL))
        ?.status
    ).toBe(400);
    expect(
      (await handleCfdiValidacionApiRequest(post('{no json'), env, CORS, PRINCIPAL))?.status
    ).toBe(400);
    expect(
      (
        await handleCfdiValidacionApiRequest(
          post({ tenant_id: 'despacho-1', xml: '' }),
          env,
          CORS,
          PRINCIPAL
        )
      )?.status
    ).toBe(400);
  });

  it('rechaza cuerpos que declaran más del tope', async () => {
    const req = new Request('https://ark.test/api/cfdi/validar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(50_000_000) },
      body: '{}',
    });
    const res = await handleCfdiValidacionApiRequest(req, {} as any, CORS, PRINCIPAL);
    expect(res?.status).toBe(413);
  });

  it('solo acepta POST para validar y GET para listar', async () => {
    const getValidar = await handleCfdiValidacionApiRequest(
      new Request('https://ark.test/api/cfdi/validar?tenant_id=despacho-1'),
      {} as any,
      CORS,
      PRINCIPAL
    );
    expect(getValidar?.status).toBe(405);
    const postLista = await handleCfdiValidacionApiRequest(
      post({}, '/api/cfdi/validaciones'),
      {} as any,
      CORS,
      PRINCIPAL
    );
    expect(postLista?.status).toBe(405);
  });

  it('lista las validaciones del despacho, más recientes primero, sin otros despachos', async () => {
    const { db } = d1ConMigracion();
    const env = { DB: db } as any;
    await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'despacho-1', xml: XML_VALIDO }),
      env,
      CORS,
      PRINCIPAL
    );
    await new Promise((r) => setTimeout(r, 5));
    await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'despacho-1', xml: XML_DESCUADRADO }),
      env,
      CORS,
      PRINCIPAL
    );
    await handleCfdiValidacionApiRequest(
      post({ tenant_id: 'despacho-2', xml: XML_VALIDO }),
      env,
      CORS,
      PRINCIPAL
    );

    const res = await handleCfdiValidacionApiRequest(
      new Request('https://ark.test/api/cfdi/validaciones?tenant_id=despacho-1&limit=10'),
      env,
      CORS,
      PRINCIPAL
    );
    expect(res?.status).toBe(200);
    const data = (await res!.json()) as any;
    expect(data.validaciones).toHaveLength(2);
    expect(data.validaciones.map((v: any) => v.estatus)).toEqual(['rechazado', 'aprobado']);
    expect(data.validaciones[0].reglas_falladas).toContainEqual({
      codigo: 'ARIT-01',
      severidad: 'error',
    });
    expect(data.validaciones[0]).not.toHaveProperty('user_id');
  });
});
