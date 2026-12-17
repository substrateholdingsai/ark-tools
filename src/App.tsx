/**
 * ARK LEDGER — App Principal
 *
 * Router principal entre Dashboard y herramientas.
 * Fase D: Compliance — Auditoría de Cobranza + Guía SAT/IMSS.
 */

import { useState, useEffect, Suspense } from 'react';
import { Sparkles, Compass, ArrowLeft } from 'lucide-react';

import { SignedIn, SignedOut, useAuth } from '@/context/AuthContext';
import { useExpediente } from '@/context/ExpedienteContext';
import { apiClient } from '@/lib/apiClient';
import { PENDING_AUTH_KEY, EMAIL_CONFIRMED_KEY } from '@/components/LandingPage';

import {
  Header,
  Footer,
  ToolCard,
  CategorySection,
  ToolSkeleton,
  LandingPage,
  AiAssistantWidget,
  ExpedienteSelector,
  VerificacionPublicaModal,
  InviteAcceptModal,
  ErrorBoundary,
  OnboardingQuickstartModal,
  RegulatoryTicker,
  Sidebar,
  Topbar,
} from './components';
import type { NavItem } from './components';

import { FichaFiscalCard } from '@/components/sectores/FichaFiscalCard';
import { AlertasVigencia } from '@/data/valores-vigentes';
import { TOTAL_HERRAMIENTAS } from '@/data/catalogo-herramientas';
import { HERRAMIENTAS_UI } from '@/data/herramientas-ui';
import { MODULOS } from '@/data/modulos';
import type { ModuloId } from '@/data/modulos';
import { currentBrand } from '@/config/brand';
import { sectorDeCliente, prioridadEn, ORDEN_ALTA_MEDICINA } from '@/config/sectores';
import { CanacoPortalBanner, CanacoAdminPadron, CanacoLandingPage } from '@/components/canaco';
import { lazyWithRetry } from '@/lib/lazyWithRetry';
import { canOpenAdmin } from '@/lib/adminAccess';

