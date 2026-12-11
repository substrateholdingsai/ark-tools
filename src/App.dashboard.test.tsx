import { fireEvent, render, screen } from '@testing-library/react';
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

const FISCAL = [
  'Calculadora ISN 2026',
  'Retención 2% Clínicas (YUC)',
  'Calculadora SBC 2026',
  'Nómina Rápida 2026',
  'Finiquitos y Liquidaciones',
  'Calculadora RESICO 2026',
  'Cierre de Nómina Masivo',
  'Simulador Modalidad 40',
  'Actualización y Recargos CFF',
];
const SAT = ['Conversor XML a CSV/Excel', 'Validador de XMLs', 'Conciliación Anexo 24'];
const COBROS = [
  'Generador Links de Pago SPEI',
  'Timbrado de Facturas CFDI 4.0',
  'Calculadora Leasing',
  'Cobro con CoDi — Ark Caja',
];
const COMPLIANCE = [
  'Guía Requerimientos SAT / IMSS',
  'Auditoría Legal de Cobranza',
  'Mapa de Activos Virtuales',
  'Balance General Comparativo',
  'Monitor LFPIORPI',
  'Auditor CFDI Atípico',
  'Rastreador REPSE',
];

function cardTitles(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll('h3')).map((h) => h.textContent?.trim() ?? '');
}

function switchFilter(label: string) {
  fireEvent.click(screen.getByRole('button', { name: label }));
}

describe('App — Panel de herramientas', () => {
  beforeEach(() => {
    window.localStorage.setItem('ark_onboarding_completed', 'true');
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState({}, '', '/');
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('con filtro dashboard muestra 23 tarjetas y Caja en Cobros & Finanzas', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = cardTitles(container);
    expect(titles).toHaveLength(23);
    expect(titles).toEqual([...FISCAL, ...SAT, ...COBROS, ...COMPLIANCE]);
    expect(screen.getByText('Cobros & Finanzas')).toBeInTheDocument();
    // Caja card exists
    const caja = screen.getByRole('button', { name: /Cobro con CoDi — Ark Caja/ });
    expect(caja).toBeInTheDocument();
    fireEvent.click(caja);
    expect(window.open).toHaveBeenCalled();
  });

  it('filtro fiscal muestra las 9 tarjetas en el orden original', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Fiscal');
    const titles = cardTitles(container);
    expect(titles).toEqual(FISCAL);
    expect(titles).toHaveLength(9);
  });

  it('filtro sat muestra las 3 tarjetas en el orden original', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('SAT');
    const titles = cardTitles(container);
    expect(titles).toEqual(SAT);
    expect(titles).toHaveLength(3);
  });

  it('filtro cobros muestra las 3+caja tarjetas en el orden original', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Cobros');
    const titles = cardTitles(container);
    expect(titles).toEqual(COBROS);
    expect(titles).toHaveLength(4);
  });

  it('filtro compliance muestra las 7 tarjetas en el orden original', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Compliance');
    const titles = cardTitles(container);
    expect(titles).toEqual(COMPLIANCE);
    expect(titles).toHaveLength(7);
  });
});

describe('App — Panel módulos nuevos', () => {
  beforeEach(() => {
    window.localStorage.setItem('ark_onboarding_completed', 'true');
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState({}, '', '/');
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('con filtro dashboard muestra 5 secciones nuevas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const sectionTitles = Array.from(container.querySelectorAll('h2')).map((h) =>
      h.textContent?.trim()
    );
    expect(sectionTitles).toEqual([
      'Nómina y laboral',
      'Impuestos',
      'CFDI y SAT',
      'Finanzas y cobros',
      'Compliance y defensa',
    ]);
  });
});
