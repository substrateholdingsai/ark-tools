import type { ReactNode } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Header } from './Header';
import { RegulatoryTicker } from './RegulatoryTicker';

vi.mock('@/context/AuthContext', () => ({
  SignedIn: ({ children }: { children: ReactNode }) => children,
  SignedOut: () => null,
  useAuth: () => ({
    user: { email: 'admin@canaco.test', fullName: 'Administración CANACO' },
    tenantName: 'CANACO Mérida',
    tenants: [],
    organization: null,
    switchTenant: vi.fn(),
    createTenant: vi.fn(),
    signOut: vi.fn(),
    platformRole: 'user',
  }),
}));

vi.mock('@/config/brand', () => ({
  currentBrand: {
    id: 'canaco_merida',
    brandName: 'CANACO SERVYTUR MÉRIDA',
    headerSubtitle: 'PORTAL DEL ASOCIADO & SUITE FISCAL',
    whatsappLink: 'https://wa.me/529999253060',
    supportPhone: '+52 999 925 3060',
  },
  getBrandConfig: () => ({
    id: 'canaco_merida',
    brandName: 'CANACO SERVYTUR MÉRIDA',
  }),
}));

vi.mock('./team/TeamModal', () => ({ TeamModal: () => null }));

describe('Landing sistema A', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, events: [] }),
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('conserva el bloque de marca CANACO en la cabecera', () => {
    const { container } = render(<Header />);

    expect(screen.getByText('CANACO SERVYTUR MÉRIDA')).toBeInTheDocument();
    expect(screen.getByText('PORTAL DEL ASOCIADO & SUITE FISCAL')).toBeInTheDocument();
    expect(container.querySelector('[aria-label^="CANACO SERVYTUR MÉRIDA"]')).not.toBeNull();
  });

  it('conserva la animación de la cinta y declara movimiento reducido', async () => {
    await act(async () => {
      render(<RegulatoryTicker />);
    });

    expect(document.querySelector('.animate-ticker-marquee')).not.toBeNull();
    const css = readFileSync(resolve(process.cwd(), 'src/styles/ark-system.css'), 'utf8');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.animate-ticker-marquee');
  });
});
