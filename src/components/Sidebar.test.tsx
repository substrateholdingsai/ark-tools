import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

const brand = vi.hoisted(() => ({
  id: 'ark',
  brandName: 'ARK LEDGER',
  headerSubtitle: 'SUITE FISCAL & FINANCIERA MX',
}));

vi.mock('@/config/brand', () => ({ currentBrand: brand }));
vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { email: 'contador@example.test', fullName: 'Contador Prueba' },
    tenantName: 'Despacho Prueba',
    tenants: [{ id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' }],
    organization: { id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' },
    switchTenant: vi.fn(),
    platformRole: 'user',
  }),
}));
vi.mock('./team/TeamModal', () => ({ TeamModal: () => null }));

describe('Sidebar', () => {
  beforeEach(() => {
    brand.id = 'ark';
    brand.brandName = 'ARK LEDGER';
    brand.headerSubtitle = 'SUITE FISCAL & FINANCIERA MX';
  });

  it('marca el elemento activo con aria-current="page"', () => {
    render(
      <Sidebar
        navItems={[
          { id: 'dashboard', label: 'Todas' },
          { id: 'fiscal', label: 'Fiscal' },
        ]}
        activeId="fiscal"
        onNavigate={vi.fn()}
        open
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('button', { name: 'Fiscal' })).toHaveAttribute('aria-current', 'page');
  });

  it('muestra el nombre de la marca CANACO activa', () => {
    brand.id = 'canaco_merida';
    brand.brandName = 'CANACO SERVYTUR MÉRIDA';
    brand.headerSubtitle = 'PORTAL DEL ASOCIADO & SUITE FISCAL';

    render(
      <Sidebar
        navItems={[{ id: 'dashboard', label: 'Todas' }]}
        activeId="dashboard"
        onNavigate={vi.fn()}
        open
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('CANACO SERVYTUR MÉRIDA')).toBeInTheDocument();
  });
});
