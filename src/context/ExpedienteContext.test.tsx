import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { ExpedienteProvider, useExpediente } from '@/context/ExpedienteContext';

function Probe() {
  const ctx = useExpediente();
  return (
    <div>
      loading:{String(ctx.isLoadingClients)} count:{ctx.clients.length} active:
      {ctx.activeClient?.id ?? 'none'}
    </div>
  );
}

describe('ExpedienteContext', () => {
  let clientCalls = 0;
  beforeEach(() => {
    clientCalls = 0;
    window.localStorage.clear();
    window.localStorage.setItem(
      'ark_tools_active_client_ark',
      JSON.stringify({
        id: 'X',
        tenant_id: 'ark',
        nombre: 'X',
        tipo: 'empresa',
        metadata: {},
        updated_at: '2026-01-01',
        salario_diario: 0,
        salario_diario_integrado: 0,
        factor_integracion: 1.049315,
        estado: 'activo',
        created_at: '2026-01-01',
      })
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request) => {
        const u = String(url);
        if (u.includes('/api/auth/session')) {
          return {
            ok: true,
            json: async () => ({
              user: { id: 'u1', email: 'a@b.com', fullName: 'U' },
              tenants: [{ id: 'ark', name: 'Ark', slug: 'ark', role: 'owner' }],
              platformRole: 'user',
            }),
          };
        }
        if (u.includes('/api/clients')) {
          clientCalls += 1;
          return {
            ok: true,
            json: async () => ({
              clients: [
                {
                  id: 'A',
                  tenant_id: 'ark',
                  nombre: 'A',
                  tipo: 'empresa',
                  metadata: {},
                  updated_at: '2026-01-01',
                  salario_diario: 0,
                  salario_diario_integrado: 0,
                  factor_integracion: 1.049315,
                  estado: 'activo',
                  created_at: '2026-01-01',
                },
              ],
            }),
          };
        }
        return { ok: true, json: async () => ({}) };
      })
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('no hace loop de peticiones con cliente activo', async () => {
    render(
      <AuthProvider>
        <ExpedienteProvider>
          <Probe />
        </ExpedienteProvider>
      </AuthProvider>
    );
    await waitFor(() => expect(clientCalls).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 500));
    expect(clientCalls).toBeLessThanOrEqual(2);
  });

  it('isLoadingClients queda false sin pendientes', async () => {
    render(
      <AuthProvider>
        <ExpedienteProvider>
          <Probe />
        </ExpedienteProvider>
      </AuthProvider>
    );
    await waitFor(() => expect(screen.getByText(/loading:false/)).toBeTruthy());
  });
});

describe('ExpedienteContext race', () => {
  it('creacion no es pisada por GET viejo', async () => {
    window.localStorage.clear();
    const clientA = {
      id: 'A',
      tenant_id: 'ark',
      nombre: 'A',
      tipo: 'empresa',
      metadata: {},
      updated_at: '2026-01-01',
      salario_diario: 0,
      salario_diario_integrado: 0,
      factor_integracion: 1.049315,
      estado: 'activo',
      created_at: '2026-01-01',
    };
    window.localStorage.setItem('ark_tools_active_client_ark', JSON.stringify(clientA));

    let resolveFirst: () => void = () => {};
    const firstPromise = new Promise<void>((res) => {
      resolveFirst = res;
    });
    let firstUsed = false;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        const u = String(url);
        if (u.includes('/api/auth/session')) {
          return {
            ok: true,
            json: async () => ({
              user: { id: 'u1', email: 'a@b.com', fullName: 'U' },
              tenants: [{ id: 'ark', name: 'Ark', slug: 'ark', role: 'owner' }],
              platformRole: 'user',
            }),
          };
        }
        if (u.includes('/api/clients')) {
          const method = (init?.method || 'GET').toUpperCase();
          if (method === 'POST') {
            return {
              ok: true,
              json: async () => ({
                client: {
                  id: 'B',
                  tenant_id: 'ark',
                  nombre: 'Dra. Nueva',
                  tipo: 'trabajador',
                  metadata: { sector: 'medicina' },
                  updated_at: '2026-01-02',
                  salario_diario: 0,
                  salario_diario_integrado: 0,
                  factor_integracion: 1.049315,
                  estado: 'activo',
                  created_at: '2026-01-02',
                },
              }),
            };
          }
          if (!firstUsed) {
            firstUsed = true;
            return {
              ok: true,
              json: async () => {
                await firstPromise;
                return { clients: [clientA] };
              },
            };
          }
          return { ok: true, json: async () => ({ clients: [clientA] }) };
        }
        return { ok: true, json: async () => ({}) };
      })
    );

    function Probe() {
      const ctx = useExpediente();
      return (
        <div>
          <button
            onClick={() =>
              void ctx.createClient({ nombre: 'Dra. Nueva', metadata: { sector: 'medicina' } })
            }
          >
            create
          </button>
          <span>active:{ctx.activeClient?.id ?? 'none'}</span>
          <span>loading:{String(ctx.isLoadingClients)}</span>
        </div>
      );
    }

    const { unmount } = render(
      <AuthProvider>
        <ExpedienteProvider>
          <Probe />
        </ExpedienteProvider>
      </AuthProvider>
    );

    await waitFor(() => expect(screen.getByText('loading:true')).toBeTruthy());
    // ensure first get pending; click create
    const btn = screen.getByRole('button', { name: 'create' });
    // wait a tick
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.click(btn);
    await waitFor(() => expect(screen.getByText('active:B')).toBeTruthy());
    // release old GET
    resolveFirst();
    await new Promise((r) => setTimeout(r, 200));
    expect(screen.getByText('active:B')).toBeTruthy();
    await new Promise((r) => setTimeout(r, 500));
    expect(screen.getByText('loading:false')).toBeTruthy();
    unmount();
    vi.unstubAllGlobals();
  });
});