// Lazy-loaded tools para optimización máxima de bundle (<150 KB chunk inicial) con resiliencia ante despliegues
const CalculadoraISN = lazyWithRetry(() =>
  import('./tools/isn').then((m) => ({ default: m.CalculadoraISN }))
);
const CalculadoraSBC = lazyWithRetry(() =>
  import('./tools/sbc').then((m) => ({ default: m.CalculadoraSBC }))
);
const CalculadoraNomina = lazyWithRetry(() =>
  import('./tools/nomina').then((m) => ({ default: m.CalculadoraNomina }))
);
const ConversorXML = lazyWithRetry(() =>
  import('./tools/xml-excel').then((m) => ({ default: m.ConversorXML }))
);
const ValidadorXML = lazyWithRetry(() =>
  import('./tools/xml-validador').then((m) => ({ default: m.ValidadorXML }))
);
const GeneradorSPEI = lazyWithRetry(() =>
  import('./tools/spei').then((m) => ({ default: m.GeneradorSPEI }))
);
const CalculadoraLeasing = lazyWithRetry(() =>
  import('./tools/leasing').then((m) => ({ default: m.CalculadoraLeasing }))
);
const GuiaSATIMSS = lazyWithRetry(() =>
  import('./tools/guia-sat-imss').then((m) => ({ default: m.GuiaSATIMSS }))
);
const TimbradoFacturas = lazyWithRetry(() =>
  import('./tools/timbrado/TimbradoFacturas').then((m) => ({ default: m.TimbradoFacturas }))
);
const AuditorCobranza = lazyWithRetry(() => import('@/tools/auditor-cobranza'));
const MapaActivos = lazyWithRetry(() => import('@/tools/mapa-activos'));
const CalculadoraFiniquitos = lazyWithRetry(() => import('@/tools/finiquitos'));
const CierreNomina = lazyWithRetry(() =>
  import('@/tools/cierre-nomina').then((m) => ({ default: m.CierreNomina }))
);
const CalculadoraResico = lazyWithRetry(() => import('@/tools/resico'));
const AdminPanel = lazyWithRetry(() =>
  import('./components/admin/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
const CalculadoraBalance = lazyWithRetry(() =>
  import('./tools/balance-general').then((m) => ({ default: m.CalculadoraBalance }))
);
const ConciliadorAnexo24 = lazyWithRetry(() =>
  import('./tools/anexo24').then((m) => ({ default: m.ConciliadorAnexo24 }))
);
const MonitorLFPIORPI = lazyWithRetry(() =>
  import('./tools/monitor-lfpiorpi').then((m) => ({ default: m.MonitorLFPIORPI }))
);
const CalculadoraRecargos = lazyWithRetry(() =>
  import('./tools/recargos').then((m) => ({ default: m.CalculadoraRecargos }))
);
const Modalidad40 = lazyWithRetry(() =>
  import('./tools/modalidad40').then((m) => ({ default: m.Modalidad40 }))
);
const AuditorCFDIAtipico = lazyWithRetry(() =>
  import('./tools/auditor-cfdi-atipico').then((m) => ({ default: m.AuditorCFDIAtipico }))
);
const RetencionClinicas = lazyWithRetry(() =>
  import('./tools/retencion-clinicas').then((m) => ({ default: m.RetencionClinicas }))
);
const RepseTracker = lazyWithRetry(() =>
  import('./tools/repse').then((m) => ({ default: m.RepseTracker }))
);

// ═════════════════════════════════════════════════════════════════
// TIPOS
// ═════════════════════════════════════════════════════════════════
export type ToolId =
  | 'dashboard'
  | 'isn'
  | 'sbc'
  | 'nomina'
  | 'finiquitos'
  | 'cierre-nomina'
  | 'resico'
  | 'xml-excel'
  | 'validador'
  | 'anexo24'
  | 'spei'
  | 'timbrado'
  | 'leasing'
  | 'caja-codi'
  | 'guia-sat-imss'
  | 'auditor-cobranza'
  | 'mapa-activos'
  | 'balance-general'
  | 'monitor-lfpiorpi'
  | 'recargos'
  | 'modalidad40'
  | 'auditor-cfdi-atipico'
  | 'retencion-clinicas'
  | 'repse'
  | 'admin';

export type ToolRoute = ToolId;
export type NavFilter = 'dashboard' | ModuloId | 'dof';

/** Herramientas que se pueden abrir desde ?tool= (carga inicial y botón Atrás). */
const VALID_TOOLS: readonly ToolId[] = [
  'isn',
  'sbc',
  'nomina',
  'finiquitos',
  'cierre-nomina',
  'resico',
  'xml-excel',
  'validador',
  'anexo24',
  'spei',
  'timbrado',
  'leasing',
  'caja-codi',
  'guia-sat-imss',
  'auditor-cobranza',
  'mapa-activos',
  'balance-general',
  'monitor-lfpiorpi',
  'recargos',
  'modalidad40',
  'auditor-cfdi-atipico',
  'retencion-clinicas',
  'repse',
  'admin',
];

function readToolFromLocation(): ToolId {
  if (typeof window === 'undefined') return 'dashboard';
  const toolParam = new URLSearchParams(window.location.search).get('tool') as ToolId | null;
  return toolParam && VALID_TOOLS.includes(toolParam) ? toolParam : 'dashboard';
}

const VALID_NAV_FILTERS: readonly string[] = ['dashboard', 'dof', ...MODULOS.map((m) => m.id)];

function readNavFilterFromLocation(): NavFilter {
  if (typeof window === 'undefined') return 'dashboard';
  const param = new URLSearchParams(window.location.search).get('modulo');
  if (param && VALID_NAV_FILTERS.includes(param)) return param as NavFilter;
  return 'dashboard';
}

function esNavFilter(id: string): id is NavFilter {
  return id === 'dashboard' || id === 'dof' || MODULOS.some((m) => m.id === id);
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Todas' },
  ...MODULOS.map((m) => ({ id: m.id, label: m.etiqueta })),
  { id: 'dof', label: 'Avisos DOF' },
];

// ═════════════════════════════════════════════════════════════════
// APP
// ═════════════════════════════════════════════════════════════════
export function App() {
  const { isLoaded, platformRole, user, tenants, tenantId: activeTenantId, signOut } = useAuth();
  const [pendingLink, setPendingLink] = useState<{
    action: 'verify' | 'reset';
    token: string;
    maskedEmail: string;
    status: string | null;
  } | null>(null);
  const canManageDelegaciones =
    import.meta.env.VITE_CANACO_DELEGACIONES === 'true' &&
    currentBrand.id === 'canaco_merida' &&
    tenants.some((tenant) => tenant.id === 'canaco_merida' && tenant.role !== 'member');
  const { loadDemoData } = useExpediente();
  const [activeTool, setActiveTool] = useState<ToolId>(readToolFromLocation);
  const [adminInitialTab, setAdminInitialTab] = useState<'overview' | 'leads'>('overview');
  const [activeNavFilter, setActiveNavFilter] = useState<NavFilter>(readNavFilterFromLocation);
  const [showSiemWelcome, setShowSiemWelcome] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('welcome') === 'siem';
  });
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('ark_onboarding_completed') !== 'true';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [verifyHash, setVerifyHash] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('verify') || params.get('hash') || null;
  });
  const [inviteToken, setInviteToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    return params.get('auth') === 'invite' ? params.get('token') : null;
  });

  // Cuando hay una sesión abierta y la URL trae un enlace de verificación/recuperación,
  // guarda la acción en sessionStorage (para que LandingPage la retome tras cerrar sesión)
  // y muestra un aviso sin confirmar la otra cuenta en segundo plano.
  useEffect(() => {
    if (!user || !isLoaded) return;
    const url = new URL(window.location.href);
    const action = url.searchParams.get('auth');
    const token = url.searchParams.get('token');
    const pathname = window.location.pathname;
    let link: { action: 'verify' | 'reset'; token: string } | null = null;
    if ((action === 'verify' || action === 'reset') && token) {
      link = { action, token };
    } else if ((pathname === '/verify-email' || pathname === '/reset-password') && token) {
      link = { action: pathname === '/verify-email' ? 'verify' : 'reset', token };
    }
    if (!link) return;
    sessionStorage.setItem(PENDING_AUTH_KEY, JSON.stringify(link));
    setPendingLink({ ...link, maskedEmail: '', status: null });
    // Un enlace reset no se consulta: verifyEmailStatus solo conoce tokens
    // verify_email. El aviso no necesita el correo enmascarado de esa cuenta.
    if (link.action === 'reset') return;
    apiClient.auth
      .verifyEmailStatus(link.token)
      .then((result) => {
        setPendingLink((prev) =>
          prev && prev.token === link.token
            ? { ...prev, maskedEmail: result.email ?? '', status: result.status }
            : prev
        );
      })
      .catch(() => undefined);
  }, [user, isLoaded]);

  // Descarta el aviso de enlace pendiente: borra la acción guardada y limpia
  // auth/token de la URL (normalizando /verify-email y /reset-password a /).
  const dismissPendingLink = () => {
    sessionStorage.removeItem(PENDING_AUTH_KEY);
    const url = new URL(window.location.href);
    url.searchParams.delete('auth');
    url.searchParams.delete('token');
    if (url.pathname === '/verify-email' || url.pathname === '/reset-password') {
      url.pathname = '/';
    }
    window.history.replaceState({}, '', url.toString());
    setPendingLink(null);
  };
  const navigateTo = (tool: ToolId) => {
    setActiveTool(tool);
    const url = new URL(window.location.href);
    if (tool === 'dashboard') {
      url.searchParams.delete('tool');
    } else {
      url.searchParams.set('tool', tool);
    }
    if (url.toString() !== window.location.href) {
      window.history.pushState({}, '', url.toString());
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Botón Atrás/Adelante del navegador: la herramienta sigue a ?tool=
  useEffect(() => {
    const handlePopState = () => {
      setActiveTool(readToolFromLocation());
      setActiveNavFilter(readNavFilterFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Si horus.i2d@gmail.com inicia sesión desde "Acceso Directivo & Padrón" en CANACO, abrir directamente el Padrón SIEM
  useEffect(() => {
    if (typeof window === 'undefined' || !user) return;
    const isCanacoAdmin = user.email?.toLowerCase() === 'horus.i2d@gmail.com';
    const requestedAdminWelcome = window.sessionStorage?.getItem('canaco_admin_welcome') === 'true';
    if (isCanacoAdmin && requestedAdminWelcome) {
      window.sessionStorage.removeItem('canaco_admin_welcome');
      setActiveTool('admin');
    }
  }, [user]);

  const goToDashboard = () => navigateTo('dashboard');
  const handleNavigate = (id: string) => {
    if (id === 'back') {
      goToDashboard();
      return;
    }

    if (id === 'admin') {
      if (
        canOpenAdmin({
          platformRole,
          email: user?.email,
          canManageDelegaciones,
        })
      ) {
        setAdminInitialTab('overview');
        navigateTo('admin');
      }
      return;
    }

    if (id === 'admin-crm') {
      if (platformRole === 'super_admin') {
        setAdminInitialTab('leads');
        navigateTo('admin');
      }
      return;
    }

    if (esNavFilter(id)) {
      setActiveNavFilter(id as NavFilter);
      setActiveTool('dashboard');
      const url = new URL(window.location.href);
      url.searchParams.delete('tool');
      if (id === 'dashboard') url.searchParams.delete('modulo');
      else url.searchParams.set('modulo', id);
      if (url.toString() !== window.location.href) {
        window.history.pushState({}, '', url.toString());
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const toolLabels = (id: ToolId): string | undefined => {
    if (id === 'admin') return 'Super Admin Console';
    return HERRAMIENTAS_UI[id]?.migas;
  };

  const renderTool = () => {
    switch (activeTool) {
      case 'admin':
        if (
          currentBrand.id === 'canaco_merida' ||
          user?.email?.toLowerCase() === 'horus.i2d@gmail.com'
        ) {
          return (
            <div className="mx-auto max-w-[1280px] px-6 py-8 md:px-10">
              <CanacoAdminPadron onNavigateToSuite={goToDashboard} />
            </div>
          );
        }
        return platformRole === 'super_admin' ? (
          <AdminPanel key={adminInitialTab} onBack={goToDashboard} initialTab={adminInitialTab} />
        ) : (
          <Dashboard
            onSelectTool={navigateTo}
            navFilter={activeNavFilter}
            onOpenOnboarding={() => setShowOnboarding(true)}
          />
        );

      case 'isn':
        return <CalculadoraISN onBack={goToDashboard} />;

      case 'sbc':
        return <CalculadoraSBC onBack={goToDashboard} />;

      case 'nomina':
        return <CalculadoraNomina onBack={goToDashboard} />;

      case 'finiquitos':
        return <CalculadoraFiniquitos onBack={goToDashboard} />;

      case 'cierre-nomina':
        return <CierreNomina onBack={goToDashboard} />;

      case 'resico':
        return <CalculadoraResico onBack={goToDashboard} />;

      case 'xml-excel':
        return <ConversorXML onBack={goToDashboard} />;

      case 'validador':
        return <ValidadorXML onBack={goToDashboard} />;

      case 'anexo24':
        return <ConciliadorAnexo24 onBack={goToDashboard} />;

      case 'spei':
        return <GeneradorSPEI onBack={goToDashboard} />;

      case 'timbrado':
        return (
          <TimbradoFacturas
            onBack={goToDashboard}
            onNavigateToValidador={() => navigateTo('validador')}
          />
        );

      case 'leasing':
        return <CalculadoraLeasing onBack={goToDashboard} />;

      case 'caja-codi': {
        const merchantId = activeTenantId ?? undefined;
        const cajaUrl = merchantId
          ? `https://caja.arksystems.site/?m=${encodeURIComponent(merchantId)}`
          : 'https://caja.arksystems.site/';
        window.open(cajaUrl, '_blank', 'noopener,noreferrer');
        goToDashboard();
        return null;
      }

      case 'guia-sat-imss':
        return <GuiaSATIMSS onBack={goToDashboard} />;

      case 'auditor-cobranza':
        return <AuditorCobranza onBack={goToDashboard} />;

      case 'mapa-activos':
        return <MapaActivos onBack={goToDashboard} />;

      case 'balance-general':
        return <CalculadoraBalance onBack={goToDashboard} />;

      case 'monitor-lfpiorpi':
        return <MonitorLFPIORPI onBack={goToDashboard} />;

      case 'recargos':
        return <CalculadoraRecargos onBack={goToDashboard} />;

      case 'modalidad40':
        return <Modalidad40 onBack={goToDashboard} />;

      case 'auditor-cfdi-atipico':
        return <AuditorCFDIAtipico />;

      case 'retencion-clinicas':
        return <RetencionClinicas onBack={goToDashboard} />;

      case 'repse':
        return <RepseTracker onBack={goToDashboard} />;

      case 'dashboard':
      default:
        return <Dashboard onSelectTool={navigateTo} navFilter={activeNavFilter} />;
    }
  };

  if (!isLoaded) {
    return (
      <main
        role="status"
        className="flex min-h-screen items-center justify-center bg-surface font-inter text-sm text-muted"
      >
        Validando tu sesión segura...
      </main>
    );
  }

  return (
    <>
      <SignedOut>
        <RegulatoryTicker />
        {currentBrand.id === 'canaco_merida' ? <CanacoLandingPage /> : <LandingPage />}
      </SignedOut>

      <SignedIn>
        {pendingLink && (
          <div className="mx-auto max-w-[1280px] px-6 py-3">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              {pendingLink.status === 'already_verified' || pendingLink.status === 'used' ? (
                <>
                  <p className="text-sm text-amber-800">
                    Este enlace ya no hace falta: el correo ya está confirmado.
                  </p>
                  <button
                    type="button"
                    onClick={dismissPendingLink}
                    className="mt-3 inline-flex items-center rounded-md border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-200"
                  >
                    Entendido
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-amber-800">
                    {pendingLink.action === 'reset' ? (
                      <>Este enlace es para restablecer la contraseña de otra cuenta </>
                    ) : pendingLink.maskedEmail ? (
                      <>
                        Este enlace es para la cuenta{' '}
                        <b className="font-mono">{pendingLink.maskedEmail}</b>{' '}
                      </>
                    ) : (
                      <>Este enlace es para otra cuenta </>
                    )}
                    y tienes abierta la sesión de <b className="font-mono">{user?.email ?? ''}</b>.
                    Cierra sesión para continuar.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingLink(null);
                      signOut();
                    }}
                    className="mt-3 inline-flex items-center rounded-md border border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-200"
                  >
                    Cerrar sesión y continuar
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        {currentBrand.id === 'canaco_merida' ? (
          <div className="min-h-screen bg-surface font-inter text-ink antialiased">
            <RegulatoryTicker onSelectTool={navigateTo} />
            <Header
              activeTool={activeTool === 'admin' ? 'admin' : activeNavFilter}
              currentToolLabel={activeTool === 'dashboard' ? undefined : toolLabels(activeTool)}
              onNavigate={handleNavigate}
              navItems={navItems}
            />

            {/* Selector y Catálogo de Expediente Único (Sprint 9) — oculto en consola admin */}
            {activeTool !== 'admin' && (
              <div className="w-full">
                <ExpedienteSelector />
                {!(activeTool === 'dashboard' && activeNavFilter === 'dof') && (
                  <div className="mx-auto max-w-[1280px] px-6 md:px-10">
                    <AlertasVigencia onVerTodos={() => handleNavigate('dof')} />
                  </div>
                )}
              </div>
            )}

            {/* Barra de Orientación Contextual (Breadcrumb) dentro de cualquier Herramienta */}
            {activeTool !== 'dashboard' && activeTool !== 'admin' && (
              <div className="mx-auto max-w-[1280px] px-6 pt-3 md:px-10">
                <div
                  aria-label="Ubicación actual en la suite"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white/90 px-4 py-2 text-xs shadow-sm"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Compass size={13} className="text-gold-dark" />
                    <button
                      type="button"
                      onClick={goToDashboard}
                      className="font-semibold text-muted transition hover:text-navy hover:underline"
                    >
                      {currentBrand.brandName}
                    </button>
                    <span className="text-line">›</span>
                    <button
                      type="button"
                      onClick={goToDashboard}
                      className="font-medium text-muted transition hover:text-navy hover:underline"
                    >
                      Catálogo de Herramientas
                    </button>
                    <span className="text-line">›</span>
                    <span className="rounded-md bg-navy/10 px-2 py-0.5 font-orbitron text-[10px] font-bold text-navy">
                      {toolLabels(activeTool) || activeTool}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={goToDashboard}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-navy transition hover:bg-cream/50"
                  >
                    <ArrowLeft size={12} />
                    <span>Volver al Catálogo Principal</span>
                  </button>
                </div>
              </div>
            )}

            {/* Pantalla/Tarjeta de Bienvenida Guiada Post-SIEM */}
            {showSiemWelcome && (
              <div className="mx-auto max-w-[1280px] px-6 pt-3 md:px-10">
                <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/60 p-4 text-xs text-emerald-950 shadow-sm sm:p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-2.5">
                      <Sparkles size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                      <div>
                        <div className="font-orbitron text-xs font-bold uppercase tracking-wider text-emerald-900">
                          ¡Bienvenido a tu Suite Fiscal Acreditada desde SIEM CANACO!
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                          <strong>¡Bienvenido a ARK LEDGER!</strong> Tu empresa ha sido importada
                          exitosamente desde el Registro SIEM. El Expediente Único está activo y
                          listo para tu primer cálculo y sellado criptográfico.
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={goToDashboard}
                            className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-100"
                          >
                            Ver Portal del Afiliado y 22 Herramientas
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('isn')}
                            className="rounded-lg border border-emerald-200 bg-emerald-100/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-200/70"
                          >
                            Abrir ISN Yucatán (3.75% / 3.0% MIPyME)
                          </button>
                          <button
                            type="button"
                            onClick={() => navigateTo('resico')}
                            className="rounded-lg border border-emerald-200 bg-emerald-100/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-200/70"
                          >
                            Abrir Calculadora RESICO
                          </button>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSiemWelcome(false)}
                      className="shrink-0 self-end rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:self-start"
                    >
                      Entendido
                    </button>
                  </div>
                </div>
              </div>
            )}

            <main className="pb-24 lg:pb-0">
              {activeTool === 'dashboard' && activeNavFilter === 'dof' ? (
                <section className="mx-auto max-w-[1280px] px-6 py-8 md:px-10">
                  <h1 className="font-playfair text-3xl font-bold text-ink">Avisos DOF</h1>
                  <AlertasVigencia />
                </section>
              ) : activeTool === 'dashboard' ? (
                <Dashboard
                  onSelectTool={navigateTo}
                  navFilter={activeNavFilter}
                  onOpenOnboarding={() => setShowOnboarding(true)}
                />
              ) : (
                <ErrorBoundary
                  key={activeTool}
                  toolName={toolLabels(activeTool)}
                  onReset={goToDashboard}
                >
                  <Suspense fallback={<ToolSkeleton />}>{renderTool()}</Suspense>
                </ErrorBoundary>
              )}
            </main>

            <Footer onSelectTool={navigateTo} />

            {/* Widget Flotante del Asistente Workers AI */}
            <AiAssistantWidget />

            {/* Modal de Onboarding y Quickstart (Aha! Moment en 60s) */}
            <OnboardingQuickstartModal
              isOpen={showOnboarding}
              onClose={() => setShowOnboarding(false)}
              onStartDemo={() => {
                loadDemoData();
                navigateTo('nomina');
              }}
              onSelectTool={(toolId) => {
                navigateTo(toolId);
              }}
            />
          </div>
        ) : (
          <div className="flex min-h-screen bg-paper font-sans text-ink antialiased">
            <Sidebar
              navItems={navItems}
              activeId={
                activeTool === 'admin'
                  ? adminInitialTab === 'leads'
                    ? 'admin-crm'
                    : 'admin'
                  : activeNavFilter
              }
              onNavigate={handleNavigate}
              open={sidebarOpen}
              onClose={() => setSidebarOpen(false)}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <Topbar
                onOpenSidebar={() => setSidebarOpen(true)}
                currentToolLabel={activeTool === 'dashboard' ? undefined : toolLabels(activeTool)}
              />
              <main className="flex-1 overflow-y-auto">
                {/* Selector y Catálogo de Expediente Único (Sprint 9) — oculto en consola admin */}
                {activeTool !== 'admin' && (
                  <div className="w-full">
                    <ExpedienteSelector />
                    {!(activeTool === 'dashboard' && activeNavFilter === 'dof') && (
                      <div className="mx-auto max-w-[1280px] px-6 md:px-10">
                        <AlertasVigencia onVerTodos={() => handleNavigate('dof')} />
                      </div>
                    )}
                  </div>
                )}

                {/* Barra de Orientación Contextual (Breadcrumb) dentro de cualquier Herramienta */}
                {activeTool !== 'dashboard' && activeTool !== 'admin' && (
                  <div className="mx-auto max-w-[1280px] px-6 pt-3 md:px-10">
                    <div
                      aria-label="Ubicación actual en la suite"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white/90 px-4 py-2 text-xs shadow-sm"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Compass size={13} className="text-gold-dark" />
                        <button
                          type="button"
                          onClick={goToDashboard}
                          className="font-semibold text-muted transition hover:text-navy hover:underline"
                        >
                          {currentBrand.brandName}
                        </button>
                        <span className="text-line">›</span>
                        <button
                          type="button"
                          onClick={goToDashboard}
                          className="font-medium text-muted transition hover:text-navy hover:underline"
                        >
                          Catálogo de Herramientas
                        </button>
                        <span className="text-line">›</span>
                        <span className="rounded-md bg-navy/10 px-2 py-0.5 font-orbitron text-[10px] font-bold text-navy">
                          {toolLabels(activeTool) || activeTool}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={goToDashboard}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-navy transition hover:bg-cream/50"
                      >
                        <ArrowLeft size={12} />
                        <span>Volver al Catálogo Principal</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Pantalla/Tarjeta de Bienvenida Guiada Post-SIEM */}
                {showSiemWelcome && (
                  <div className="mx-auto max-w-[1280px] px-6 pt-3 md:px-10">
                    <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-white to-emerald-50/60 p-4 text-xs text-emerald-950 shadow-sm sm:p-5">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="flex items-start gap-2.5">
                          <Sparkles size={18} className="mt-0.5 shrink-0 text-emerald-600" />
                          <div>
                            <div className="font-orbitron text-xs font-bold uppercase tracking-wider text-emerald-900">
                              ¡Bienvenido a tu Suite Fiscal Acreditada desde SIEM CANACO!
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                              <strong>¡Bienvenido a ARK LEDGER!</strong> Tu empresa ha sido
                              importada exitosamente desde el Registro SIEM. El Expediente Único
                              está activo y listo para tu primer cálculo y sellado criptográfico.
                            </p>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={goToDashboard}
                                className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-[11px] font-bold text-emerald-900 transition hover:bg-emerald-100"
                              >
                                Ver Portal del Afiliado y 22 Herramientas
                              </button>
                              <button
                                type="button"
                                onClick={() => navigateTo('isn')}
                                className="rounded-lg border border-emerald-200 bg-emerald-100/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-200/70"
                              >
                                Abrir ISN Yucatán (3.75% / 3.0% MIPyME)
                              </button>
                              <button
                                type="button"
                                onClick={() => navigateTo('resico')}
                                className="rounded-lg border border-emerald-200 bg-emerald-100/70 px-3 py-1.5 text-[11px] font-semibold text-emerald-900 transition hover:bg-emerald-200/70"
                              >
                                Abrir Calculadora RESICO
                              </button>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowSiemWelcome(false)}
                          className="shrink-0 self-end rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-700 transition hover:bg-emerald-100 sm:self-start"
                        >
                          Entendido
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <main className="pb-24 lg:pb-0">
                  {activeTool === 'dashboard' && activeNavFilter === 'dof' ? (
                    <section className="mx-auto max-w-[1280px] px-6 py-8 md:px-10">
                      <h1 className="font-playfair text-3xl font-bold text-ink">Avisos DOF</h1>
                      <AlertasVigencia />
                    </section>
                  ) : activeTool === 'dashboard' ? (
                    <Dashboard
                      onSelectTool={navigateTo}
                      navFilter={activeNavFilter}
                      onOpenOnboarding={() => setShowOnboarding(true)}
                    />
                  ) : (
                    <ErrorBoundary
                      key={activeTool}
                      toolName={toolLabels(activeTool)}
                      onReset={goToDashboard}
                    >
                      <Suspense fallback={<ToolSkeleton />}>{renderTool()}</Suspense>
                    </ErrorBoundary>
                  )}
                </main>

                <Footer onSelectTool={navigateTo} />

                {/* Widget Flotante del Asistente Workers AI */}
                <AiAssistantWidget />

                {/* Modal de Onboarding y Quickstart (Aha! Moment en 60s) */}
                <OnboardingQuickstartModal
                  isOpen={showOnboarding}
                  onClose={() => setShowOnboarding(false)}
                  onStartDemo={() => {
                    loadDemoData();
                    navigateTo('nomina');
                  }}
                  onSelectTool={(toolId) => {
                    navigateTo(toolId);
                  }}
                />
              </main>
            </div>
          </div>
        )}
      </SignedIn>

      {/* Modal Público de Verificación Criptográfica de Papel de Trabajo (QR) */}
      {verifyHash && (
        <VerificacionPublicaModal
          hash={verifyHash}
          isOpen={Boolean(verifyHash)}
          onClose={() => {
            setVerifyHash(null);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('verify');
              url.searchParams.delete('hash');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      )}

      {/* Modal de Aceptación de Invitación a Despacho */}
      {inviteToken && (
        <InviteAcceptModal
          token={inviteToken}
          isOpen={Boolean(inviteToken)}
          onClose={() => {
            setInviteToken(null);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('auth');
              url.searchParams.delete('token');
              window.history.replaceState({}, '', url.toString());
            }
          }}
          onSuccess={() => {
            setInviteToken(null);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('auth');
              url.searchParams.delete('token');
              window.history.replaceState({}, '', url.toString());
            }
          }}
        />
      )}
    </>
  );
}

// ═════════════════════════════════════════════════════════════════
// DASHBOARD
// ═════════════════════════════════════════════════════════════════
interface DashboardProps {
  onSelectTool: (tool: ToolId) => void;
  navFilter: NavFilter;
  onOpenOnboarding?: () => void;
}

function DashboardSection({
  id,
  modulo,
  title,
  description,
  navFilter,
  onSelectTool,
}: {
  id: string;
  modulo: ModuloId;
  title: string;
  description: string;
  navFilter: NavFilter;
  onSelectTool: (tool: ToolId) => void;
}) {
  if (navFilter !== 'dashboard' && navFilter !== modulo) return null;
  return (
    <CategorySection id={id} title={title} description={description} columns={3}>
      {Object.entries(HERRAMIENTAS_UI)
        .filter(([, ui]) => ui.modulo === modulo)
        .sort((a, b) => a[1].orden - b[1].orden)
        .map(([toolId, ui]) => (
          <ToolCard
            key={toolId}
            icon={ui.icono}
            title={ui.titulo}
            description={ui.descripcion}
            badge={ui.badge}
            onSelect={() => onSelectTool(toolId as ToolId)}
          />
        ))}
    </CategorySection>
  );
}

function prioridadRank(p: string): number {
  if (p === 'alta') return 0;
  if (p === 'media') return 1;
  return 2;
}

function Dashboard({ onSelectTool, navFilter }: DashboardProps) {
  const { activeClient } = useExpediente();
  const sector = sectorDeCliente(activeClient ?? null);
  const entidad = (activeClient?.metadata?.entidad as string | undefined) ?? null;
  const [showEmailConfirmed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem(EMAIL_CONFIRMED_KEY) === '1';
  });
  useEffect(() => {
    if (showEmailConfirmed) {
      sessionStorage.removeItem(EMAIL_CONFIRMED_KEY);
    }
  }, [showEmailConfirmed]);

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-6 md:px-10">
      {showEmailConfirmed && (
        <section className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="text-sm font-semibold text-green-800">
            Correo confirmado y contraseña creada.
          </p>
        </section>
      )}
      {/* Banner de Ventanilla Institucional CANACO HENEQUÉN */}
      {currentBrand.features.ventanillaPagos && (
        <section className="mb-6">
          <CanacoPortalBanner />
        </section>
      )}

      {/* Page header */}
      <div className="border-b border-line bg-surface px-0 pb-0 pt-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-[25px] font-semibold leading-[1.15] tracking-[-0.012em] text-ink">
              Panel del despacho
            </h1>
            <p className="mt-1.5 max-w-[62ch] text-[12.5px] text-muted">
              Estado operativo del ejercicio 2026. Los importes provienen de cédulas emitidas y no
              constituyen declaraciones presentadas.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#CBE0D3] bg-ok-wash px-2 py-1 font-mono text-[10.5px] font-medium tracking-[0.04em] text-ok">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                Catálogo DOF verificado
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-line-2 bg-surface-2 px-2 py-1 font-mono text-[10.5px] font-medium tracking-[0.04em] text-slate">
                Ejercicio <b className="ml-1 font-semibold text-ink">2026</b>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-line-2 bg-surface-2 px-2 py-1 font-mono text-[10.5px] font-medium tracking-[0.04em] text-slate">
                Corte <b className="ml-1 font-semibold text-ink">2026-11-22</b>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectTool('isn')}
              className="inline-flex h-[32px] items-center gap-1.5 rounded-[5px] bg-ink-2 px-3 text-[12.5px] font-semibold text-[#F5F3EE] transition hover:bg-ink"
            >
              Nueva cédula
            </button>
          </div>
        </div>
        <div className="mt-4 flex gap-0.5">
          <button className="border-b-2 border-brass-2 px-3 py-2 text-[12.5px] font-semibold text-ink">
            Resumen
          </button>
          <button
            type="button"
            onClick={() => onSelectTool('isn')}
            className="border-b-2 border-transparent px-3 py-2 text-[12.5px] font-medium text-muted transition hover:text-ink"
          >
            Cédulas
          </button>
          <button
            type="button"
            onClick={() => onSelectTool('isn')}
            className="border-b-2 border-transparent px-3 py-2 text-[12.5px] font-medium text-muted transition hover:text-ink"
          >
            Catálogo
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
        {/* Left column: Reminders + shortcuts */}
        <aside className="space-y-4">
          <div className="rounded-[8px] border border-line bg-surface p-4 shadow-sh1">
            <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              Recordatorios
            </div>
            <ul className="space-y-2 text-[13px] text-ink">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brass-2" />
                <span>DOF 2026 vigente — UMA $117.31</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brass-2" />
                <span>TOPE SBC: 25 UMAs ($2,932.75)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-brass-2" />
                <span>SMG 2026: $315.04</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => onSelectTool('recargos')}
              className="mt-3 w-full text-left text-[11px] font-bold uppercase tracking-wider text-brass transition hover:underline"
            >
              Ver todos →
            </button>
          </div>

          <div className="rounded-[8px] border border-line bg-surface p-4 shadow-sh1">
            <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              Accesos rápidos
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Nómina', tool: 'nomina' },
                { label: 'ISR', tool: 'isn' },
                { label: 'SBC', tool: 'sbc' },
                { label: 'Resico', tool: 'resico' },
              ].map((q) => (
                <button
                  key={q.tool}
                  type="button"
                  onClick={() => onSelectTool(q.tool as ToolId)}
                  className="rounded-[5px] border border-line bg-surface-2 px-2 py-1.5 text-[11px] font-bold text-ink transition hover:bg-ink-2 hover:text-[#F5F3EE]"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main area */}
        <main className="space-y-6">
          {/* KPI strip */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'UMA 2026', value: '$117.31', detail: 'Diaria', stripe: 'brass' },
              { label: 'SMG 2026', value: '$315.04', detail: 'Diario', stripe: 'ok' },
              { label: 'TOPE SBC', value: '$2,932.75', detail: '25 UMAs', stripe: 'warn' },
              {
                label: 'Herramientas',
                value: String(TOTAL_HERRAMIENTAS),
                detail: 'En catálogo',
                stripe: 'info',
              },
            ].map((k) => (
              <div
                key={k.label}
                className="relative overflow-hidden rounded-[8px] border border-line bg-surface p-4 shadow-sh1"
              >
                <span
                  className={`absolute bottom-0 left-0 top-0 w-[2px] ${
                    k.stripe === 'brass'
                      ? 'bg-brass-2'
                      : k.stripe === 'ok'
                        ? 'bg-ok'
                        : k.stripe === 'warn'
                          ? 'bg-warn'
                          : 'bg-info'
                  }`}
                />
                <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">
                  {k.label}
                </div>
                <div className="mt-1 font-mono text-[18px] font-semibold tabular-nums text-ink">
                  {k.value}
                </div>
                <div className="mt-1 text-[11px] text-muted">{k.detail}</div>
              </div>
            ))}
          </section>

          {/* Period comparison table */}
          <section className="rounded-[8px] border border-line bg-surface shadow-sh1">
            <div className="border-b border-line px-4 py-3 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
              Comparativo de período
            </div>
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-muted">
                  <th className="px-4 py-2 text-left font-semibold">Concepto</th>
                  <th className="px-4 py-2 text-right font-semibold">Actual</th>
                  <th className="px-4 py-2 text-right font-semibold">Anterior</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-line">
                  <td className="px-4 py-2 text-ink">UMA</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-ink">$117.31</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-muted">
                    $113.14
                  </td>
                </tr>
                <tr className="border-t border-line">
                  <td className="px-4 py-2 text-ink">SMG</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-ink">$315.04</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-muted">
                    $278.80
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Tool sections */}
          <div className="space-y-6">
            {sector === 'general' ? (
              MODULOS.map((m) => (
                <DashboardSection
                  key={m.id}
                  id={m.id}
                  modulo={m.id}
                  title={m.titulo}
                  description={m.descripcion}
                  navFilter={navFilter}
                  onSelectTool={onSelectTool}
                />
              ))
            ) : (
              <>
                {navFilter === 'dashboard' && <FichaFiscalCard client={activeClient} />}
                {navFilter === 'dashboard' && (
                  <CategorySection
                    id="prioridad-medicina"
                    title="Prioridad para Medicina"
                    description="Herramientas que más usa un médico o clínica. Las demás siguen abajo, por módulo."
                    columns={3}
                  >
                    {ORDEN_ALTA_MEDICINA.filter(
                      (id) => prioridadEn('medicina', id, { entidad }) === 'alta'
                    ).map((toolId) => {
                      const ui = HERRAMIENTAS_UI[toolId];
                      if (!ui) return null;
                      return (
                        <ToolCard
                          key={toolId}
                          icon={ui.icono}
                          title={ui.titulo}
                          description={ui.descripcion}
                          badge={ui.badge}
                          onSelect={() => onSelectTool(toolId as ToolId)}
                        />
                      );
                    })}
                  </CategorySection>
                )}
                {MODULOS.map((m) => {
                  if (navFilter !== 'dashboard' && navFilter !== m.id) return null;
                  let tools = Object.entries(HERRAMIENTAS_UI).filter(
                    ([, ui]) => ui.modulo === m.id
                  );
                  if (navFilter === 'dashboard') {
                    tools = tools.filter(
                      ([id]) => prioridadEn('medicina', id, { entidad }) !== 'alta'
                    );
                  }
                  tools = tools.sort((a, b) => {
                    const pa = prioridadRank(prioridadEn('medicina', a[0], { entidad }));
                    const pb = prioridadRank(prioridadEn('medicina', b[0], { entidad }));
                    if (pa !== pb) return pa - pb;
                    return a[1].orden - b[1].orden;
                  });
                  if (tools.length === 0) return null;
                  return (
                    <CategorySection
                      key={m.id}
                      id={m.id}
                      title={m.titulo}
                      description={m.descripcion}
                      columns={3}
                    >
                      {tools.map(([toolId, ui]) => (
                        <ToolCard
                          key={toolId}
                          icon={ui.icono}
                          title={ui.titulo}
                          description={ui.descripcion}
                          badge={ui.badge}
                          onSelect={() => onSelectTool(toolId as ToolId)}
                        />
                      ))}
                    </CategorySection>
                  );
                })}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export interface PlaceholderToolProps {
  name: string;
  onBack: () => void;
}

export function PlaceholderTool({ name, onBack }: PlaceholderToolProps) {
  return (
    <div className="mx-auto max-w-[760px] px-6 py-20 text-center md:px-10">
      <div className="font-orbitron text-[10px] font-bold uppercase tracking-[0.24em] text-gold-dark">
        Herramienta en construcción
      </div>
      <h2 className="mt-4 font-playfair text-[36px] font-black leading-[1] text-ink">{name}</h2>
      <p className="mt-4 font-inter text-[14px] leading-[1.6] text-muted">
        Esta herramienta estará disponible en el próximo sprint. Vuelve al dashboard para explorar
        las que ya están listas.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="glass-btn glass-btn-primary mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 font-orbitron text-[11px] font-bold uppercase tracking-[0.14em]"
      >
        Volver al dashboard
      </button>
    </div>
  );
}

export default App;
