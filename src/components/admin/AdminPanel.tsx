import { useEffect, useState, useMemo } from 'react';
import {
  Users,
  Building2,
  ShieldCheck,
  FileSpreadsheet,
  Activity,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Crown,
  Database,
  Cpu,
  CreditCard,
  Mail,
  Search,
  UserCheck,
  Target,
} from 'lucide-react';
import { apiClient, type AdminOverview, type AdminUser, type AdminTenant } from '@/lib/apiClient';
import { useAuth } from '@/context/AuthContext';
import { Button, Card, Chip, DataTile } from '@/components/ds';
import LeadsApp from './LeadsApp';
import { CanacoAdminPadron } from '../canaco/CanacoAdminPadron';

interface AdminPanelProps {
  onBack: () => void;
  initialTab?: 'overview' | 'tenants' | 'users' | 'leads' | 'canaco';
}

export function AdminPanel({ onBack, initialTab = 'overview' }: AdminPanelProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'tenants' | 'users' | 'leads' | 'canaco'>(
    initialTab
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tenants, setTenants] = useState<AdminTenant[]>([]);

  // Filtros de búsqueda
  const [userSearch, setUserSearch] = useState('');
  const [tenantSearch, setTenantSearch] = useState('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    setActionSuccess(null);

    try {
      const [overviewData, usersData, tenantsData] = await Promise.all([
        apiClient.admin.getOverview(),
        apiClient.admin.getUsers(),
        apiClient.admin.getTenants(),
      ]);
      setOverview(overviewData);
      setUsers(usersData);
      setTenants(tenantsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al conectar con la consola de administración.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleRole = async (targetUser: AdminUser) => {
    const nextRole = targetUser.platform_role === 'super_admin' ? 'user' : 'super_admin';
    const confirmText =
      nextRole === 'super_admin'
        ? `¿Promover a ${targetUser.email} a SUPER ADMIN? Tendrá acceso total al sistema.`
        : `¿Remover privilegios de SUPER ADMIN a ${targetUser.email}?`;

    if (!window.confirm(confirmText)) return;

    try {
      const res = await apiClient.admin.updateUserRole(targetUser.id, nextRole);
      setActionSuccess(res.message);
      // Actualizar estado local
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, platform_role: nextRole } : u))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el rol.');
    }
  };

  const filteredUsers = useMemo(() => {
    const term = userSearch.toLowerCase().trim();
    if (!term) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(term) ||
        (u.full_name && u.full_name.toLowerCase().includes(term)) ||
        u.tenants.some((t) => t.name.toLowerCase().includes(term))
    );
  }, [users, userSearch]);

  const filteredTenants = useMemo(() => {
    const term = tenantSearch.toLowerCase().trim();
    if (!term) return tenants;
    return tenants.filter(
      (t) => t.name.toLowerCase().includes(term) || t.slug.toLowerCase().includes(term)
    );
  }, [tenants, tenantSearch]);

  const tabClassName = (tab: 'overview' | 'tenants' | 'users' | 'leads' | 'canaco') =>
    `flex items-center gap-2 border-b-2 px-5 py-3 font-sans text-sm font-semibold transition ${
      activeTab === tab
        ? 'border-ds-primary text-ds-primary'
        : 'border-transparent text-muted hover:text-ink'
    }`;

  return (
    <div className="min-h-screen bg-ds-canvas pb-16">
      {/* Top Banner / Breadcrumb */}
      <div className="border-b border-ds-hairline bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button variant="secondary" onClick={onBack}>
              <ArrowLeft size={16} />
              Volver al Dashboard
            </Button>
            <div className="h-6 w-px bg-ds-hairline" />
            <div>
              <div className="flex items-center gap-2">
                <Crown size={18} className="text-ds-primary" />
                <h1 className="font-sans text-base font-bold text-ink">Consola Super Admin</h1>
                <Chip className="border-ds-primary bg-ds-primary-tint font-bold text-ds-primary">
                  Root
                </Chip>
              </div>
              <p className="text-xs text-muted">
                Auditoría Global, Métricas de Adopción y Gobernanza Multi-Tenant
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => loadData(true)}
              disabled={refreshing || loading}
            >
              <RefreshCw
                size={14}
                className={refreshing ? 'animate-spin text-ds-primary' : 'text-muted'}
              />
              <span>{refreshing ? 'Actualizando...' : 'Recargar'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-ds-hairline bg-surface p-4 text-sm text-ds-error">
            <AlertCircle size={20} className="shrink-0 text-ds-error" />
            <p className="flex-1">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-xs font-bold text-ds-error hover:underline"
            >
              Cerrar
            </button>
          </div>
        )}

        {actionSuccess && (
          <div className="mb-6 flex items-center gap-3 rounded-lg border border-ds-hairline bg-surface p-4 text-sm text-ds-success">
            <CheckCircle2 size={20} className="shrink-0 text-ds-success" />
            <p className="flex-1">{actionSuccess}</p>
            <button
              onClick={() => setActionSuccess(null)}
              className="text-xs font-bold text-ds-success hover:underline"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Tab Selector */}
        <div className="mb-6 flex border-b border-ds-hairline">
          <button
            role="tab"
            aria-selected={activeTab === 'overview'}
            onClick={() => setActiveTab('overview')}
            className={tabClassName('overview')}
          >
            <Activity size={16} />
            Métricas y salud
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'tenants'}
            onClick={() => setActiveTab('tenants')}
            className={tabClassName('tenants')}
          >
            <Building2 size={16} />
            Despachos ({tenants.length})
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'users'}
            onClick={() => setActiveTab('users')}
            className={tabClassName('users')}
          >
            <Users size={16} />
            Usuarios ({users.length})
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'leads'}
            onClick={() => setActiveTab('leads')}
            className={tabClassName('leads')}
          >
            <Target size={16} />
            CRM de prospectos
          </button>
          <button
            role="tab"
            aria-selected={activeTab === 'canaco'}
            onClick={() => setActiveTab('canaco')}
            className={tabClassName('canaco')}
          >
            <Building2 size={16} className="text-ds-primary" />
            CANACO Mérida
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <Building2 size={14} className="text-ds-primary" />
                    Despachos
                  </span>
                }
                value={
                  <>
                    <span className="block">{overview?.counts.totalTenants ?? '—'}</span>
                    <span className="block text-xs text-muted">Organizaciones</span>
                  </>
                }
              />

              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <Users size={14} className="text-ds-primary" />
                    Usuarios
                  </span>
                }
                value={
                  <>
                    <span className="block">{overview?.counts.totalUsers ?? '—'}</span>
                    <span className="block text-xs font-medium text-ds-success">
                      {overview?.counts.verifiedUsers ?? 0} verificados
                    </span>
                  </>
                }
              />

              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <UserCheck size={14} className="text-ds-primary" />
                    Clientes
                  </span>
                }
                value={
                  <>
                    <span className="block">{overview?.counts.totalClients ?? '—'}</span>
                    <span className="block text-xs text-muted">En catálogos D1</span>
                  </>
                }
              />

              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <FileSpreadsheet size={14} className="text-ds-primary" />
                    Expedientes
                  </span>
                }
                value={
                  <>
                    <span className="block">{overview?.counts.totalExpedientes ?? '—'}</span>
                    <span className="block text-xs text-muted">
                      Archivados (Folio de Integridad)
                    </span>
                  </>
                }
              />

              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={14} className="text-ds-primary" />
                    Ledger
                  </span>
                }
                value={
                  <>
                    <span className="block">{overview?.counts.totalLedgerEntries ?? '—'}</span>
                    <span className="block text-xs text-muted">Asientos auditables</span>
                  </>
                }
              />

              <DataTile
                label={
                  <span className="flex items-center gap-1.5">
                    <Crown size={14} className="text-ds-primary" />
                    Adopción
                  </span>
                }
                value={
                  <>
                    <span className="block">100%</span>
                    <span className="block text-xs font-medium text-ds-primary">
                      Multi-Tenant Nativo
                    </span>
                  </>
                }
              />
            </div>

            {/* Health Grid */}
            <Card className="p-6">
              <h2 className="mb-4 flex items-center gap-2 font-sans text-sm font-bold text-ink">
                <Activity size={16} className="text-ds-primary" />
                Salud de Infraestructura Edge
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
                  <Database size={20} className="text-ds-success" />
                  <div>
                    <p className="text-xs font-bold text-muted">Cloudflare D1</p>
                    <p className="text-sm font-semibold text-ds-success">Operativo (Dallas WNAM)</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
                  <Cpu
                    size={20}
                    className={overview?.systemHealth.aiWorkers ? 'text-ds-success' : 'text-muted'}
                  />
                  <div>
                    <p className="text-xs font-bold text-muted">Workers AI</p>
                    <p className="text-sm font-semibold text-ink">
                      {overview?.systemHealth.aiWorkers ? 'Llama 3.3 70B Activo' : 'No enlazado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
                  <Mail
                    size={20}
                    className={
                      overview?.systemHealth.resendEmail ? 'text-ds-success' : 'text-ds-error'
                    }
                  />
                  <div>
                    <p className="text-xs font-bold text-muted">Email Transaccional</p>
                    <p className="text-sm font-semibold text-ink">
                      {overview?.systemHealth.resendEmail
                        ? 'Resend (mail.arksystems.site)'
                        : 'Sin Secret'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3.5">
                  <CreditCard
                    size={20}
                    className={
                      overview?.systemHealth.clipPayments ? 'text-ds-success' : 'text-ds-warning'
                    }
                  />
                  <div>
                    <p className="text-xs font-bold text-muted">Pasarela Clip</p>
                    <p className="text-sm font-semibold text-ink">
                      {overview?.systemHealth.clipPayments
                        ? 'Producción Conectada'
                        : 'Modo Simulación'}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Recent Tables (2 Columns) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Recent Users */}
              <Card className="p-6">
                <h3 className="mb-4 font-sans text-sm font-bold text-ink">Últimos Registros</h3>
                <div className="divide-y divide-ds-hairline">
                  {overview?.recentUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {u.full_name || 'Sin nombre'}
                        </p>
                        <p className="text-xs text-muted">{u.email}</p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-flex rounded-full border border-ds-hairline px-2 py-0.5 text-xs font-bold ${
                            u.email_verified_at
                              ? 'bg-ds-canvas text-ds-success'
                              : 'bg-ds-canvas text-ds-warning'
                          }`}
                        >
                          {u.email_verified_at ? 'Verificado' : 'Pendiente'}
                        </span>
                        <p className="mt-1 text-xs text-muted">
                          {new Date(u.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {(!overview || overview.recentUsers.length === 0) && (
                    <p className="py-4 text-center text-sm text-muted">
                      No hay usuarios registrados aún.
                    </p>
                  )}
                </div>
              </Card>

              {/* Recent Tenants */}
              <Card className="p-6">
                <h3 className="mb-4 font-sans text-sm font-bold text-ink">
                  Últimos Despachos Creados
                </h3>
                <div className="divide-y divide-ds-hairline">
                  {overview?.recentTenants.map((t) => (
                    <div key={t.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">{t.name}</p>
                        <p className="font-mono text-xs text-muted">/{t.slug}</p>
                      </div>
                      <div className="text-right">
                        <span className="rounded-full border border-ds-primary bg-ds-primary-tint px-2.5 py-0.5 text-xs font-medium text-ds-primary">
                          {t.member_count} miembro(s)
                        </span>
                        <p className="mt-1 text-xs text-muted">
                          {new Date(t.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {(!overview || overview.recentTenants.length === 0) && (
                    <p className="py-4 text-center text-sm text-muted">
                      No hay despachos creados aún.
                    </p>
                  )}
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: TENANTS */}
        {activeTab === 'tenants' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="text"
                  placeholder="Buscar despacho por nombre o slug..."
                  value={tenantSearch}
                  onChange={(e) => setTenantSearch(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface pl-9 pr-4 text-sm text-ink outline-none focus:border-ds-primary"
                />
              </div>
              <p className="text-sm text-muted">
                Mostrando {filteredTenants.length} de {tenants.length} despachos
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-ds-hairline bg-surface shadow-sh1">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-ds-hairline bg-ds-canvas text-xs font-bold text-muted">
                    <tr>
                      <th scope="col" className="px-6 py-3.5">
                        Despacho
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Slug
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-center">
                        Miembros
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-center">
                        Clientes
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-center">
                        Expedientes
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Fecha Alta
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ds-hairline">
                    {filteredTenants.map((t) => (
                      <tr key={t.id} className="transition hover:bg-ds-canvas">
                        <td className="px-6 py-4 font-semibold text-ink">{t.name}</td>
                        <td className="px-6 py-4 font-mono text-sm text-muted">/{t.slug}</td>
                        <td className="px-6 py-4 text-center font-bold tabular-nums text-ink">
                          {t.member_count}
                        </td>
                        <td className="px-6 py-4 text-center font-bold tabular-nums text-ink">
                          {t.client_count}
                        </td>
                        <td className="px-6 py-4 text-center font-bold tabular-nums text-ink">
                          {t.expediente_count}
                        </td>
                        <td className="px-6 py-4 text-muted">
                          {new Date(t.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                    {filteredTenants.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-muted">
                          No se encontraron despachos coincidentes.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: USERS */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-sm">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  type="text"
                  placeholder="Buscar por correo, nombre o despacho..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="h-10 w-full rounded-md border border-ds-border-input bg-surface pl-9 pr-4 text-sm text-ink outline-none focus:border-ds-primary"
                />
              </div>
              <p className="text-sm text-muted">
                Mostrando {filteredUsers.length} de {users.length} usuarios
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-ds-hairline bg-surface shadow-sh1">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-ds-hairline bg-ds-canvas text-xs font-bold text-muted">
                    <tr>
                      <th scope="col" className="px-6 py-3.5">
                        Usuario
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Despacho(s)
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Estado Email
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Rol Plataforma
                      </th>
                      <th scope="col" className="px-6 py-3.5">
                        Registro
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-right">
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ds-hairline">
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === user?.id;
                      return (
                        <tr key={u.id} className="transition hover:bg-ds-canvas">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-ink">{u.full_name || 'Sin nombre'}</p>
                            <p className="text-xs text-muted">{u.email}</p>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap gap-1">
                              {u.tenants.map((t) => (
                                <span
                                  key={t.id}
                                  className="rounded-md border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs text-ink"
                                >
                                  {t.name} ({t.role})
                                </span>
                              ))}
                              {u.tenants.length === 0 && (
                                <span className="text-xs italic text-muted">Sin despacho</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border border-ds-hairline px-2.5 py-0.5 text-xs font-bold ${
                                u.email_verified_at
                                  ? 'bg-ds-canvas text-ds-success'
                                  : 'bg-ds-canvas text-ds-warning'
                              }`}
                            >
                              {u.email_verified_at ? (
                                <>
                                  <CheckCircle2 size={12} /> Verificado
                                </>
                              ) : (
                                <>
                                  <AlertCircle size={12} /> Pendiente
                                </>
                              )}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {u.platform_role === 'super_admin' ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-ds-primary bg-ds-primary-tint px-2.5 py-0.5 text-xs font-bold text-ds-primary">
                                <Crown size={12} className="text-ds-primary" /> SUPER ADMIN
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-ds-hairline bg-ds-canvas px-2.5 py-0.5 text-xs font-medium text-muted">
                                Usuario
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-muted">
                            {new Date(u.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <Button
                              variant="secondary"
                              onClick={() => handleToggleRole(u)}
                              disabled={isSelf}
                              title={isSelf ? 'No puedes revocar tu propio rol' : ''}
                              className={
                                isSelf
                                  ? 'cursor-not-allowed opacity-50'
                                  : u.platform_role === 'super_admin'
                                    ? 'text-ds-error'
                                    : 'text-ds-primary'
                              }
                            >
                              {u.platform_role === 'super_admin' ? 'Quitar Admin' : 'Hacer Admin'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LEADS CRM */}
        {activeTab === 'leads' && (
          <div className="space-y-6">
            <LeadsApp />
          </div>
        )}

        {/* TAB 5: PADRÓN CANACO MÉRIDA */}
        {activeTab === 'canaco' && (
          <Card className="p-6">
            <CanacoAdminPadron />
          </Card>
        )}
      </div>
    </div>
  );
}

export default AdminPanel;
