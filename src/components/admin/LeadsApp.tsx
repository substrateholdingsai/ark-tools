import { useEffect, useMemo, useState } from 'react';
import {
  Target,
  Download,
  RefreshCw,
  Users,
  MessageSquare,
  Sparkles,
  Phone,
  ShieldAlert,
  Globe,
  Mail,
  MapPin,
  ExternalLink,
  Clock,
  FilterX,
  Building2,
  Send,
  X,
  CheckCircle2,
  AlertCircle,
  Eye,
  UserPlus,
  Trash2,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import {
  WS_TEMPLATES,
  WS_TENANT_CONFIGS,
  buildWhatsAppDeepLink,
  buildWhatsAppVariables,
  compileWhatsAppMessage,
  inferDefaultTemplateId,
  inferWhatsAppTenant,
  normalizeMexicanPhone,
  type WhatsAppTenantKey,
} from '../../lib/whatsappStudio';
import { Button, Card, Field, Select } from '@/components/ds';

interface Lead {
  id: string;
  web: string | null;
  whatsapp: string | null;
  email: string | null;
  ciudad: string | null;
  especialidad: string | null;
  status: string | null;
  last_contact: string | null;
  contacto_nombre: string | null;
  notas: string | null;
}

const STATUSES = [
  'Nuevo',
  'Mail_enviado_091026',
  'Mail_enviado_121026',
  'WhatsApp_enviado',
  'Respondio_2_whats',
  'Anti_spam',
  'Bloqueado',
];

const STATUS_LABELS: Record<string, { label: string; badgeClass: string }> = {
  Nuevo: {
    label: 'Nuevo',
    badgeClass: 'border-ds-primary bg-ds-primary-tint text-ds-primary',
  },
  Mail_enviado_091026: {
    label: 'Mail (09/Oct)',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-body-strong',
  },
  Mail_enviado_121026: {
    label: 'Mail (12/Oct)',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-body-strong',
  },
  WhatsApp_enviado: {
    label: 'WhatsApp Enviado',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-success',
  },
  Respondio_2_whats: {
    label: 'Respondió 2 WA',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-warning font-semibold',
  },
  Anti_spam: {
    label: 'Anti-Spam',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-muted',
  },
  Bloqueado: {
    label: 'Bloqueado',
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-error',
  },
};

function getStatusBadge(status: string | null): { label: string; badgeClass: string } {
  const s = status || 'Nuevo';
  if (STATUS_LABELS[s]) return STATUS_LABELS[s];
  if (s.startsWith('Mail_enviado')) {
    const match = s.match(/Mail_enviado_(\d{2})(\d{2})(\d{2})/);
    const dateLabel = match ? `Mail (${match[1]}/${match[2]})` : 'Mail Enviado';
    return {
      label: dateLabel,
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    };
  }
  return {
    label: s,
    badgeClass: 'border-ds-hairline bg-ds-canvas text-ds-body-strong',
  };
}

export default function LeadsApp() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ciudad, setCiudad] = useState('');
  const [status, setStatus] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [q, setQ] = useState('');

  // Modal de envío de email
  const [selectedLeadForEmail, setSelectedLeadForEmail] = useState<Lead | null>(null);
  const [emailRecipientName, setEmailRecipientName] = useState('');
  const [emailTestTarget, setEmailTestTarget] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailFeedback, setEmailFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [showHtmlPreview, setShowHtmlPreview] = useState(false);

  // Modal de creación de lead
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [creatingLead, setCreatingLead] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [newLeadForm, setNewLeadForm] = useState({
    contacto_nombre: '',
    web: '',
    whatsapp: '',
    email: '',
    ciudad: 'Merida',
    especialidad: 'General',
    status: 'Nuevo',
    notas: '',
  });

  // Modal de eliminación de lead
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [deletingLead, setDeletingLead] = useState(false);

  // Modal de WhatsApp Studio ("Cero Costo" Outbound Deep-Linking)
  const [selectedLeadForWa, setSelectedLeadForWa] = useState<Lead | null>(null);
  const [waTenant, setWaTenant] = useState<WhatsAppTenantKey>('ark');
  const [waTemplateId, setWaTemplateId] = useState<string>('ark_marca_blanca');
  const [waRecipientName, setWaRecipientName] = useState<string>('');
  const [waSenderName, setWaSenderName] = useState<string>(WS_TENANT_CONFIGS.ark.defaultSender);
  const [waSenderPhone, setWaSenderPhone] = useState<string>(
    WS_TENANT_CONFIGS.ark.defaultSenderPhone
  );
  const [waCustomMessage, setWaCustomMessage] = useState<string>('');
  const [waIsCustomEdited, setWaIsCustomEdited] = useState<boolean>(false);
  const [sendingWa, setSendingWa] = useState<boolean>(false);
  const [waFeedback, setWaFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (ciudad) params.set('ciudad', ciudad);
      if (status) params.set('status', status);
      if (especialidad) params.set('especialidad', especialidad);
      if (q) params.set('q', q);
      const res = await fetch(`/api/admin/leads?${params.toString()}`, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { leads?: Lead[]; results?: Lead[]; data?: Lead[] };
      setLeads(data.leads || data.results || data.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar prospectos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ciudad, status, especialidad]);

  const stats = useMemo(() => {
    const total = leads.length;
    const nuevos = leads.filter((l) => l.status === 'Nuevo').length;
    const contactados = leads.filter(
      (l) =>
        l.status && l.status !== 'Nuevo' && l.status !== 'Anti_spam' && l.status !== 'Bloqueado'
    ).length;
    const respondieron = leads.filter((l) => l.status === 'Respondio_2_whats').length;
    const antispam = leads.filter(
      (l) => l.status === 'Anti_spam' || l.status === 'Bloqueado'
    ).length;
    return { total, nuevos, contactados, respondieron, antispam };
  }, [leads]);

  const handleUpdateStatus = async (leadId: string, newStatus: string) => {
    setUpdatingId(leadId);
    try {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus, last_contact: today }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status: newStatus, last_contact: today } : l))
      );
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Error al actualizar estatus');
    } finally {
      setUpdatingId(null);
    }
  };

  const openEmailModal = (lead: Lead) => {
    setSelectedLeadForEmail(lead);
    setEmailRecipientName(lead.contacto_nombre?.trim() || 'Director(a)');
    setEmailTestTarget('');
    setEmailFeedback(null);
    setShowHtmlPreview(false);
  };

  const closeEmailModal = () => {
    setSelectedLeadForEmail(null);
    setEmailFeedback(null);
  };

  const recompileWaTemplate = (
    lead: Lead,
    tenantKey: WhatsAppTenantKey,
    templateId: string,
    recipientName: string,
    senderName: string,
    senderPhone: string
  ) => {
    const tpl =
      WS_TEMPLATES.find((t) => t.id === templateId) ||
      WS_TEMPLATES.find((t) => t.tenant === tenantKey) ||
      WS_TEMPLATES[0]!;
    const vars = buildWhatsAppVariables(lead, {
      tenant: tenantKey,
      recipientName,
      senderName,
      senderPhone,
    });
    return compileWhatsAppMessage(tpl.body, vars);
  };

  const openWhatsAppStudioModal = (lead: Lead) => {
    const inferredTenant = inferWhatsAppTenant(lead);
    const defaultTplId = inferDefaultTemplateId(lead, inferredTenant);
    const defaultRecipient = lead.contacto_nombre?.trim() || 'Socio(a) Director(a)';
    const defaultSender = WS_TENANT_CONFIGS[inferredTenant].defaultSender;
    const defaultPhone = WS_TENANT_CONFIGS[inferredTenant].defaultSenderPhone;

    setSelectedLeadForWa(lead);
    setWaTenant(inferredTenant);
    setWaTemplateId(defaultTplId);
    setWaRecipientName(defaultRecipient);
    setWaSenderName(defaultSender);
    setWaSenderPhone(defaultPhone);
    setWaIsCustomEdited(false);
    setWaFeedback(null);
    setWaCustomMessage(
      recompileWaTemplate(
        lead,
        inferredTenant,
        defaultTplId,
        defaultRecipient,
        defaultSender,
        defaultPhone
      )
    );
  };

  const closeWhatsAppStudioModal = () => {
    setSelectedLeadForWa(null);
    setWaFeedback(null);
  };

  const handleChangeWaTenant = (newTenant: WhatsAppTenantKey) => {
    if (!selectedLeadForWa) return;
    const newTplId = inferDefaultTemplateId(selectedLeadForWa, newTenant);
    const newSender = WS_TENANT_CONFIGS[newTenant].defaultSender;
    const newPhone = WS_TENANT_CONFIGS[newTenant].defaultSenderPhone;

    setWaTenant(newTenant);
    setWaTemplateId(newTplId);
    setWaSenderName(newSender);
    setWaSenderPhone(newPhone);
    setWaIsCustomEdited(false);
    setWaCustomMessage(
      recompileWaTemplate(
        selectedLeadForWa,
        newTenant,
        newTplId,
        waRecipientName,
        newSender,
        newPhone
      )
    );
  };

  const handleChangeWaTemplate = (newTplId: string) => {
    if (!selectedLeadForWa) return;
    setWaTemplateId(newTplId);
    setWaIsCustomEdited(false);
    setWaCustomMessage(
      recompileWaTemplate(
        selectedLeadForWa,
        waTenant,
        newTplId,
        waRecipientName,
        waSenderName,
        waSenderPhone
      )
    );
  };

  const handleUpdateWaVars = (
    nextRecipient: string,
    nextSender: string,
    nextSenderPhone: string
  ) => {
    setWaRecipientName(nextRecipient);
    setWaSenderName(nextSender);
    setWaSenderPhone(nextSenderPhone);
    if (selectedLeadForWa && !waIsCustomEdited) {
      setWaCustomMessage(
        recompileWaTemplate(
          selectedLeadForWa,
          waTenant,
          waTemplateId,
          nextRecipient,
          nextSender,
          nextSenderPhone
        )
      );
    }
  };

  const handleDispatchWhatsApp = async () => {
    if (!selectedLeadForWa) return;
    const deepLink = buildWhatsAppDeepLink(selectedLeadForWa.whatsapp, waCustomMessage);
    if (!deepLink) {
      setWaFeedback({
        type: 'error',
        message: 'Número de WhatsApp inválido para construir el enlace wa.me.',
      });
      return;
    }

    setSendingWa(true);
    setWaFeedback(null);

    const activeTpl = WS_TEMPLATES.find((t) => t.id === waTemplateId);

    try {
      // Abrir ventana de WhatsApp con mensaje pre-compilado (Cero costo de API)
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(deepLink, '_blank', 'noopener,noreferrer');
      }

      // Registrar actividad comercial y actualizar estatus en D1
      const res = await fetch(
        `/api/admin/leads/${encodeURIComponent(selectedLeadForWa.id)}/log-whatsapp`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            tenant_profile: waTenant,
            template_id: waTemplateId,
            template_name: activeTpl?.name || 'Mensaje personalizado',
            message: waCustomMessage,
          }),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        lead?: Lead;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Error al registrar actividad de WhatsApp');
      }

      if (data.lead) {
        const updated = data.lead;
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        setSelectedLeadForWa(updated);
      }

      setWaFeedback({
        type: 'success',
        message:
          data.message || 'WhatsApp abierto y actividad registrada en el expediente del prospecto.',
      });
    } catch (e) {
      setWaFeedback({
        type: 'error',
        message: e instanceof Error ? e.message : 'Error al registrar actividad en el CRM',
      });
    } finally {
      setSendingWa(false);
    }
  };

  const handleSendProposalEmail = async () => {
    if (!selectedLeadForEmail) return;
    setSendingEmail(true);
    setEmailFeedback(null);

    try {
      const res = await fetch(
        `/api/admin/leads/${encodeURIComponent(selectedLeadForEmail.id)}/send-email`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            recipient_name: emailRecipientName,
            test_email: emailTestTarget.trim() || undefined,
          }),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        lead?: Lead;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Error al enviar el correo');
      }

      setEmailFeedback({
        type: 'success',
        message: data.message || 'Correo entregado exitosamente a Resend.',
      });

      if (data.lead && (!emailTestTarget || emailTestTarget === selectedLeadForEmail.email)) {
        const updated = data.lead;
        setLeads((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      }
    } catch (e) {
      setEmailFeedback({
        type: 'error',
        message: e instanceof Error ? e.message : 'Error inesperado al conectar con Resend',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLead(true);
    setCreateError(null);

    try {
      const res = await fetch('/api/admin/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newLeadForm),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string; lead?: Lead };
      if (!res.ok || !data.ok || !data.lead) {
        throw new Error(data.error || 'Error al crear el prospecto');
      }

      setLeads((prev) => [data.lead!, ...prev]);
      setIsCreateModalOpen(false);
      setNewLeadForm({
        contacto_nombre: '',
        web: '',
        whatsapp: '',
        email: '',
        ciudad: 'Merida',
        especialidad: 'General',
        status: 'Nuevo',
        notas: '',
      });
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Error inesperado al guardar');
    } finally {
      setCreatingLead(false);
    }
  };

  const handleDeleteLead = async () => {
    if (!leadToDelete) return;
    setDeletingLead(true);

    try {
      const res = await fetch(`/api/admin/leads/${encodeURIComponent(leadToDelete.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Error al eliminar el prospecto');
      }

      setLeads((prev) => prev.filter((l) => l.id !== leadToDelete.id));
      setLeadToDelete(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al eliminar prospecto');
    } finally {
      setDeletingLead(false);
    }
  };

  const exportCsv = () => {
    const header = [
      'ID',
      'Web',
      'WhatsApp',
      'Email',
      'Contacto',
      'Ciudad',
      'Especialidad',
      'Status',
      'Last Contact',
      'Notas',
    ];
    const rows = leads.map((l) => [
      l.id,
      l.web || '',
      l.whatsapp || '',
      l.email || '',
      l.contacto_nombre || '',
      l.ciudad || '',
      l.especialidad || '',
      l.status || '',
      l.last_contact || '',
      l.notas || '',
    ]);
    const csvContent = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-ark-tools-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setCiudad('');
    setStatus('');
    setEspecialidad('');
    setQ('');
  };

  const hasActiveFilters = ciudad !== '' || status !== '' || especialidad !== '' || q !== '';

  return (
    <div className="space-y-6">
      {/* Header institucional */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ds-primary-tint text-ds-primary">
              <Target size={18} />
            </span>
            <h2 className="font-sans text-lg font-bold text-ink">CRM Prospectos Contables</h2>
          </div>
          <p className="mt-1 text-xs text-muted">
            Embudo pericial de prospección y captación de despachos para ARK Tools Platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://notebook.google.com/notebook/e61dfb18-d19d-4424-b29e-1d74e63046ee"
            target="_blank"
            rel="noopener noreferrer"
            title="Abrir Manual de Usuario del Ecosistema en Google NotebookLM"
            className="flex items-center gap-1.5 rounded-md border border-ds-border-input bg-ds-canvas px-3 py-2 font-sans text-sm font-semibold text-ds-primary shadow-sm transition hover:bg-ds-canvas hover:text-ds-primary"
          >
            <BookOpen size={14} className="text-ds-primary" />
            <span>Manual del Ecosistema</span>
            <ExternalLink size={12} className="opacity-70" />
          </a>
          <Button
            variant="primary"
            onClick={() => {
              setCreateError(null);
              setIsCreateModalOpen(true);
            }}
            disabled={creatingLead}
          >
            <UserPlus size={14} />
            Nuevo Prospecto
          </Button>
          <Button variant="secondary" onClick={load} disabled={loading || creatingLead}>
            <RefreshCw
              size={14}
              className={loading ? 'animate-spin text-ds-primary' : 'text-muted'}
            />
            Actualizar
          </Button>
          <Button variant="secondary" onClick={exportCsv} disabled={leads.length === 0}>
            <Download size={14} className="text-ds-primary" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards — ARK Design System */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <Card className="border border-ds-hairline bg-surface p-4">
          <div className="flex items-center gap-2">
            <Users size={14} className="text-ds-primary" />
            <span className="text-xs font-medium text-muted">Total Leads</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{stats.total}</p>
          <p className="text-xs text-muted">Catálogo consolidado</p>
        </Card>

        <Card className="border border-ds-hairline bg-surface p-4">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-ds-primary" />
            <span className="text-xs font-medium text-muted">Nuevos</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{stats.nuevos}</p>
          <p className="text-xs text-muted">Pendientes de contacto</p>
        </Card>

        <Card className="border border-ds-hairline bg-surface p-4">
          <div className="flex items-center gap-2">
            <Phone size={14} className="text-ds-body-strong" />
            <span className="text-xs font-medium text-muted">Contactados</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{stats.contactados}</p>
          <p className="text-xs text-muted">Mail / WA emitido</p>
        </Card>

        <Card className="border border-ds-hairline bg-surface p-4">
          <div className="flex items-center gap-2">
            <MessageSquare size={14} className="text-ds-success" />
            <span className="text-xs font-medium text-muted">Respondieron</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{stats.respondieron}</p>
          <p className="text-xs text-muted">Interés calificado</p>
        </Card>

        <Card className="border border-ds-hairline bg-surface p-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={14} className="text-ds-error" />
            <span className="text-xs font-medium text-muted">Bajas / Spam</span>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">{stats.antispam}</p>
          <p className="text-xs text-muted">Descartados</p>
        </Card>
      </div>

      {/* Barra de Búsqueda y Filtros */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
          <div className="min-w-0 flex-1">
            <Field
              htmlFor="leads-buscador"
              label={<span className="sr-only">Buscar por despacho, web, email o contacto...</span>}
            >
              <input
                id="leads-buscador"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && load()}
                placeholder="Buscar por despacho, web, email o contacto..."
                className="w-full rounded-md border border-ds-border-input bg-surface pl-9 pr-4 text-sm text-ink outline-none focus:border-ds-primary"
              />
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Field htmlFor="leads-ciudad" label={<span className="sr-only">Buscar ciudad</span>}>
              <Select
                id="leads-ciudad"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                className="w-auto min-w-[150px]"
              >
                <option value="">Todas las ciudades</option>
                <option value="Merida">Mérida</option>
                <option value="Metropolitana">Metropolitana</option>
                <option value="Durango">Durango</option>
              </Select>
            </Field>

            <Field
              htmlFor="leads-especialidad"
              label={<span className="sr-only">Buscar especialidad</span>}
            >
              <Select
                id="leads-especialidad"
                value={especialidad}
                onChange={(e) => setEspecialidad(e.target.value)}
                className="w-auto min-w-[150px]"
              >
                <option value="">Todas las especialidades</option>
                <option value="Crypto">Crypto</option>
                <option value="General">General</option>
                <option value="Cobranza">Cobranza</option>
                <option value="Abogados">Abogados</option>
              </Select>
            </Field>

            <Field htmlFor="leads-estatus" label={<span className="sr-only">Buscar estatus</span>}>
              <Select
                id="leads-estatus"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-auto min-w-[180px]"
              >
                <option value="">Todos los estatus</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]?.label || s}
                  </option>
                ))}
              </Select>
            </Field>

            <Button variant="secondary" onClick={load}>
              Filtrar
            </Button>

            {hasActiveFilters && (
              <Button variant="secondary" onClick={clearFilters} title="Limpiar filtros">
                <FilterX size={14} />
                Limpiar
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Errores */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Tabla de Prospectos */}
      <div className="overflow-hidden rounded-lg border border-ds-hairline bg-surface shadow-sh1">
        <div className="flex items-center justify-between border-b border-ds-hairline px-6 py-4">
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-ds-primary" />
            <h3 className="font-sans text-xs font-bold text-ink">
              Directorio de Prospectos ({leads.length})
            </h3>
          </div>
          {loading && (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <RefreshCw size={12} className="animate-spin text-ds-primary" />
              Cargando registros...
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b border-ds-hairline bg-ds-canvas text-xs font-semibold text-muted">
              <tr>
                <th scope="col" className="px-5 py-3.5">
                  Despacho / Web
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Contacto
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Canales Directos
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Ubicación
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Especialidad
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Estatus
                </th>
                <th scope="col" className="px-5 py-3.5">
                  Último Contacto
                </th>
                <th scope="col" className="px-5 py-3.5 text-right">
                  Acción Comercial
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ds-hairline">
              {leads.length === 0 && !loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-muted">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ds-canvas text-muted">
                      <Target size={24} />
                    </div>
                    <p className="mt-3 font-sans text-xs font-semibold text-ink">
                      No se encontraron prospectos
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Prueba ajustando los filtros de búsqueda o consulta la base de datos.
                    </p>
                  </td>
                </tr>
              ) : (
                leads.map((l) => {
                  const statusConfig = getStatusBadge(l.status);

                  return (
                    <tr key={l.id} className="transition hover:bg-ds-canvas">
                      {/* Web / Dominio */}
                      <td className="px-5 py-3.5 font-medium">
                        {l.web ? (
                          <a
                            href={l.web.startsWith('http') ? l.web : `https://${l.web}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-ds-primary hover:text-ds-primary hover:underline"
                          >
                            <Globe size={13} className="text-muted" />
                            {l.web.replace(/^https?:\/\/(www\.)?/, '')}
                            <ExternalLink size={11} className="text-muted" />
                          </a>
                        ) : (
                          <span className="italic text-muted">Sin web registrada</span>
                        )}
                        {l.notas && (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-muted">{l.notas}</p>
                        )}
                      </td>

                      {/* Contacto */}
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-ink">
                          {l.contacto_nombre || 'Despacho Contable'}
                        </span>
                      </td>

                      {/* Canales: WhatsApp y Email */}
                      <td className="px-5 py-3.5">
                        <div className="flex flex-col gap-1">
                          {l.whatsapp ? (
                            <a
                              href={`https://wa.me/${l.whatsapp}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs text-ds-success hover:underline"
                            >
                              <Phone size={12} className="text-ds-success" />
                              {l.whatsapp}
                            </a>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                          {l.email && (
                            <a
                              href={`mailto:${l.email}`}
                              className="inline-flex items-center gap-1 font-mono text-xs text-muted hover:text-ds-primary hover:underline"
                            >
                              <Mail size={12} />
                              {l.email}
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Ciudad */}
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 text-ink">
                          <MapPin size={12} className="text-muted" />
                          {l.ciudad || 'No especificada'}
                        </span>
                      </td>

                      {/* Especialidad */}
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-xs font-medium ${
                            l.especialidad === 'Crypto'
                              ? 'border-amber-300 bg-amber-50 text-amber-800'
                              : 'border-ds-hairline bg-ds-canvas text-ds-body-strong'
                          }`}
                        >
                          {l.especialidad || 'General'}
                        </span>
                      </td>

                      {/* Estatus interactivo */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <Select
                            id={`lead-status-${l.id}`}
                            aria-label={`Estatus de ${l.contacto_nombre || 'prospecto'}`}
                            value={l.status || 'Nuevo'}
                            disabled={updatingId === l.id}
                            onChange={(e) => handleUpdateStatus(l.id, e.target.value)}
                            className={`h-8 rounded-md border border-ds-border-input bg-surface px-2 text-xs font-medium transition focus:outline-none focus:ring-1 focus:ring-ds-primary ${statusConfig.badgeClass}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {STATUS_LABELS[s]?.label || s}
                              </option>
                            ))}
                          </Select>
                          {updatingId === l.id && (
                            <RefreshCw size={12} className="animate-spin text-ds-primary" />
                          )}
                        </div>
                      </td>

                      {/* Último contacto */}
                      <td className="px-5 py-3.5">
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Clock size={12} />
                          {l.last_contact || 'Sin registrar'}
                        </span>
                      </td>

                      {/* Acción Comercial & Eliminación */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {l.whatsapp && (
                            <Button
                              variant="secondary"
                              onClick={() => openWhatsAppStudioModal(l)}
                              title={`Abrir WhatsApp Studio para ${l.whatsapp}`}
                            >
                              <MessageSquare size={11} />
                              WhatsApp Studio
                            </Button>
                          )}
                          {l.email ? (
                            <Button
                              variant="secondary"
                              onClick={() => openEmailModal(l)}
                              title={`Enviar propuesta a ${l.email}`}
                            >
                              <Send size={11} />
                              Enviar Propuesta
                            </Button>
                          ) : (
                            <span className="text-xs italic text-muted">Sin email</span>
                          )}
                          <button
                            onClick={() => setLeadToDelete(l)}
                            disabled={deletingLead && leadToDelete?.id === l.id}
                            className="rounded-md border border-ds-hairline bg-ds-canvas px-2 py-1 text-xs text-muted transition hover:text-ds-error disabled:opacity-50"
                            title="Eliminar prospecto"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE CREACIÓN DE PROSPECTO */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 shadow-sh1 sm:p-8">
            <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ds-primary-tint text-ds-primary">
                  <UserPlus size={20} />
                </div>
                <div>
                  <h3 className="font-sans text-base font-bold text-ink">Añadir Nuevo Prospecto</h3>
                  <p className="text-xs text-muted">
                    Registrar despacho o contacto en el CRM de ARK Tools
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                disabled={creatingLead}
                className="rounded-md p-1.5 text-muted transition hover:bg-ds-canvas hover:text-ds-primary disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-5 space-y-4">
              {createError && (
                <div className="flex items-center gap-2 rounded-md border border-ds-error bg-ds-error/10 p-3 text-xs text-ds-error">
                  <AlertCircle size={15} className="shrink-0 text-ds-error" />
                  <span>{createError}</span>
                </div>
              )}

              <Field htmlFor="lead-contacto" label="Nombre del Despacho o Contacto *">
                <input
                  id="lead-contacto"
                  required
                  value={newLeadForm.contacto_nombre}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, contacto_nombre: e.target.value })
                  }
                  placeholder="ej. Despacho Pérez & Asociados / CP Juan Pérez"
                  className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Field htmlFor="lead-email" label="Correo Electrónico">
                    <input
                      id="lead-email"
                      type="email"
                      value={newLeadForm.email}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                      placeholder="contacto@despacho.mx"
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>

                <div>
                  <Field htmlFor="lead-whatsapp" label="WhatsApp (E.164 o 10 dígitos)">
                    <input
                      id="lead-whatsapp"
                      value={newLeadForm.whatsapp}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, whatsapp: e.target.value })}
                      placeholder="ej. 5219991234567 o 9991234567"
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Field htmlFor="lead-web" label="Sitio Web">
                    <input
                      id="lead-web"
                      value={newLeadForm.web}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, web: e.target.value })}
                      placeholder="https://despacho.mx"
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>

                <div>
                  <Field htmlFor="lead-ciudad" label="Ciudad">
                    <Select
                      id="lead-ciudad"
                      value={newLeadForm.ciudad}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, ciudad: e.target.value })}
                      className="w-full"
                    >
                      <option value="Merida">Mérida</option>
                      <option value="Metropolitana">Metropolitana</option>
                      <option value="Durango">Durango</option>
                      <option value="Guadalajara">Guadalajara</option>
                      <option value="Monterrey">Monterrey</option>
                      <option value="Nacional">Nacional</option>
                    </Select>
                  </Field>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Field htmlFor="lead-especialidad" label="Especialidad">
                    <Select
                      id="lead-especialidad"
                      value={newLeadForm.especialidad}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, especialidad: e.target.value })
                      }
                      className="w-full"
                    >
                      <option value="General">General</option>
                      <option value="Fiscal">Fiscal</option>
                      <option value="Crypto">Crypto</option>
                      <option value="Cobranza">Cobranza</option>
                      <option value="Abogados">Abogados</option>
                    </Select>
                  </Field>
                </div>

                <div>
                  <Field htmlFor="lead-status" label="Estatus Inicial">
                    <Select
                      id="lead-status"
                      value={newLeadForm.status}
                      onChange={(e) => setNewLeadForm({ ...newLeadForm, status: e.target.value })}
                      className="w-full"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]?.label || s}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>

              <div>
                <Field htmlFor="lead-notas" label="Notas / Observaciones">
                  <textarea
                    id="lead-notas"
                    rows={3}
                    value={newLeadForm.notas}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, notas: e.target.value })}
                    placeholder="Información relevante sobre el despacho o necesidades de software..."
                    className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                  />
                </Field>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-ds-hairline pt-4">
                <Button
                  variant="secondary"
                  onClick={() => setIsCreateModalOpen(false)}
                  disabled={creatingLead}
                >
                  Cancelar
                </Button>
                <Button variant="secondary" type="submit" disabled={creatingLead}>
                  {creatingLead ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <UserPlus size={14} />
                      Guardar Prospecto
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMACIÓN DE ELIMINACIÓN */}
      {leadToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 shadow-sh1 sm:p-7">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-ds-error bg-ds-error/10 text-ds-error">
                <AlertTriangle size={22} />
              </div>
              <div className="flex-1">
                <h3 className="font-sans text-base font-bold text-ink">¿Eliminar Prospecto?</h3>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  ¿Estás seguro de que deseas eliminar a{' '}
                  <strong className="text-ink">
                    {leadToDelete.contacto_nombre ||
                      leadToDelete.web ||
                      leadToDelete.email ||
                      'este prospecto'}
                  </strong>{' '}
                  del CRM? Esta acción eliminará permanentemente su registro de la base de datos D1.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-ds-hairline pt-4">
              <Button
                variant="secondary"
                onClick={() => setLeadToDelete(null)}
                disabled={deletingLead}
              >
                Cancelar
              </Button>
              <Button variant="secondary" onClick={handleDeleteLead} disabled={deletingLead}>
                {deletingLead ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    Eliminar Definitivamente
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
      {selectedLeadForEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 shadow-sh1 sm:p-8">
            {/* Header del modal */}
            <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ds-primary-tint text-ds-primary">
                  <Mail size={20} />
                </div>
                <div>
                  <h3 className="font-sans text-base font-bold text-ink">
                    Enviar Propuesta Institucional
                  </h3>
                  <p className="text-xs text-muted">
                    Arrendamiento de Infraestructura Fiscal + IA (Marca Blanca)
                  </p>
                </div>
              </div>
              <button
                onClick={closeEmailModal}
                disabled={sendingEmail}
                className="rounded-md p-1.5 text-muted transition hover:bg-ds-canvas hover:text-ds-primary disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* Formulario de parámetros */}
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Field htmlFor="email-destinatario" label="Destinatario Oficial">
                    <div
                      id="email-destinatario"
                      className="rounded-md border border-ds-hairline bg-ds-canvas px-3 py-2 font-mono text-xs font-medium text-ink"
                    >
                      {selectedLeadForEmail.email}
                    </div>
                  </Field>
                </div>

                <div>
                  <Field htmlFor="email-recipient-name" label="Nombre del Socio / Director">
                    <input
                      id="email-recipient-name"
                      value={emailRecipientName}
                      onChange={(e) => setEmailRecipientName(e.target.value)}
                      placeholder="ej. Lic. Pérez / Director(a)"
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>
              </div>

              {/* Opción de prueba */}
              <div className="rounded-md border border-ds-warning bg-ds-warning/10 p-3.5">
                <Field htmlFor="email-test-target" label="Dirección de Prueba (Opcional)">
                  <input
                    id="email-test-target"
                    value={emailTestTarget}
                    onChange={(e) => setEmailTestTarget(e.target.value)}
                    placeholder="ej. tu-correo@ejemplo.com (dejar vacío para enviar al prospecto real)"
                    className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-mono text-xs font-medium text-ink placeholder:text-muted focus:border-ds-primary focus:outline-none"
                  />
                </Field>
                <p className="mt-1 text-xs text-ds-warning">
                  Si escribes un correo aquí, Resend lo enviará solo a esa dirección para que lo
                  revises primero y no cambiará el estatus del prospecto en la base de datos.
                </p>
              </div>

              {/* Botón para alternar Previsualización */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-semibold text-muted">
                  Remitente:{' '}
                  <strong className="text-ink">
                    Pavel Cortés &lt;pavel@mail.arksystems.site&gt;
                  </strong>{' '}
                  (Reply-To: pavel@arksystems.site)
                </span>
                <button
                  type="button"
                  onClick={() => setShowHtmlPreview(!showHtmlPreview)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-ds-primary hover:underline"
                >
                  <Eye size={14} />
                  {showHtmlPreview ? 'Ocultar Vista Previa' : 'Ver Vista Previa'}
                </button>
              </div>

              {/* Vista previa colapsable */}
              {showHtmlPreview && (
                <div className="max-h-[280px] space-y-3 overflow-y-auto rounded-lg border border-ds-hairline bg-ds-canvas p-3 text-xs">
                  <div className="flex items-center justify-between border-b border-ds-hairline pb-2">
                    <span className="font-sans font-bold text-ink">
                      Asunto: Infraestructura Tecnológica para su Firma
                    </span>
                    <span className="text-xs text-muted">Logo: /logo-email.png</span>
                  </div>
                  <p className="font-semibold text-ink">
                    Hola <strong>{emailRecipientName || 'Director(a)'}</strong>,
                  </p>
                  <p className="leading-relaxed text-muted">
                    Notamos que las grandes firmas contables buscan integrar Inteligencia Artificial
                    y automatización masiva, pero las opciones del mercado los obligan a usar
                    software genérico de terceros donde pierden el control y privacidad de sus
                    datos...
                  </p>
                  <div className="rounded-lg border border-ds-hairline bg-surface p-3 font-mono text-xs text-ds-body-strong">
                    <strong>Plan Corporate Firm (Marca Blanca)</strong>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      <li>Branding Total en su propio subdominio</li>
                      <li>Aislamiento Estricto en D1 dedicado</li>
                      <li>Cédulas PDF con Folio de Integridad (hash SHA-256) + QR oficial</li>
                      <li>Noah (AI Privado)</li>
                    </ul>
                  </div>
                  <p className="text-xs text-muted">
                    Llamada de coordinación vía WhatsApp: <strong>+52 56 5706 2511</strong>
                  </p>
                </div>
              )}

              {/* Feedback de resultado */}
              {emailFeedback && (
                <div
                  className={`flex items-center gap-2 rounded-md border p-3.5 text-xs font-medium ${
                    emailFeedback.type === 'success'
                      ? 'border-ds-success bg-ds-success/10 text-ds-success'
                      : 'border-ds-error bg-ds-error/10 text-ds-error'
                  }`}
                >
                  {emailFeedback.type === 'success' ? (
                    <CheckCircle2 size={16} className="shrink-0 text-ds-success" />
                  ) : (
                    <AlertCircle size={16} className="shrink-0 text-ds-error" />
                  )}
                  <span>{emailFeedback.message}</span>
                </div>
              )}
            </div>

            {/* Footer con acciones */}
            <div className="mt-6 flex items-center justify-end gap-3 border-t border-ds-hairline pt-4">
              <Button variant="secondary" onClick={closeEmailModal} disabled={sendingEmail}>
                Cerrar
              </Button>
              <Button variant="secondary" onClick={handleSendProposalEmail} disabled={sendingEmail}>
                {sendingEmail ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Enviando vía Resend...
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    {emailTestTarget.trim()
                      ? 'Enviar Correo de Prueba'
                      : 'Confirmar y Enviar al Prospecto'}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL WHATSAPP STUDIO (ENVÍO OUTBOUND CERO COSTO + AUDITORÍA D1) */}
      {selectedLeadForWa && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 shadow-sh1 sm:p-8">
            {/* Header del modal */}
            <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-ds-success/10 text-ds-success">
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-base font-bold text-ink">WhatsApp Studio</h3>
                    <span className="rounded-full border border-ds-success bg-ds-success/10 px-2.5 py-0.5 font-mono text-xs font-bold text-ds-success">
                      Cero Costo API · wa.me
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    Compilación de plantillas dinámicas y registro automático en expediente D1
                  </p>
                </div>
              </div>
              <button
                onClick={closeWhatsAppStudioModal}
                disabled={sendingWa}
                className="rounded-md p-1.5 text-muted transition hover:bg-ds-canvas hover:text-ds-primary disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Selector de Tenant / Remitente y Teléfono Destino */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Field htmlFor="wa-tenant" label="Identidad / Tenant Emisor">
                    <Select
                      id="wa-tenant"
                      aria-label="Identidad Emisor WhatsApp"
                      value={waTenant}
                      onChange={(e) => handleChangeWaTenant(e.target.value as WhatsAppTenantKey)}
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-semibold text-ink focus:border-ds-primary focus:outline-none"
                    >
                      <option value="ark">Ark Financial Technologies (Marca Blanca)</option>
                      <option value="canaco_merida">CANACO SERVYTUR Mérida (Institucional)</option>
                    </Select>
                  </Field>
                </div>

                <div>
                  <Field htmlFor="wa-destino" label="WhatsApp Destino Normalizado (E.164)">
                    <div
                      id="wa-destino"
                      className="flex items-center justify-between rounded-md border border-ds-success bg-ds-success/10 px-3 py-2 font-mono text-xs font-semibold text-ds-success"
                    >
                      <span>+{normalizeMexicanPhone(selectedLeadForWa.whatsapp)}</span>
                      <span className="text-xs font-normal text-ds-success">
                        {selectedLeadForWa.ciudad || 'México'} ·{' '}
                        {selectedLeadForWa.especialidad || 'General'}
                      </span>
                    </div>
                  </Field>
                </div>
              </div>

              {/* Selector de Plantilla Dinámica */}
              <div>
                <Field
                  htmlFor="wa-template"
                  label={`Plantilla Comercial (${WS_TENANT_CONFIGS[waTenant].badge})`}
                >
                  <Select
                    id="wa-template"
                    aria-label="Plantilla Comercial WhatsApp"
                    value={waTemplateId}
                    onChange={(e) => handleChangeWaTemplate(e.target.value)}
                    className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-ds-primary focus:bg-surface focus:outline-none"
                  >
                    {WS_TEMPLATES.filter((t) => t.tenant === waTenant).map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        [{tpl.category}] {tpl.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <p className="mt-1 text-xs text-muted">
                  {WS_TEMPLATES.find((t) => t.id === waTemplateId)?.description}
                </p>
              </div>

              {/* Variables en tiempo real */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <Field htmlFor="wa-recipient" label="Destinatario (NOMBRE)">
                    <input
                      id="wa-recipient"
                      value={waRecipientName}
                      onChange={(e) =>
                        handleUpdateWaVars(e.target.value, waSenderName, waSenderPhone)
                      }
                      placeholder="Socio(a) Director(a)"
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>

                <div>
                  <Field htmlFor="wa-sender-name" label="Ejecutivo (REMITENTE)">
                    <input
                      id="wa-sender-name"
                      value={waSenderName}
                      onChange={(e) =>
                        handleUpdateWaVars(waRecipientName, e.target.value, waSenderPhone)
                      }
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>

                <div>
                  <Field htmlFor="wa-sender-phone" label="Teléfono Firma (TEL_REMITENTE)">
                    <input
                      id="wa-sender-phone"
                      value={waSenderPhone}
                      onChange={(e) =>
                        handleUpdateWaVars(waRecipientName, waSenderName, e.target.value)
                      }
                      className="w-full rounded-md border border-ds-border-input bg-surface px-3 py-1.5 font-mono text-xs font-medium text-ink focus:border-ds-primary focus:outline-none"
                    />
                  </Field>
                </div>
              </div>

              {/* Editor de mensaje en vivo */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-sans text-xs font-semibold text-muted">
                    Mensaje Compilado (Editable antes de abrir WhatsApp)
                  </label>
                  {waIsCustomEdited && (
                    <button
                      type="button"
                      onClick={() => {
                        setWaIsCustomEdited(false);
                        setWaCustomMessage(
                          recompileWaTemplate(
                            selectedLeadForWa,
                            waTenant,
                            waTemplateId,
                            waRecipientName,
                            waSenderName,
                            waSenderPhone
                          )
                        );
                      }}
                      className="text-xs font-semibold text-ds-primary hover:underline"
                    >
                      Restaurar plantilla original
                    </button>
                  )}
                </div>
                <textarea
                  rows={8}
                  value={waCustomMessage}
                  onChange={(e) => {
                    setWaIsCustomEdited(true);
                    setWaCustomMessage(e.target.value);
                  }}
                  className="w-full rounded-lg border border-ds-success bg-ds-success/10 p-3.5 font-sans text-xs leading-relaxed text-ink focus:border-ds-success focus:bg-surface focus:outline-none"
                />
                <div className="mt-1 flex items-center justify-between text-xs text-muted">
                  <span>
                    Al disparar el envío se marcará como <strong>WhatsApp Enviado</strong> y se
                    anexará nota de auditoría.
                  </span>
                  <span className="font-mono">{waCustomMessage.length} caracteres</span>
                </div>
              </div>

              {/* Feedback de resultado */}
              {waFeedback && (
                <div
                  className={`flex items-center gap-2 rounded-md border p-3.5 text-xs font-medium ${
                    waFeedback.type === 'success'
                      ? 'border-ds-success bg-ds-success/10 text-ds-success'
                      : 'border-ds-error bg-ds-error/10 text-ds-error'
                  }`}
                >
                  {waFeedback.type === 'success' ? (
                    <CheckCircle2 size={16} className="shrink-0 text-ds-success" />
                  ) : (
                    <AlertCircle size={16} className="shrink-0 text-ds-error" />
                  )}
                  <span>{waFeedback.message}</span>
                </div>
              )}
            </div>

            {/* Footer con acciones */}
            <div className="mt-6 flex items-center justify-end gap-3 border-t border-ds-hairline pt-4">
              <Button variant="secondary" onClick={closeWhatsAppStudioModal} disabled={sendingWa}>
                Cerrar
              </Button>
              <Button
                variant="secondary"
                onClick={handleDispatchWhatsApp}
                disabled={sendingWa || !waCustomMessage.trim()}
              >
                {sendingWa ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    Registrando y Abriendo...
                  </>
                ) : (
                  <>
                    <MessageSquare size={14} />
                    Abrir en WhatsApp y Registrar Actividad
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
