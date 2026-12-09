import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminPanel } from './AdminPanel';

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
      getOverview: vi.fn().mockResolvedValue({
        counts: {
          totalTenants: 1,
          totalUsers: 1,
          totalClients: 0,
          totalExpedientes: 0,
          totalLedgerEntries: 0,
        },
        systemHealth: { aiWorkers: true, resendEmail: true, clipPayments: true },
        recentUsers: [],
        recentTenants: [],
      }),
      getUsers: vi.fn().mockResolvedValue([]),
      getTenants: vi.fn().mockResolvedValue([]),
    },
  },
}));

vi.mock('./LeadsApp', () => ({
  default: () => <div data-testid="leads-app" role="region" aria-label="CRM Prospectos" />,
}));

function renderAdminPanel(initialTab?: 'overview' | 'tenants' | 'users' | 'leads' | 'canaco') {
  return render(<AdminPanel onBack={vi.fn()} initialTab={initialTab} />);
}

describe('AdminPanel initialTab', () => {
  beforeEach(() => {
    auth.user = {
      id: 'admin-1',
      email: 'super@ark.tools',
      fullName: 'Super Admin',
      platform_role: 'super_admin' as const,
    };
    auth.platformRole = 'super_admin';
  });

  it('sin initialTab: la pestaña activa es overview (MÉTRICAS & SALUD)', async () => {
    renderAdminPanel();

    await waitFor(() => expect(screen.getByText(/Métricas y salud/i)).toBeInTheDocument());

    const overviewTab = screen.getByRole('tab', { name: /Métricas y salud/i });
    expect(overviewTab).toHaveAttribute('aria-selected', 'true');
  });

  it('initialTab="leads": la pestaña CRM PROSPECTOS está activa y renderiza LeadsApp', async () => {
    renderAdminPanel('leads');

    await waitFor(() => expect(screen.getByText(/CRM de prospectos/i)).toBeInTheDocument());

    const leadsTab = screen.getByRole('tab', { name: /CRM de prospectos/i });
    expect(leadsTab).toHaveAttribute('aria-selected', 'true');

    expect(screen.getByTestId('leads-app')).toBeInTheDocument();
  });
});
