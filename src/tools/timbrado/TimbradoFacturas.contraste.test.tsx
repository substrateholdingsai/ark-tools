import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { TimbradoFacturas } from './TimbradoFacturas';

const { getAccounts } = vi.hoisted(() => ({ getAccounts: vi.fn() }));
const { getInvoices } = vi.hoisted(() => ({ getInvoices: vi.fn() }));
const { clients } = vi.hoisted(() => ({ clients: { list: vi.fn() } }));

vi.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    tenantId: 'tenant-123',
    tenantName: 'Despacho Contable Águila',
    orgRole: 'owner',
    platformRole: 'user',
    isSignedIn: true,
    user: { id: 'user-owner', email: 'owner@aguila.com', fullName: 'Lic. Águila' },
  }),
}));

vi.mock('@/lib/apiClient', () => ({
  default: {
    facturapi: {
      getAccounts,
      connectAccount: vi.fn(),
      getAccountStatus: vi.fn(),
      setDefaultAccount: vi.fn(),
      disconnectAccount: vi.fn(),
      createInvoice: vi.fn(),
      cancelInvoice: vi.fn(),
      getInvoices,
    },
    clients,
  },
}));

import apiClient, { type FacturapiAccount } from '@/lib/apiClient';

const cuentaActiva: FacturapiAccount = {
  tenant_id: 'tenant-123',
  facturapi_account_id: 'acc-1',
  facturapi_email: 'contable@empresa.com',
  facturapi_company_name: 'Despacho Águila SC',
  facturapi_company_id: 'org_1',
  facturapi_rfc: 'DAG010101ABC',
  csd_configured: true,
  environment: 'live',
  is_default: true,
  status: 'active',
  last_checked_at: null,
  last_error: null,
  created_at: 1792000000,
  updated_at: 1792000000,
};

describe('TimbradoFacturas — contraste (sistema A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sin cuentas: el contenedor del héroe no tiene clases slate-\\d ni text-white', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValue([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(
        screen.getByText('Emite Facturas CFDI 4.0 directamente desde tu despacho')
      ).toBeInTheDocument();
    });

    const heroe = screen.getByTestId('timbrado-heroe');
    const classes = String(heroe.getAttribute('class') || '').split(/\s+/);
    expect(classes.some((c) => /slate-\d/.test(c))).toBe(false);
    expect(classes).not.toContain('text-white');
    expect(heroe).toHaveClass('bg-surface');
  });

  it('con cuenta: pestañas legibles y sin títulos duplicados', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([cuentaActiva]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValue([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(screen.getByText('1. Datos Fiscales del Receptor (Cliente)')).toBeInTheDocument();
    });

    expect(screen.queryByText(/1\. 1\./)).toBeNull();
    expect(screen.getAllByText('Empresa Emisora (Cuenta Facturapi)')).toHaveLength(1);

    const activeTab = screen.getByTestId('tab-nueva');
    const activeClasses = String(activeTab.getAttribute('class') || '').split(/\s+/);
    expect(activeClasses).not.toContain('bg-ds-primary');
    expect(activeClasses).not.toContain('text-ds-success');
    expect(activeClasses).not.toContain('text-ok');
    expect(activeClasses.some((c) => /emerald/.test(c))).toBe(false);
    expect(activeClasses).toContain('bg-ds-primary-tint');
    expect(activeClasses).toContain('text-ds-primary');
  });
});
