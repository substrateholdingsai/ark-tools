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

import apiClient from '@/lib/apiClient';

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
});
