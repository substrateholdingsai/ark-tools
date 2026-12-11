import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({
  isLoaded: true,
  platformRole: 'user',
  user: { email: 'contador@example.test', fullName: 'Contador Prueba' },
  tenants: [] as Array<{ id: string; role: string }>,
  tenantId: 'ark',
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
    Sidebar: Empty,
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

describe('App — la URL sigue a la herramienta', () => {
  beforeEach(() => {
    window.localStorage.setItem('ark_onboarding_completed', 'true');
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
  });

  it('abrir una herramienta desde el Panel agrega ?tool= y Atrás regresa al Panel', async () => {
    window.history.replaceState({}, '', '/?ref=correo');
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Calculadora ISN 2026/ }));

    expect(await screen.findByTestId('tool-isn')).toBeInTheDocument();
    const params = new URLSearchParams(window.location.search);
    expect(params.get('tool')).toBe('isn');
    expect(params.get('ref')).toBe('correo');

    act(() => {
      window.history.replaceState({}, '', '/?ref=correo');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await screen.findByText('Panel del despacho')).toBeInTheDocument();
    expect(screen.queryByTestId('tool-isn')).not.toBeInTheDocument();
  });

  it('volver al Panel quita ?tool= de la URL', async () => {
    window.history.replaceState({}, '', '/?tool=isn');
    render(<App />);
    expect(await screen.findByTestId('tool-isn')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Catálogo de Herramientas' }));

    expect(await screen.findByText('Panel del despacho')).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).has('tool')).toBe(false);
  });

  it('popstate con ?tool= inválido regresa al Panel', async () => {
    window.history.replaceState({}, '', '/?tool=isn');
    render(<App />);
    expect(await screen.findByTestId('tool-isn')).toBeInTheDocument();

    act(() => {
      window.history.replaceState({}, '', '/?tool=no-existe');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await screen.findByText('Panel del despacho')).toBeInTheDocument();
  });

  it('la carga inicial con ?tool=isn abre ISN', async () => {
    window.history.replaceState({}, '', '/?tool=isn');
    render(<App />);

    expect(await screen.findByTestId('tool-isn')).toBeInTheDocument();
  });
});

describe('App — navegación módulos (A)', () => {
  beforeEach(() => {
    window.localStorage.setItem('ark_onboarding_completed', 'true');
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
  });

  it('carga inicial con ?modulo=cfdi-sat abre CFDI y SAT', async () => {
    window.history.replaceState({}, '', '/?modulo=cfdi-sat');
    render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = Array.from(document.querySelectorAll('h3')).map((h) => h.textContent?.trim());
    expect(titles).toHaveLength(5);
  });
});
