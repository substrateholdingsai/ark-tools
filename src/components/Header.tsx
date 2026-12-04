/**
 * Header
 *
 * Header sticky con logo, navegación y controles multi-tenant nativos.
 * Incluye navegación por categorías adaptable a móvil y escritorio.
 */

import { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronDown,
  LogOut,
  Plus,
  Check,
  MessageSquare,
  Crown,
  Users,
  Menu,
  X,
} from 'lucide-react';
import { SignedIn, SignedOut, useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/cn';
import { BrandLogo } from './brand';
import { currentBrand } from '@/config/brand';
import { TeamModal } from './team/TeamModal';
import { Button, Chip } from './ds';

export interface NavItem {
  id: string;
  label: string;
}

interface HeaderProps {
  /** Herramienta activa (para resaltar en nav) */
  activeTool?: string | null;
  currentToolLabel?: string;
  /** Callback al hacer click en un item de nav */
  onNavigate?: (id: string) => void;
  /** Items de navegación */
  navItems?: NavItem[];
  className?: string;
  onOpenAuthModal?: () => void;
}

const defaultNavItems: NavItem[] = [
  { id: 'todas', label: 'Herramientas' },
  { id: 'fiscal', label: 'Fiscal' },
  { id: 'sat', label: 'SAT' },
  { id: 'cobros', label: 'Cobros' },
  { id: 'docs', label: 'Docs' },
];

export function Header({
  activeTool,
  currentToolLabel,
  onNavigate,
  navItems = defaultNavItems,
  className,
  onOpenAuthModal,
}: HeaderProps) {
  const {
    user,
    tenantName,
    tenants,
    organization,
    switchTenant,
    createTenant,
    signOut,
    platformRole,
  } = useAuth();

  const [orgOpen, setOrgOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [isCreatingTenant, setIsCreatingTenant] = useState(false);
  const [newTenantName, setNewTenantName] = useState('');
  const [actionError, setActionError] = useState('');
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [billingStatus, setBillingStatus] = useState<{
    isPro: boolean;
    plan?: string;
    currentPeriodEnd?: string | null;
  } | null>(null);

  const orgRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  // Cerrar dropdowns al hacer clic fuera
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (orgRef.current && !orgRef.current.contains(event.target as Node)) {
        setOrgOpen(false);
        setIsCreatingTenant(false);
      }
      if (userRef.current && !userRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenantName.trim()) return;
    setActionError('');
    try {
      await createTenant(newTenantName.trim());
      setNewTenantName('');
      setIsCreatingTenant(false);
      setOrgOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo crear el despacho.');
    }
  };

  const handleSignOut = async () => {
    setActionError('');
    try {
      await signOut();
      setUserMenuOpen(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo cerrar la sesión.');
    }
  };

  const userInitials = (user?.fullName || user?.email || 'U').slice(0, 2).toUpperCase();
  const canManageDelegaciones =
    import.meta.env.VITE_CANACO_DELEGACIONES === 'true' &&
    currentBrand.id === 'canaco_merida' &&
    tenants.some((tenant) => tenant.id === 'canaco_merida' && tenant.role !== 'member');

  useEffect(() => {
    const loadBilling = async () => {
      try {
        const orgAny = organization as any;
        const tenantsAny = tenants as any;
        const userAny = user as any;
        const currentTenant =
          orgAny?.id || tenantsAny?.find?.((t: any) => t.isDefault)?.id || userAny?.tenantId;
        const tenantId = currentTenant || 'ark';
        const res = await fetch(`/api/billing/status?tenant_id=${encodeURIComponent(tenantId)}`);
        if (res.ok) {
          const data = (await res.json()) as any;
          setBillingStatus({
            isPro: Boolean(data?.is_pro),
            plan: data?.plan,
            currentPeriodEnd: data?.subscription?.currentPeriodEnd || null,
          });
        }
      } catch {
        // ignore
      }
    };
    void loadBilling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(user as any)?.tenantId, organization, tenants]);

  return (
    <header
      className={cn('sticky top-0 z-50 border-b border-ds-hairline bg-surface', className)}
      style={{ paddingTop: 'var(--safe-area-inset-top)' }}
    >
      <div className="mx-auto flex min-h-[64px] max-w-[1280px] items-center justify-between gap-2 px-4 md:min-h-[68px] md:gap-4 md:px-10 2xl:max-w-[1536px]">
        {/* Logo + Nombre */}
        <button
          type="button"
          className="flex min-w-0 items-center gap-2 text-left md:gap-4"
          onClick={() => onNavigate?.('dashboard')}
          aria-label={`${currentBrand.brandName}: volver al catálogo`}
        >
          <BrandLogo size={32} />
          <div className="min-w-0 leading-none">
            <div className="orbitron font-orbitron text-[10px] font-black tracking-[0.08em] text-navy sm:text-[14px] sm:tracking-[0.18em]">
              {currentBrand.brandName}
            </div>
            <div className="mt-[2px] hidden text-[8.5px] font-bold uppercase tracking-[0.22em] text-muted sm:block">
              {currentBrand.headerSubtitle}
            </div>
          </div>
        </button>

        {/* Nav (desktop) */}
        <nav
          aria-label="Categorías de herramientas"
          className="hidden items-center gap-3 font-sans text-sm font-medium text-muted 2xl:flex"
        >
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate?.(item.id)}
              className={cn(
                'min-h-10 rounded-md px-2 transition hover:bg-ds-canvas hover:text-ink',
                activeTool === item.id && 'text-ds-primary'
              )}
              aria-pressed={activeTool === item.id}
            >
              {item.label}
            </button>
          ))}
          <div className="h-4 w-px bg-line" />
          {currentToolLabel ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate?.('back')}
                className="inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-ds-primary hover:bg-ds-primary-tint"
              >
                <ArrowLeft size={13} />
                Catálogo
              </button>
              <span className="max-w-[160px] truncate text-ink" title={currentToolLabel}>
                {currentToolLabel}
              </span>
            </>
          ) : (
            <Chip>TABLAS 2026</Chip>
          )}
        </nav>

        {/* Auth & Multi-tenant (Desktop & Mobile) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setNavOpen(!navOpen)}
            aria-label={navOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={navOpen}
            aria-controls="header-mobile-nav"
            className="min-h-10 rounded-md border border-ds-border-input p-2 text-ink 2xl:hidden"
          >
            {navOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
          <a
            href={currentBrand.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden min-h-10 items-center gap-1.5 rounded-md border border-ds-hairline bg-surface px-3 py-2 font-sans text-sm font-medium text-ds-success transition hover:bg-ds-canvas xl:inline-flex"
            title={`Soporte y atención directa por WhatsApp (${currentBrand.supportPhone})`}
          >
            <MessageSquare size={13} />
            <span>Soporte</span>
          </a>

          <SignedOut>
            <div className="flex items-center gap-1.5">
              <Chip className="hidden sm:inline-flex">
                <Crown className="h-3 w-3 text-muted" />
                <span>GRATIS</span>
              </Chip>
              <Button variant="primary" onClick={() => onOpenAuthModal?.()}>
                ACCESO DESPACHOS
              </Button>
            </div>
          </SignedOut>

          <SignedIn>
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Plan Badge Pro/Gratis */}
              <Chip
                className="hidden xl:inline-flex"
                title={
                  billingStatus?.isPro && billingStatus?.currentPeriodEnd
                    ? `Renueva/caduca: ${billingStatus.currentPeriodEnd}`
                    : billingStatus?.isPro
                      ? 'Plan Pro activo'
                      : 'Plan Gratis'
                }
              >
                <Crown
                  className={cn('h-3 w-3', billingStatus?.isPro ? 'text-gold-dark' : 'text-muted')}
                />
                <span>{billingStatus?.isPro ? 'PRO' : 'GRATIS'}</span>
              </Chip>
              {/* D1 Cloud Status */}
              <Chip className="hidden text-ds-success xl:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ds-success" />
                <span>D1 Nube Activa</span>
              </Chip>

              {/* Selector Multi-Tenant (Despacho / Empresa) */}
              <div className="relative" ref={orgRef}>
                <button
                  type="button"
                  onClick={() => setOrgOpen(!orgOpen)}
                  className="flex min-h-10 max-w-[110px] items-center gap-1.5 rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm font-medium text-ink transition hover:bg-ds-canvas sm:max-w-[200px] sm:gap-2"
                  title="Cambiar de despacho o crear nuevo"
                  aria-label="Cambiar de despacho o crear nuevo"
                  aria-expanded={orgOpen}
                >
                  <Building2 size={14} className="shrink-0 text-gold-dark" />
                  <span className="hidden truncate sm:inline">{tenantName || 'Mi Despacho'}</span>
                  <ChevronDown
                    size={13}
                    className={cn('text-muted transition-transform', orgOpen && 'rotate-180')}
                  />
                </button>

                {orgOpen && (
                  <div className="fixed inset-x-4 top-[64px] z-50 mt-2 rounded-lg border border-ds-hairline bg-surface p-2 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:w-64">
                    {actionError && (
                      <p
                        role="alert"
                        className="mb-2 rounded-md bg-ds-canvas p-2 text-xs text-ds-error"
                      >
                        {actionError}
                      </p>
                    )}
                    <div className="mb-1 border-b border-ds-hairline px-3 py-1.5 font-sans text-xs font-medium text-muted">
                      Espacio de Trabajo / Despacho
                    </div>

                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {(tenants || []).map((t: any) => {
                        const isCurrent = (organization?.id || '') === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              switchTenant(t.id);
                              setOrgOpen(false);
                            }}
                            className={cn(
                              'flex min-h-10 w-full items-center justify-between rounded-md px-3 py-2 text-left font-sans text-sm transition',
                              isCurrent
                                ? 'bg-ds-primary-tint font-semibold text-ds-primary'
                                : 'text-ink hover:bg-ds-canvas'
                            )}
                          >
                            <span className="truncate">{t.name}</span>
                            {isCurrent && <Check size={14} className="shrink-0 text-ds-primary" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2 space-y-1 border-t border-line/60 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOrgOpen(false);
                          setTeamModalOpen(true);
                        }}
                        className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 font-sans text-sm font-medium text-ink transition hover:bg-ds-canvas"
                      >
                        <Users size={14} className="text-gold-dark" />
                        <span>Equipo y Colaboradores</span>
                      </button>

                      {!isCreatingTenant ? (
                        <button
                          type="button"
                          onClick={() => setIsCreatingTenant(true)}
                          className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 font-sans text-sm font-medium text-ink transition hover:bg-ds-canvas"
                        >
                          <Plus size={14} className="text-gold-dark" />
                          <span>Crear Nuevo Despacho</span>
                        </button>
                      ) : (
                        <form onSubmit={handleCreateTenant} className="space-y-2 p-1">
                          <input
                            type="text"
                            autoFocus
                            placeholder="Nombre del despacho..."
                            value={newTenantName}
                            onChange={(e) => setNewTenantName(e.target.value)}
                            className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 font-sans text-sm outline-none focus:border-ds-primary"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="submit"
                              className="min-h-10 flex-1 rounded-md border border-ds-primary bg-ds-primary px-3 py-2 font-sans text-sm font-semibold text-white transition hover:bg-ds-primary-hover"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsCreatingTenant(false)}
                              className="min-h-10 rounded-md border border-ds-border-input px-3 py-2 font-sans text-sm text-muted transition hover:bg-ds-canvas"
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Botón Acceso Rápido Super Admin o Admin CANACO */}
              {(platformRole === 'super_admin' ||
                canManageDelegaciones ||
                user?.email?.toLowerCase() === 'horus.i2d@gmail.com') && (
                <button
                  type="button"
                  onClick={() => onNavigate?.('admin')}
                  className={cn(
                    'flex min-h-10 items-center gap-1.5 rounded-md border px-3 py-2 font-sans text-sm font-semibold transition',
                    activeTool === 'admin'
                      ? 'border-ds-primary bg-ds-primary-tint text-ds-primary'
                      : 'border-ds-hairline bg-surface text-ink hover:bg-ds-canvas'
                  )}
                  title={
                    currentBrand.id === 'canaco_merida' ||
                    user?.email?.toLowerCase() === 'horus.i2d@gmail.com'
                      ? 'Consola de Padrón SIEM CANACO'
                      : 'Consola de Super Administrador'
                  }
                >
                  <Crown size={13} className="text-gold" />
                  <span className="font-sans text-xs font-semibold">
                    {currentBrand.id === 'canaco_merida' ||
                    user?.email?.toLowerCase() === 'horus.i2d@gmail.com'
                      ? 'PADRÓN'
                      : 'ADMIN'}
                  </span>
                </button>
              )}

              {/* Menú de Usuario */}
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-ds-primary bg-ds-primary font-sans text-sm font-semibold text-white transition hover:bg-ds-primary-hover"
                  title={user?.email || 'Perfil'}
                  aria-label="Abrir menú de usuario"
                  aria-expanded={userMenuOpen}
                >
                  {userInitials}
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-ds-hairline bg-surface p-2">
                    <div className="border-b border-ds-hairline px-3 py-2">
                      <div className="flex items-center justify-between gap-1">
                        <div className="truncate text-sm font-semibold text-ink">
                          {user?.fullName || 'Contador'}
                        </div>
                        {platformRole === 'super_admin' && (
                          <span className="rounded bg-ds-primary-tint px-1 text-xs font-semibold text-ds-primary">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-muted">{user?.email}</div>
                    </div>

                    <div className="space-y-0.5 pt-1">
                      {platformRole === 'super_admin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserMenuOpen(false);
                            onNavigate?.('admin');
                          }}
                          className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left font-sans text-sm font-medium text-ink transition hover:bg-ds-canvas"
                        >
                          <Crown size={13} className="text-gold" />
                          <span>Consola Super Admin</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setTeamModalOpen(true);
                        }}
                        className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left font-sans text-sm font-medium text-ink transition hover:bg-ds-canvas"
                      >
                        <Users size={13} className="text-gold-dark" />
                        <span>Equipo del Despacho</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left font-sans text-sm font-medium text-ds-error transition hover:bg-ds-canvas"
                      >
                        <LogOut size={13} />
                        <span>Cerrar Sesión</span>
                      </button>
                    </div>
                    {actionError && (
                      <p role="alert" className="px-3 pt-2 text-xs text-ds-error">
                        {actionError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </SignedIn>
        </div>
      </div>
      {navOpen && (
        <nav
          id="header-mobile-nav"
          aria-label="Menú de categorías de herramientas"
          className="flex flex-wrap items-center gap-2 border-t border-line/70 px-4 py-2.5 2xl:hidden"
        >
          {currentToolLabel && (
            <button
              type="button"
              onClick={() => {
                onNavigate?.('back');
                setNavOpen(false);
              }}
              className="inline-flex min-h-10 items-center gap-1 rounded-md bg-ds-primary px-3 py-2 font-sans text-sm font-semibold text-white"
            >
              <ArrowLeft size={13} />
              Catálogo
            </button>
          )}
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate?.(item.id);
                setNavOpen(false);
              }}
              className={cn(
                'min-h-10 rounded-md border px-3 py-2 font-sans text-sm font-medium transition',
                activeTool === item.id
                  ? 'border-ds-primary bg-ds-primary-tint text-ds-primary'
                  : 'border-ds-border-input bg-surface text-muted'
              )}
              aria-pressed={activeTool === item.id}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}

      {/* Modal de Equipo y Colaboradores */}
      <TeamModal isOpen={teamModalOpen} onClose={() => setTeamModalOpen(false)} />
    </header>
  );
}

export default Header;
