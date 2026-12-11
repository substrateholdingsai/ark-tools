import { useState } from 'react';
import { ChevronDown, Crown, LogOut, Target, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { currentBrand } from '@/config/brand';
import { CanacoLogo } from './brand/CanacoLogo';
import { TeamModal } from './team/TeamModal';
import { Button } from './ds';
import { canOpenAdmin } from '@/lib/adminAccess';

export interface SidebarNavItem {
  id: string;
  label: string;
}

interface SidebarProps {
  navItems: SidebarNavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  open: boolean;
  onClose: () => void;
}

const ROLE_LABELS: Record<'owner' | 'admin' | 'member', string> = {
  owner: 'Titular',
  admin: 'Administrador',
  member: 'Miembro',
};

export function Sidebar({ navItems, activeId, onNavigate, open, onClose }: SidebarProps) {
  const { user, tenantName, tenants, organization, orgRole, switchTenant, signOut, platformRole } =
    useAuth();
  const [orgOpen, setOrgOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const canManageDelegaciones =
    import.meta.env.VITE_CANACO_DELEGACIONES === 'true' &&
    currentBrand.id === 'canaco_merida' &&
    tenants.some((tenant) => tenant.id === 'canaco_merida' && tenant.role !== 'member');

  const userInitials = (user?.fullName || user?.email || 'U').slice(0, 2).toUpperCase();
  const roleLabel = orgRole ? ROLE_LABELS[orgRole] : null;

  const handleSignOut = async () => {
    setSignOutError('');
    try {
      await signOut();
    } catch (err) {
      setSignOutError(err instanceof Error ? err.message : 'No se pudo cerrar la sesión.');
    }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-ink/40 transition-opacity md:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col overflow-hidden border-r border-ds-hairline bg-surface transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 border-b border-ds-hairline px-4 py-4">
            <span className="grid h-8 w-8 flex-none place-items-center rounded-md border border-ds-hairline bg-ds-primary-tint">
              {currentBrand.id === 'canaco_merida' ? (
                <CanacoLogo size={22} variant="symbol" />
              ) : (
                <svg
                  className="h-4 w-4 text-ds-primary"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M5 2.5h6.5L15 6v11.5H5z" />
                  <path d="M11.5 2.5V6H15" />
                  <path d="M7.5 10h5M7.5 13h3.5" />
                </svg>
              )}
            </span>
            <div className="min-w-0">
              <div className="truncate font-sans text-sm font-semibold text-ink">
                {currentBrand.brandName}
              </div>
              <div className="mt-0.5 truncate font-sans text-xs font-medium text-muted">
                {currentBrand.id === 'canaco_merida'
                  ? currentBrand.headerSubtitle
                  : 'Suite fiscal MX'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOrgOpen((value) => !value)}
            className="mx-3 mt-3 flex min-h-10 items-center gap-2.5 rounded-md border border-ds-border-input bg-surface px-3 py-2 text-left transition-colors hover:bg-ds-canvas"
            aria-expanded={orgOpen}
          >
            <span className="grid h-7 w-7 flex-none place-items-center rounded-md bg-ds-primary-tint font-sans text-xs font-semibold text-ds-primary">
              {(tenantName || 'AR').slice(0, 2).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-sans text-sm font-semibold text-ink">
                {tenantName || 'Mi Despacho'}
              </span>
              <span className="block truncate font-sans text-xs text-muted">
                {organization?.id || 'ARK'}
              </span>
            </span>
            <ChevronDown className="h-4 w-4 text-muted" />
          </button>
          {orgOpen && (
            <div className="mx-3 mt-1 max-h-48 space-y-1 overflow-y-auto rounded-md border border-ds-border-input bg-surface p-1.5">
              {(tenants || []).map((tenant) => {
                const isCurrent = (organization?.id || '') === tenant.id;
                return (
                  <button
                    key={tenant.id}
                    type="button"
                    onClick={() => {
                      switchTenant(tenant.id);
                      setOrgOpen(false);
                    }}
                    className={`flex min-h-10 w-full items-center justify-between rounded-md px-3 py-2 text-left font-sans text-sm transition-colors ${
                      isCurrent
                        ? 'bg-ds-primary-tint font-semibold text-ds-primary'
                        : 'text-ink-3 hover:bg-ds-canvas'
                    }`}
                  >
                    <span className="truncate">{tenant.name}</span>
                    {isCurrent && <span className="text-ds-primary">●</span>}
                  </button>
                );
              })}
            </div>
          )}

          <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label="Módulos">
            <div className="mb-2 px-3 pt-2 font-sans text-xs font-medium text-muted">
              Navegación
            </div>
            {navItems.map((item) => {
              const active = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    onClose();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-10 w-full items-center rounded-md px-3 py-2 text-left font-sans text-sm transition-colors ${
                    active
                      ? 'bg-ds-primary-tint font-semibold text-ds-primary'
                      : 'font-medium text-ink-3 hover:bg-ds-canvas'
                  }`}
                >
                  <span className="flex-1 truncate">{item.label}</span>
                </button>
              );
            })}

            {canOpenAdmin({
              platformRole,
              email: user?.email,
              canManageDelegaciones,
            }) && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('admin');
                    onClose();
                  }}
                  aria-current={activeId === 'admin' ? 'page' : undefined}
                  className={`mt-2 flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left font-sans text-sm transition-colors ${
                    activeId === 'admin'
                      ? 'bg-ds-primary-tint font-semibold text-ds-primary'
                      : 'font-medium text-ink-3 hover:bg-ds-canvas'
                  }`}
                >
                  <Crown className="h-4 w-4 text-ds-primary" />
                  <span className="flex-1 truncate">ADMIN</span>
                </button>
                {platformRole === 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('admin-crm');
                      onClose();
                    }}
                    aria-current={activeId === 'admin-crm' ? 'page' : undefined}
                    className={`mt-1 flex min-h-10 w-full items-center gap-2 rounded-md px-3 py-2 text-left font-sans text-sm transition-colors ${
                      activeId === 'admin-crm'
                        ? 'bg-ds-primary-tint font-semibold text-ds-primary'
                        : 'font-medium text-ink-3 hover:bg-ds-canvas'
                    }`}
                  >
                    <Target className="h-4 w-4 text-ds-primary" />
                    <span className="flex-1 truncate">CRM de prospectos</span>
                  </button>
                )}
              </>
            )}
          </nav>

          <div className="border-t border-ds-hairline px-3 py-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 flex-none place-items-center rounded-full border border-ds-hairline bg-ds-canvas font-sans text-xs font-semibold text-ink">
                {userInitials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-sans text-sm font-semibold text-ink">
                  {user?.fullName || 'Contador'}
                </span>
                {roleLabel && (
                  <span className="block truncate font-sans text-xs text-muted">{roleLabel}</span>
                )}
              </span>
              <Button
                aria-label="Equipo del despacho"
                title="Equipo del despacho"
                onClick={() => setTeamModalOpen(true)}
                className="h-10 w-10 flex-none border-transparent bg-transparent px-0"
              >
                <Users className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                onClick={() => void handleSignOut()}
                className="h-10 w-10 flex-none border-transparent bg-transparent px-0 text-ds-error"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            {signOutError && (
              <p role="alert" className="pt-2 font-sans text-xs text-ds-error">
                {signOutError}
              </p>
            )}
          </div>
        </div>

        {teamModalOpen && (
          <TeamModal isOpen={teamModalOpen} onClose={() => setTeamModalOpen(false)} />
        )}
      </aside>
    </>
  );
}
