import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TimbradoFacturas } from './TimbradoFacturas';

// Mock de useAuth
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

// Mock de apiClient
vi.mock('@/lib/apiClient', () => ({
  default: {
    facturapi: {
      getAccounts: vi.fn().mockResolvedValue([]),
      connectAccount: vi.fn(),
      getAccountStatus: vi.fn(),
      setDefaultAccount: vi.fn(),
      disconnectAccount: vi.fn(),
      createInvoice: vi.fn(),
      cancelInvoice: vi.fn(),
      getInvoices: vi.fn().mockResolvedValue([]),
    },
    clients: {
      list: vi.fn().mockResolvedValue([]),
    },
  },
}));

import apiClient from '@/lib/apiClient';

describe('TimbradoFacturas Component (Cobros CFDI 4.0)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra la pantalla de onboarding y ruta alternativa cuando no hay cuentas conectadas', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValueOnce([]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);

    const onNavigateToValidador = vi.fn();
    render(<TimbradoFacturas onNavigateToValidador={onNavigateToValidador} />);

    await waitFor(() => {
      expect(
        screen.getByText('Emite Facturas CFDI 4.0 directamente desde tu despacho')
      ).toBeInTheDocument();
    });

    // Verifica que se muestre la ruta alternativa no bloqueante
    expect(screen.getByText('¿Prefieres utilizar otro PAC?')).toBeInTheDocument();
    const validadorBtn = screen.getByRole('button', { name: /Ir al Validador XML CFDI/i });
    expect(validadorBtn).toBeInTheDocument();

    fireEvent.click(validadorBtn);
    expect(onNavigateToValidador).toHaveBeenCalled();
  });

  it('renderiza el formulario de emisión y la cuenta conectada cuando existen cuentas activas', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValue([
      {
        tenant_id: 'tenant-123',
        facturapi_account_id: 'acc-1',
        facturapi_email: 'contable@empresa.com',
        facturapi_company_name: 'Despacho Águila SC',
        facturapi_company_id: '8877',
        facturapi_rfc: 'DAG010101ABC',
        csd_configured: true,
        is_default: true,
        status: 'active',
        last_checked_at: 1792000000,
        last_error: null,
        created_at: 1792000000,
        updated_at: 1792000000,
      },
    ]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);

    render(<TimbradoFacturas onBack={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByText(/Datos Fiscales del Receptor/i)).toBeInTheDocument();
      expect(screen.getAllByText('Despacho Águila SC').length).toBeGreaterThanOrEqual(1);
    });

    // Pestañas disponibles
    expect(screen.getByRole('button', { name: /Nueva Factura/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Historial Emitido/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cuentas Conectadas/i })).toBeInTheDocument();
  });

  it('permite emitir y timbrar una factura CFDI 4.0 mostrando el Folio Fiscal UUID', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValue([
      {
        tenant_id: 'tenant-123',
        facturapi_account_id: 'acc-1',
        facturapi_email: 'contable@empresa.com',
        facturapi_company_name: 'Despacho Águila SC',
        facturapi_company_id: '8877',
        facturapi_rfc: 'DAG010101ABC',
        csd_configured: true,
        is_default: true,
        status: 'active',
        last_checked_at: 1792000000,
        last_error: null,
        created_at: 1792000000,
        updated_at: 1792000000,
      },
    ]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([]);
    vi.mocked(apiClient.facturapi.createInvoice).mockResolvedValueOnce({
      ok: true,
      invoice: {
        id: 'rec-123',
        facturapi_invoice_id: '501',
        uuid: '4A12B345-6789-ABCD-EF01-234567890ABC',
        folio: 'FAC-501',
        total: 4060,
        currency: 'MXN',
        status: 'open',
        pdf_url: 'https://facturapi.com/pdf/501',
        xml_url: 'https://facturapi.com/xml/501',
      },
    });

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Ej. CLIENTE EJEMPLO SA DE CV')).toBeInTheDocument();
    });

    // Llenar campos requeridos
    fireEvent.change(screen.getByPlaceholderText('Ej. CLIENTE EJEMPLO SA DE CV'), {
      target: { value: 'CLIENTE PRUEBA SA DE CV' },
    });
    fireEvent.change(screen.getByPlaceholderText('XAXX010101000'), {
      target: { value: 'CPR010101XYZ' },
    });
    fireEvent.change(screen.getByPlaceholderText('06600'), {
      target: { value: '06600' },
    });

    // Enviar formulario
    const submitBtn = screen.getByRole('button', { name: /Emitir y Timbrar CFDI 4.0/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/¡Factura Timbrada con Éxito ante el SAT!/i)).toBeInTheDocument();
      expect(screen.getByText('4A12B345-6789-ABCD-EF01-234567890ABC')).toBeInTheDocument();
    });

    expect(screen.getByRole('link', { name: /Descargar XML Fiscal/i })).toHaveAttribute(
      'href',
      'https://facturapi.com/xml/501'
    );
    expect(screen.getByRole('link', { name: /Descargar Representación PDF/i })).toHaveAttribute(
      'href',
      'https://facturapi.com/pdf/501'
    );
  });

  it('permite descargar XML/PDF vía proxy de Facturapi y cancelar un CFDI con motivo SAT en el historial', async () => {
    vi.mocked(apiClient.facturapi.getAccounts).mockResolvedValue([
      {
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
      },
    ]);
    vi.mocked(apiClient.facturapi.getInvoices).mockResolvedValue([
      {
        id: 'rec-999',
        tenant_id: 'tenant-123',
        facturapi_account_id: 'acc-sandbox',
        facturapi_invoice_id: 'inv_fapi_999',
        client_id: null,
        uuid: '9F887766-1111-2222-3333-444455556666',
        folio: 'F-999',
        customer_name: 'COMERCIALIZADORA MAYAB SA DE CV',
        customer_rfc: 'CMA010101AAA',
        total: 11600,
        currency: 'MXN',
        status: 'open',
        pdf_url: '/api/facturapi/invoices/inv_fapi_999/pdf',
        xml_url: '/api/facturapi/invoices/inv_fapi_999/xml',
        created_by: 'user-owner',
        created_at: 1792000000,
      },
    ]);
    vi.mocked(apiClient.facturapi.cancelInvoice).mockResolvedValueOnce({
      ok: true,
      motive: '02',
      invoice: {
        facturapi_invoice_id: 'inv_fapi_999',
        uuid: '9F887766-1111-2222-3333-444455556666',
        status: 'void',
      },
    });

    render(<TimbradoFacturas />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Historial Emitido/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Historial Emitido/i }));

    await waitFor(() => {
      expect(screen.getByText('COMERCIALIZADORA MAYAB SA DE CV')).toBeInTheDocument();
    });

    const xmlLink = screen.getByTitle('Descargar XML CFDI 4.0');
    expect(xmlLink).toHaveAttribute(
      'href',
      '/api/facturapi/invoices/inv_fapi_999/xml?tenant_id=tenant-123'
    );

    const cancelBtn = screen.getByRole('button', { name: /Cancelar CFDI/i });
    fireEvent.click(cancelBtn);

    const confirmBtn = screen.getByRole('button', { name: /Confirmar/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(apiClient.facturapi.cancelInvoice).toHaveBeenCalledWith({
        tenant_id: 'tenant-123',
        invoice_id: 'inv_fapi_999',
        motive: '02',
        substitution: undefined,
      });
    });
  });
});
