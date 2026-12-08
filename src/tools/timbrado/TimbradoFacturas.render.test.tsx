import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TimbradoFacturas } from './TimbradoFacturas';

const { getAccounts } = vi.hoisted(() => ({
  getAccounts: vi.fn(),
}));
const { getInvoices } = vi.hoisted(() => ({
  getInvoices: vi.fn(),
}));
const { createInvoice } = vi.hoisted(() => ({
  createInvoice: vi.fn(),
}));
const { cancelInvoice } = vi.hoisted(() => ({
  cancelInvoice: vi.fn(),
}));
const { clients } = vi.hoisted(() => ({
  clients: { list: vi.fn() },
}));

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
      createInvoice,
      cancelInvoice,
      getInvoices,
    },
    clients,
  },
}));

import apiClient, { type ClientRecord, type FacturapiAccount } from '@/lib/apiClient';

const cuentaSandbox: FacturapiAccount = {
  tenant_id: 'tenant-123',
  facturapi_account_id: 'acc-sandbox',
  facturapi_email: 'sandbox@facturapi.io',
  facturapi_company_name: 'ESCUELA KEMPER URGATE (Sandbox Facturapi)',
  facturapi_company_id: 'org_sandbox',
  facturapi_rfc: 'EKU9003173C9',
  csd_configured: true,
  environment: 'sandbox',
  is_default: true,
  status: 'active',
  last_checked_at: 1792000000,
  last_error: null,
  created_at: 1792000000,
  updated_at: 1792000000,
};

const cuentaActiva: FacturapiAccount = {
  ...cuentaSandbox,
  facturapi_account_id: 'acc-1',
  facturapi_email: 'contable@empresa.com',
  facturapi_company_name: 'Despacho Águila SC',
  facturapi_rfc: 'DAG010101ABC',
  environment: 'live',
};

describe('TimbradoFacturas — render (textos y cifras fijas antes del rediseño)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sin cuentas: muestra el título, el párrafo Sandbox/preview_only, las tarjetas y el botón de conectar', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValueOnce([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(
        screen.getByText('Emite Facturas CFDI 4.0 directamente desde tu despacho')
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/modo Sandbox/)).toBeInTheDocument();
    expect(screen.getByText(/preview_only/)).toBeInTheDocument();
    expect(screen.getByText('PAC Autorizado Facturapi')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Conectar Cuenta de Facturapi Ahora/i })
    ).toBeInTheDocument();
  });

  it('con cuenta Sandbox activa: muestra nombre, RFC, aviso Sandbox y el formulario', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([cuentaSandbox]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValueOnce([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(
        screen.getAllByText(cuentaSandbox.facturapi_company_name!).length
      ).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(cuentaSandbox.facturapi_rfc!).length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getByText('• Sandbox SAT')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Ej. CLIENTE EJEMPLO SA DE CV')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('XAXX010101000')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('06600')).toBeInTheDocument();
  });

  it('con cuenta: agrega un concepto (cantidad 2, precio 5,000.00) y aserta subtotal, IVA y total', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([cuentaActiva]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValueOnce([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Ej. CLIENTE EJEMPLO SA DE CV')).toBeInTheDocument();
    });

    const spinbuttons = screen.getAllByRole('spinbutton');
    expect(spinbuttons).toHaveLength(2);

    fireEvent.change(spinbuttons[0]!, { target: { value: '2' } });
    fireEvent.change(spinbuttons[1]!, { target: { value: '5000' } });

    await waitFor(() => {
      expect(screen.getByText('$10,000.00')).toBeInTheDocument();
    });
    expect(screen.getByText('$1,600.00')).toBeInTheDocument();
    expect(screen.getByText('$11,600.00')).toBeInTheDocument();
  });

  it('historial con 2 facturas (vigente y cancelada): folio, cliente, total con formato y estado', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([cuentaActiva]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([
      {
        id: 'rec-101',
        tenant_id: 'tenant-123',
        facturapi_account_id: 'acc-1',
        facturapi_invoice_id: 'inv_101',
        client_id: null,
        uuid: 'AAAA1111-BBBB-2222-CCCC-DDDD3333EEEE',
        folio: 'FAC-101',
        customer_name: 'CLIENTE UNO SA DE CV',
        customer_rfc: 'CUN010101AAA',
        total: 11600,
        currency: 'MXN',
        status: 'open',
        pdf_url: '/api/facturapi/invoices/inv_101/pdf',
        xml_url: '/api/facturapi/invoices/inv_101/xml',
        created_by: 'user-owner',
        created_at: 1792000000,
      },
      {
        id: 'rec-102',
        tenant_id: 'tenant-123',
        facturapi_account_id: 'acc-1',
        facturapi_invoice_id: 'inv_102',
        client_id: null,
        uuid: 'FFFF2222-BBBB-2222-CCCC-DDDD3333EEEE',
        folio: 'FAC-102',
        customer_name: 'CLIENTE DOS SA DE CV',
        customer_rfc: 'CDO010101BBB',
        total: 5800,
        currency: 'MXN',
        status: 'void',
        pdf_url: '/api/facturapi/invoices/inv_102/pdf',
        xml_url: '/api/facturapi/invoices/inv_102/xml',
        created_by: 'user-owner',
        created_at: 1792000001,
      },
    ]);
    vi.mocked(apiClient.clients.list).mockResolvedValueOnce([]);

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Historial Emitido/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Historial Emitido/i }));

    await waitFor(() => {
      expect(screen.getByText('CLIENTE UNO SA DE CV')).toBeInTheDocument();
      expect(screen.getByText('CLIENTE DOS SA DE CV')).toBeInTheDocument();
    });

    expect(screen.getByText('FAC-101')).toBeInTheDocument();
    expect(screen.getByText('CLIENTE UNO SA DE CV')).toBeInTheDocument();
    expect(screen.getByText('$11,600.00')).toBeInTheDocument();
    expect(screen.getByText('Timbrada')).toBeInTheDocument();
    expect(screen.getByText('SANDBOX SAT')).toBeInTheDocument();

    expect(screen.getByText('FAC-102')).toBeInTheDocument();
    expect(screen.getByText('CLIENTE DOS SA DE CV')).toBeInTheDocument();
    expect(screen.getByText('$5,800.00')).toBeInTheDocument();
    expect(screen.getByText('Cancelada SAT')).toBeInTheDocument();
  });

  it('con cuenta: conteo exacto de combobox (select) y de botones', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([cuentaActiva]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.clients.list).mockResolvedValueOnce([
      {
        id: 'cli-1',
        nombre: 'CLIENTE UNO SA DE CV',
        rfc: 'CUN010101AAA',
        metadata: {},
      } as ClientRecord,
    ]);

    render(<TimbradoFacturas />);
    const heroeRoot = screen.getByTestId('timbrado-root');

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Ej. CLIENTE EJEMPLO SA DE CV')).toBeInTheDocument();
    });

    const selects = heroeRoot.querySelectorAll('select');
    expect(selects).toHaveLength(5);

    const buttons = heroeRoot.querySelectorAll('button');
    expect(buttons).toHaveLength(6);
  });
});
