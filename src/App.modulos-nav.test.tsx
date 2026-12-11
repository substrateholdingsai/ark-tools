import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  isLoaded: true,
  platformRole: 'user',
  user: { email: 'contador@example.test', fullName: 'Contador Prueba' },
  tenants: [] as Array<{ id: string; role: string; name: string }>,
  tenantId: 'ark',
  organization: null,
  orgRole: null,
  tenantName: 'Mi Despacho',
  switchTenant: vi.fn(),
  signOut: vi.fn(),
  canManageDelegaciones: false,
}));

const expediente = vi.hoisted(() => ({ loadDemoData: () => {} }));

vi.mock('@/config/brand', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/config/brand')>();
  return { ...actual, currentBrand: actual.ARK_BRAND_CONFIG };
});
vi.mock('@/context/AuthContext', () => ({
  SignedIn: ({ children }: { children: ReactNode }) => <>{children}</>,
  SignedOut: () => null,
  useAuth: () => auth,
}));
vi.mock('@/context/ExpedienteContext', () => ({ useExpediente: () => expediente }));
vi.mock('./components', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./components')>();
  const Empty = () => null;
  return {
    ...actual,
    Header: Empty,
    Footer: Empty,
    LandingPage: Empty,
    AiAssistantWidget: Empty,
    ExpedienteSelector: Empty,
    VerificacionPublicaModal: Empty,
    InviteAcceptModal: Empty,
    OnboardingQuickstartModal: Empty,
    RegulatoryTicker: Empty,
    Topbar: Empty,
  };
});
vi.mock('@/data/valores-vigentes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/data/valores-vigentes')>();
  return { ...actual, AlertasVigencia: () => null };
});
vi.mock('@/components/canaco', () => ({
  CanacoPortalBanner: () => null,
  CanacoAdminPadron: () => null,
  CanacoLandingPage: () => null,
}));
vi.mock('./tools/isn', () => ({
  CalculadoraISN: () => <div data-testid="tool-isn">ISN</div>,
}));

import { App } from './App';

describe('App — navegación por módulos', () => {
  beforeEach(() => {
    window.localStorage.setItem('ark_onboarding_completed', 'true');
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('la barra lateral muestra 7 entradas en orden', async () => {
    render(<App />);
    await screen.findByText('Panel del despacho');
    const nav = document.querySelector('nav[aria-label="Módulos"]')!;
    const labels = Array.from(nav.querySelectorAll('button')).map((b) => b.textContent?.trim());
    expect(labels).toEqual([
      'Todas',
      'Nómina y laboral',
      'Impuestos',
      'CFDI y SAT',
      'Finanzas y cobros',
      'Compliance y defensa',
      'Avisos DOF',
    ]);
  });

  it('clic en Impuestos deja ?modulo=impuestos y Todas la quita', async () => {
    render(<App />);
    await screen.findByText('Panel del despacho');
    fireEvent.click(screen.getByRole('button', { name: 'Impuestos' }));
    expect(new URLSearchParams(window.location.search).get('modulo')).toBe('impuestos');

    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    expect(new URLSearchParams(window.location.search).has('modulo')).toBe(false);
  });

  it('carga inicial con ?modulo=cfdi-sat abre Panel filtrado en CFDI y SAT', async () => {
    window.history.replaceState({}, '', '/?modulo=cfdi-sat');
    render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = Array.from(document.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    expect(titles).toHaveLength(5);
    expect(titles[0]).toBe('Conversor XML a CSV/Excel');
  });

  it('carga inicial con ?modulo=xyz abre Todas', async () => {
    window.history.replaceState({}, '', '/?modulo=xyz');
    render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = Array.from(document.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    expect(titles).toHaveLength(23);
  });

  it('después de Impuestos y Compliance, history.back regresa a Impuestos', async () => {
    render(<App />);
    await screen.findByText('Panel del despacho');
    fireEvent.click(screen.getByRole('button', { name: 'Impuestos' }));
    fireEvent.click(screen.getByRole('button', { name: 'Compliance y defensa' }));

    act(() => {
      window.history.back();
    });
    await waitFor(() => {
      expect(new URLSearchParams(window.location.search).get('modulo')).toBe('impuestos');
    });
  });
});
