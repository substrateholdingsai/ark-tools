import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminPanel } from './AdminPanel';

const mocks = vi.hoisted(() => ({
  getOverview: vi.fn(),
  getUsers: vi.fn(),
  getTenants: vi.fn(),
  updateUserRole: vi.fn(),
}));

const auth = vi.hoisted(() => ({
  user: {
    id: 'admin-1',
    email: 'super@ark.tools',
    fullName: 'Super Admin',
    platform_role: 'super_admin' as const,
  },
  tenantName: 'Despacho Prueba',
  tenants: [{ id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' as const }],
  organization: { id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' as const },
  orgRole: 'owner' as 'owner' | 'admin' | 'member' | null,
  switchTenant: () => {},
  signOut: (() => Promise.resolve()) as () => Promise<void>,
  platformRole: 'super_admin',
}));

vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    admin: {
      getOverview: mocks.getOverview,
      getUsers: mocks.getUsers,
      getTenants: mocks.getTenants,
      updateUserRole: mocks.updateUserRole,
    },
  },
}));

vi.mock('./LeadsApp', () => ({
  default: () => <div data-testid="leads-app" role="region" aria-label="CRM Prospectos" />,
}));

const overview = {
  counts: {
    totalTenants: 2,
    totalUsers: 3,
    verifiedUsers: 2,
    totalClients: 7,
    totalExpedientes: 5,
    totalLedgerEntries: 9,
  },
  recentUsers: [
    {
      id: 'u-ana',
      email: 'ana@despacho.mx',
      full_name: 'Ana Ruiz',
      platform_role: 'user',
      created_at: '2026-01-15T00:00:00.000Z',
      email_verified_at: 1768435200000,
    },
    {
      id: 'u-luis',
      email: 'luis@despacho.mx',
      full_name: null,
      platform_role: 'super_admin',
      created_at: '2026-02-01T00:00:00.000Z',
      email_verified_at: null,
    },
  ],
  recentTenants: [
    {
      id: 't-aguila',
      name: 'Despacho Águila',
      slug: 'aguila',
      created_at: '2026-01-10T00:00:00.000Z',
      member_count: 2,
    },
    {
      id: 't-montes',
      name: 'Bufete Montes',
      slug: 'montes',
      created_at: '2026-03-05T00:00:00.000Z',
      member_count: 1,
    },
  ],
  systemHealth: {
    database: 'ok',
    aiWorkers: true,
    resendEmail: true,
    clipPayments: false,
    environment: 'production',
    appVersion: 'test',
    timestamp: '2026-12-09T00:00:00.000Z',
  },
};

const tenants = [
  {
    id: 't-aguila',
    name: 'Despacho Águila',
    slug: 'aguila',
    created_at: '2026-01-10T00:00:00.000Z',
    member_count: 4,
    client_count: 12,
    expediente_count: 8,
  },
  {
    id: 't-montes',
    name: 'Bufete Montes',
    slug: 'montes',
    created_at: '2026-03-05T00:00:00.000Z',
    member_count: 2,
    client_count: 3,
    expediente_count: 1,
  },
];

const users = [
  {
    id: 'u-ana',
    email: 'ana@despacho.mx',
    full_name: 'Ana Ruiz',
    platform_role: 'user' as const,
    created_at: '2026-01-15T00:00:00.000Z',
    email_verified_at: 1768435200000,
    tenants: [{ id: 't-aguila', name: 'Despacho Águila', role: 'owner' }],
  },
  {
    id: 'u-luis',
    email: 'luis@despacho.mx',
    full_name: 'Luis Prado',
    platform_role: 'super_admin' as const,
    created_at: '2026-02-01T00:00:00.000Z',
    email_verified_at: null,
    tenants: [],
  },
  {
    id: 'u-maria',
    email: 'maria@despacho.mx',
    full_name: 'María Sol',
    platform_role: 'user' as const,
    created_at: '2026-04-01T00:00:00.000Z',
    email_verified_at: 1775001600000,
    tenants: [],
  },
];

function tilePorEtiqueta(label: string): HTMLElement {
  const tile = screen.getByText(label).closest('div')?.parentElement;
  if (!tile) throw new Error(`Tile no encontrado para: ${label}`);
  return tile;
}

async function renderPanel() {
  render(<AdminPanel onBack={vi.fn()} />);
  await screen.findByRole('tab', { name: 'Despachos (2)' });
}

