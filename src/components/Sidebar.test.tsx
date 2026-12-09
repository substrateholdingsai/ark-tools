import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';

const brand = vi.hoisted(() => ({
  id: 'ark',
  brandName: 'ARK LEDGER',
  headerSubtitle: 'SUITE FISCAL & FINANCIERA MX',
}));

const auth = vi.hoisted(() => ({
  user: { email: 'contador@example.test', fullName: 'Contador Prueba' },
  tenantName: 'Despacho Prueba',
  tenants: [{ id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' as const }],
  organization: { id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' as const },
  orgRole: 'owner' as 'owner' | 'admin' | 'member' | null,
  switchTenant: () => {},
  signOut: (() => Promise.resolve()) as () => Promise<void>,
  platformRole: 'user',
}));

const teamModal = vi.hoisted(() => ({ isOpen: false }));

vi.mock('@/config/brand', () => ({ currentBrand: brand }));
vi.mock('@/context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('./team/TeamModal', () => ({
  TeamModal: ({ isOpen }: { isOpen: boolean }) => {
    teamModal.isOpen = isOpen;
    return isOpen ? <div data-testid="team-modal" /> : null;
  },
}));

function renderSidebar(activeId = 'dashboard') {
  return render(
    <Sidebar
      navItems={[
        { id: 'dashboard', label: 'Todas' },
        { id: 'fiscal', label: 'Fiscal' },
      ]}
      activeId={activeId}
      onNavigate={vi.fn()}
      open
      onClose={vi.fn()}
    />
  );
}

describe('Sidebar', () => {
  beforeEach(() => {
    brand.id = 'ark';
    brand.brandName = 'ARK LEDGER';
    brand.headerSubtitle = 'SUITE FISCAL & FINANCIERA MX';
    auth.orgRole = 'owner';
    auth.signOut = vi.fn(() => Promise.resolve());
    teamModal.isOpen = false;
  });

  it('marca el elemento activo con aria-current="page"', () => {
    renderSidebar('fiscal');

    expect(screen.getByRole('button', { name: 'Fiscal' })).toHaveAttribute('aria-current', 'page');
  });

  it('muestra el nombre de la marca CANACO activa', () => {
    brand.id = 'canaco_merida';
    brand.brandName = 'CANACO SERVYTUR MÉRIDA';
    brand.headerSubtitle = 'PORTAL DEL ASOCIADO & SUITE FISCAL';

    renderSidebar();

    expect(screen.getByText('CANACO SERVYTUR MÉRIDA')).toBeInTheDocument();
  });

  it('cierra sesión una sola vez desde el pie', async () => {
    renderSidebar();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    await waitFor(() => expect(auth.signOut).toHaveBeenCalledTimes(1));
  });

  it('muestra el error si cerrar sesión falla', async () => {
    auth.signOut = vi.fn(() => Promise.reject(new Error('Sin conexión')));
    renderSidebar();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sin conexión');
  });

  it('abre el equipo del despacho', () => {
    renderSidebar();

    fireEvent.click(screen.getByRole('button', { name: 'Equipo del despacho' }));

    expect(screen.getByTestId('team-modal')).toBeInTheDocument();
  });

  it('muestra el rol real del tenant y no muestra PRO', () => {
    auth.orgRole = 'admin';
    renderSidebar();

    expect(screen.getByText('Administrador')).toBeInTheDocument();
    expect(screen.queryByText('Contador titular')).not.toBeInTheDocument();
    expect(screen.queryByText('PRO')).not.toBeInTheDocument();
  });

  it('quita la línea de rol si no hay dato', () => {
    auth.orgRole = null;
    renderSidebar();

    expect(screen.queryByText('Titular')).not.toBeInTheDocument();
    expect(screen.queryByText('Contador titular')).not.toBeInTheDocument();
  });

  it('en escritorio la barra es sticky fija a la ventana con altura completa', () => {
    const { container } = renderSidebar();

    const aside = container.querySelector('aside')!;
    expect(aside.className).toContain('md:sticky');
    expect(aside.className).toContain('md:top-0');
    expect(aside.className).toContain('md:h-screen');
  });

  it('ark + platformRole super_admin: existe botón "CRM de prospectos" que llama onNavigate admin-crm y onClose', () => {
    auth.platformRole = 'super_admin';
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    render(
      <Sidebar
        navItems={[
          { id: 'dashboard', label: 'Todas' },
          { id: 'fiscal', label: 'Fiscal' },
        ]}
        activeId="dashboard"
        onNavigate={onNavigate}
        open
        onClose={onClose}
      />
    );

    const crmBtn = screen.getByRole('button', { name: /CRM de prospectos/i });
    expect(crmBtn).toBeInTheDocument();

    fireEvent.click(crmBtn);
    expect(onNavigate).toHaveBeenCalledWith('admin-crm');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ark + platformRole user: NO existe "CRM de prospectos" ni "ADMIN"', () => {
    auth.platformRole = 'user';
    renderSidebar();

    expect(screen.queryByRole('button', { name: /CRM de prospectos/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ADMIN/i })).not.toBeInTheDocument();
  });

  it('canaco_merida + horus.i2d@gmail.com + platformRole user: existe "ADMIN" y NO existe "CRM de prospectos"', () => {
    auth.platformRole = 'user';
    auth.user = { email: 'horus.i2d@gmail.com', fullName: 'Horus' };
    auth.tenants = [
      { id: 'ark', name: 'Despacho Prueba', slug: 'ark', role: 'owner' as const },
      {
        id: 'canaco_merida',
        name: 'CANACO SERVYTUR MÉRIDA',
        slug: 'canaco_merida',
        role: 'admin' as (typeof auth.tenants)[number]['role'],
      },
    ];
    auth.organization = {
      id: 'canaco_merida',
      name: 'CANACO SERVYTUR MÉRIDA',
      slug: 'canaco_merida',
      role: 'admin' as typeof auth.organization.role,
    };
    renderSidebar();

    expect(screen.queryByRole('button', { name: /ADMIN/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CRM de prospectos/i })).not.toBeInTheDocument();
  });

  it('ark + super_admin + activeId admin-crm: botón "CRM de prospectos" tiene aria-current="page" y "ADMIN" no', () => {
    auth.platformRole = 'super_admin';
    renderSidebar('admin-crm');

    const crmBtn = screen.getByRole('button', { name: /CRM de prospectos/i });
    expect(crmBtn).toHaveAttribute('aria-current', 'page');

    const adminBtn = screen.getByRole('button', { name: /ADMIN/i });
    expect(adminBtn).not.toHaveAttribute('aria-current');
  });
});
