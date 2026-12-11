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

const expediente = vi.hoisted(() => ({ loadDemoData: () => {}, activeClient: null as any }));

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

const NOMINA_LABORAL = [
  'Calculadora ISN 2026',
  'Calculadora SBC 2026',
  'Nómina Rápida 2026',
  'Finiquitos y Liquidaciones',
  'Cierre de Nómina Masivo',
  'Simulador Modalidad 40',
];
const IMPUESTOS = [
  'Retención 2% Clínicas (YUC)',
  'Calculadora RESICO 2026',
  'Actualización y Recargos CFF',
];
const CFDI_SAT = [
  'Conversor XML a CSV/Excel',
  'Validador de XMLs',
  'Conciliación Anexo 24',
  'Auditor CFDI Atípico',
  'Timbrado de Facturas CFDI 4.0',
];
const FINANZAS_COBROS = [
  'Generador Links de Pago SPEI',
  'Calculadora Leasing',
  'Cobro con CoDi — Ark Caja',
  'Balance General Comparativo',
];
const COMPLIANCE = [
  'Guía Requerimientos SAT / IMSS',
  'Auditoría Legal de Cobranza',
  'Mapa de Activos Virtuales',
  'Monitor LFPIORPI',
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
    expediente.activeClient = null;
  });

  afterEach(() => {
    window.history.replaceState({}, '', '/');
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('con filtro dashboard muestra 23 tarjetas y 5 secciones en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = cardTitles(container);
    expect(titles).toHaveLength(23);
    expect(titles).toEqual([
      ...NOMINA_LABORAL,
      ...IMPUESTOS,
      ...CFDI_SAT,
      ...FINANZAS_COBROS,
      ...COMPLIANCE,
    ]);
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

  it('filtro nomina-laboral muestra las tarjetas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Nómina y laboral');
    const titles = cardTitles(container);
    expect(titles).toEqual(NOMINA_LABORAL);
    expect(titles).toHaveLength(6);
  });

  it('filtro impuestos muestra las tarjetas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Impuestos');
    const titles = cardTitles(container);
    expect(titles).toEqual(IMPUESTOS);
    expect(titles).toHaveLength(3);
  });

  it('filtro cfdi-sat muestra las tarjetas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('CFDI y SAT');
    const titles = cardTitles(container);
    expect(titles).toEqual(CFDI_SAT);
    expect(titles).toHaveLength(5);
  });

  it('filtro finanzas-cobros muestra las tarjetas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Finanzas y cobros');
    const titles = cardTitles(container);
    expect(titles).toEqual(FINANZAS_COBROS);
    expect(titles).toHaveLength(4);
  });

  it('filtro compliance muestra las tarjetas en orden', async () => {
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Compliance y defensa');
    const titles = cardTitles(container);
    expect(titles).toEqual(COMPLIANCE);
    expect(titles).toHaveLength(5);
  });

  it('cliente sin metadata.sector: 5 secciones y 23 tarjetas', async () => {
    expediente.activeClient = { metadata: {} };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const titles = cardTitles(container);
    expect(titles).toHaveLength(23);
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
    expediente.activeClient = null;
  });

  it('cliente medicina YUC: prioridad 6 y 23 sin repetidas', async () => {
    expediente.activeClient = { metadata: { sector: 'medicina', entidad: 'YUC' } };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const sectionTitles = Array.from(container.querySelectorAll('h2')).map((h) =>
      h.textContent?.trim()
    );
    expect(sectionTitles[0]).toBe('Prioridad para Medicina');
    const allTitles = cardTitles(container);
    expect(allTitles).toHaveLength(23);
    expect(allTitles.slice(0, 6)).toEqual([
      'Calculadora RESICO 2026',
      'Actualización y Recargos CFF',
      'Validador de XMLs',
      'Conversor XML a CSV/Excel',
      'Timbrado de Facturas CFDI 4.0',
      'Retención 2% Clínicas (YUC)',
    ]);
    expect(new Set(allTitles).size).toBe(23);
    expect(sectionTitles).not.toContain('Impuestos');
    expediente.activeClient = null;
  });

  it('cliente medicina sin entidad: prioridad 5 y retencion en impuestos', async () => {
    expediente.activeClient = { metadata: { sector: 'medicina' } };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const allTitles = cardTitles(container);
    expect(allTitles.slice(0, 5)).toEqual([
      'Calculadora RESICO 2026',
      'Actualización y Recargos CFF',
      'Validador de XMLs',
      'Conversor XML a CSV/Excel',
      'Timbrado de Facturas CFDI 4.0',
    ]);
    const impuestosIdx = allTitles.indexOf('Retención 2% Clínicas (YUC)');
    expect(impuestosIdx).toBeGreaterThan(4);
    expediente.activeClient = null;
  });

  it('medicina filtro impuestos: orden resico, recargos, retencion', async () => {
    expediente.activeClient = { metadata: { sector: 'medicina' } };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    switchFilter('Impuestos');
    const titles = cardTitles(container);
    expect(titles).toEqual([
      'Calculadora RESICO 2026',
      'Actualización y Recargos CFF',
      'Retención 2% Clínicas (YUC)',
    ]);
    expediente.activeClient = null;
  });
  it('cliente medicina: tarjeta Ficha fiscal antes de Prioridad para Medicina', async () => {
    expediente.activeClient = { metadata: { sector: 'medicina', entidad: 'YUC' } };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const headings = Array.from(container.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    const fichaIdx = headings.indexOf('Ficha fiscal');
    const prioIdx = headings.indexOf('Prioridad para Medicina');
    expect(fichaIdx).toBeGreaterThanOrEqual(0);
    expect(prioIdx).toBeGreaterThanOrEqual(0);
    expect(fichaIdx).toBeLessThan(prioIdx);
    expediente.activeClient = null;
  });

  it('cliente general: no aparece tarjeta Ficha fiscal', async () => {
    expediente.activeClient = { metadata: { sector: 'general' } };
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const headings = Array.from(container.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).not.toContain('Ficha fiscal');
    expediente.activeClient = null;
  });

  it('sin cliente: no aparece tarjeta Ficha fiscal', async () => {
    expediente.activeClient = null;
    const { container } = render(<App />);
    await screen.findByText('Panel del despacho');
    const headings = Array.from(container.querySelectorAll('h2')).map((h) => h.textContent?.trim());
    expect(headings).not.toContain('Ficha fiscal');
  });
});