describe('AdminPanel render', () => {
  beforeEach(() => {
    mocks.getOverview.mockResolvedValue(overview);
    mocks.getUsers.mockResolvedValue(users);
    mocks.getTenants.mockResolvedValue(tenants);
    mocks.updateUserRole.mockResolvedValue({ message: 'Rol actualizado' });
  });

  it('encabezado: título, chip ROOT y exactamente 2 botones', async () => {
    await renderPanel();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Consola Super Admin' })
    ).toBeInTheDocument();
    expect(screen.getByText('Root', { exact: true })).toBeInTheDocument();

    const volver = screen.getByRole('button', { name: /Volver al Dashboard/ });
    let header: HTMLElement = volver;
    while (
      header.parentElement &&
      !(
        header.textContent?.includes('Volver al Dashboard') &&
        header.textContent?.includes('Recargar')
      )
    ) {
      header = header.parentElement;
    }
    expect(header.textContent).toContain('Volver al Dashboard');
    expect(header.textContent).toContain('Recargar');
    expect(within(header).getAllByRole('button')).toHaveLength(2);
  });

  it('pestañas con conteos y nombres exactos', async () => {
    await renderPanel();

    expect(screen.getByRole('tab', { name: 'Métricas y salud' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Despachos (2)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Usuarios (3)' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'CRM de prospectos' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'CANACO Mérida' })).toBeInTheDocument();
  });

  it('KPIs del overview con valores y subtextos', async () => {
    await renderPanel();

    await waitFor(() =>
      expect(within(tilePorEtiqueta('Despachos')).getByText('2')).toBeInTheDocument()
    );
    expect(within(tilePorEtiqueta('Despachos')).getByText('Organizaciones')).toBeInTheDocument();

    expect(within(tilePorEtiqueta('Usuarios')).getByText('3')).toBeInTheDocument();
    expect(within(tilePorEtiqueta('Usuarios')).getByText('2 verificados')).toBeInTheDocument();

    expect(within(tilePorEtiqueta('Clientes')).getByText('7')).toBeInTheDocument();
    expect(within(tilePorEtiqueta('Clientes')).getByText('En catálogos D1')).toBeInTheDocument();

    expect(within(tilePorEtiqueta('Expedientes')).getByText('5')).toBeInTheDocument();
    expect(
      within(tilePorEtiqueta('Expedientes')).getByText('Archivados (Folio de Integridad)')
    ).toBeInTheDocument();

    expect(within(tilePorEtiqueta('Ledger')).getByText('9')).toBeInTheDocument();
    expect(within(tilePorEtiqueta('Ledger')).getByText('Asientos auditables')).toBeInTheDocument();

    expect(within(tilePorEtiqueta('Adopción')).getByText('100%')).toBeInTheDocument();
    expect(
      within(tilePorEtiqueta('Adopción')).getByText('Multi-Tenant Nativo')
    ).toBeInTheDocument();
  });

  it('salud de infraestructura con textos exactos', async () => {
    await renderPanel();

    expect(screen.getByText('Operativo (Dallas WNAM)')).toBeInTheDocument();
    expect(screen.getByText('Llama 3.3 70B Activo')).toBeInTheDocument();
    expect(screen.getByText('Resend (mail.arksystems.site)')).toBeInTheDocument();
    expect(screen.getByText('Modo Simulación')).toBeInTheDocument();
  });

  it('recientes: usuarios y despachos del overview', async () => {
    await renderPanel();

    expect(screen.getByText('Ana Ruiz')).toBeInTheDocument();
    expect(screen.getAllByText('ana@despacho.mx').length).toBeGreaterThan(0);
    expect(screen.getByText('Sin nombre')).toBeInTheDocument();
    expect(screen.getByText('Despacho Águila')).toBeInTheDocument();
    expect(screen.getByText('Bufete Montes')).toBeInTheDocument();
    expect(screen.getByText('2 miembro(s)')).toBeInTheDocument();
    expect(screen.getByText('1 miembro(s)')).toBeInTheDocument();
  });

  it('pestaña despachos: encabezado + 2 filas con conteos', async () => {
    await renderPanel();

    fireEvent.click(await screen.findByRole('tab', { name: 'Despachos (2)' }));

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3));
    expect(screen.getByText('Despacho')).toBeInTheDocument();
    expect(screen.getByText('Slug')).toBeInTheDocument();
    expect(screen.getByText('Fecha Alta')).toBeInTheDocument();

    const filaAguila = screen.getByText('Despacho Águila').closest('tr');
    if (!filaAguila) throw new Error('Fila Despacho Águila no encontrada');
    expect(within(filaAguila).getByText('12')).toBeInTheDocument();
    expect(within(filaAguila).getByText('8')).toBeInTheDocument();

    const filaMontes = screen.getByText('Bufete Montes').closest('tr');
    if (!filaMontes) throw new Error('Fila Bufete Montes no encontrada');
    expect(within(filaMontes).getByText('3')).toBeInTheDocument();
    expect(within(filaMontes).getByText('1')).toBeInTheDocument();
  });

  it('pestaña usuarios: encabezado + 3 filas, roles y acciones', async () => {
    await renderPanel();

    fireEvent.click(await screen.findByRole('tab', { name: 'Usuarios (3)' }));

    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(4));
    expect(screen.getByText('Despacho(s)')).toBeInTheDocument();
    expect(screen.getByText('Estado Email')).toBeInTheDocument();
    expect(screen.getByText('Rol Plataforma')).toBeInTheDocument();
    expect(screen.getByText('Registro')).toBeInTheDocument();
    expect(screen.getByText('Acción')).toBeInTheDocument();

    expect(screen.getByText('ana@despacho.mx')).toBeInTheDocument();
    expect(screen.getByText('luis@despacho.mx')).toBeInTheDocument();
    expect(screen.getByText('maria@despacho.mx')).toBeInTheDocument();

    expect(screen.getAllByText('SUPER ADMIN', { exact: true })).toHaveLength(1);

    const tbody = screen.getByText('ana@despacho.mx').closest('tbody');
    if (!tbody) throw new Error('tbody no encontrado');
    expect(within(tbody).getAllByText('Usuario', { exact: true })).toHaveLength(2);

    expect(screen.getByText('Despacho Águila (owner)')).toBeInTheDocument();
    expect(screen.getAllByText('Hacer Admin')).toHaveLength(2);
    expect(screen.getAllByText('Quitar Admin')).toHaveLength(1);
  });
});
