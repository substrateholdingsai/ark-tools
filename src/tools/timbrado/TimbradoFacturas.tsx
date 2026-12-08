/**
 * ARK LEDGER — Timbrado de Facturas CFDI 4.0 vía Facturapi v2 (Sandbox SAT / preview_only)
 *
 * Herramienta dentro de la sección Cobros que permite a los despachos
 * preparar, pre-validar y timbrar comprobantes fiscales digitales por internet (CFDI 4.0)
 * mediante Facturapi v2 (Sandbox SAT EKU9003173C9 / Producción) sin salir de ARK LEDGER.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  FileSpreadsheet,
  FileText,
  History,
  Key,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import apiClient, { type FacturapiInvoiceInputPayload, type ClientRecord } from '@/lib/apiClient';
import { FacturapiConnectModal } from './components/FacturapiConnectModal';
import { useFacturapi } from './useFacturapi';
import { Button, Card, Field, Select, SummaryRow } from '@/components/ds';

interface TimbradoFacturasProps {
  onBack?: () => void;
  onNavigateToValidador?: () => void;
}

type TabType = 'nueva' | 'historial' | 'cuentas';

interface FacturaItemState {
  id: string;
  name: string;
  price: number;
  quantity: number;
  description: string;
  productKey: string;
  unit: string;
  taxPercentage: number;
}

const REGIMENES_FISCALES = [
  { clave: '601', nombre: 'General de Ley Personas Morales' },
  { clave: '603', nombre: 'Personas Morales con Fines no Lucrativos' },
  { clave: '605', nombre: 'Sueldos y Salarios e Ingresos Asimilados' },
  { clave: '606', nombre: 'Arrendamiento' },
  { clave: '612', nombre: 'Personas Físicas con Actividades Empresariales y Profesionales' },
  { clave: '616', nombre: 'Sin obligaciones fiscales' },
  { clave: '621', nombre: 'Incorporación Fiscal' },
  { clave: '625', nombre: 'Régimen de las Actividades Empresariales con Plataformas Tecnológicas' },
  { clave: '626', nombre: 'Régimen Simplificado de Confianza (RESICO)' },
];

const USOS_CFDI = [
  { clave: 'G03', nombre: 'Gastos en general' },
  { clave: 'G01', nombre: 'Adquisición de mercancías' },
  { clave: 'G02', nombre: 'Devoluciones, descuentos o bonificaciones' },
  { clave: 'I01', nombre: 'Construcciones' },
  { clave: 'I04', nombre: 'Equipo de cómputo y accesorios' },
  { clave: 'CP01', nombre: 'Pagos' },
  { clave: 'S01', nombre: 'Sin efectos fiscales' },
];

const FORMAS_PAGO = [
  { clave: '03', nombre: '03 - Transferencia electrónica de fondos' },
  { clave: '01', nombre: '01 - Efectivo' },
  { clave: '02', nombre: '02 - Cheque nominativo' },
  { clave: '04', nombre: '04 - Tarjeta de crédito' },
  { clave: '28', nombre: '28 - Tarjeta de débito' },
  { clave: '99', nombre: '99 - Por definir' },
];

export const TimbradoFacturas: React.FC<TimbradoFacturasProps> = ({
  onBack,
  onNavigateToValidador,
}) => {
  const { tenantId } = useAuth();
  const {
    accounts,
    invoices,
    selectedAccount,
    selectedAccountId,
    setSelectedAccountId,
    accountsNeedingAttention,
    isBannerDismissed,
    dismissBannerFor7Days,
    loading,
    submitting,
    error,
    refreshInvoices,
    connectAccount,
    setDefaultAccount,
    disconnectAccount,
    refreshAccountStatus,
    createInvoice,
    cancelInvoice,
    hasConnectedAccount,
  } = useFacturapi();

  // Helper para adjuntar tenant_id en descargas proxy de Facturapi (/api/facturapi/invoices/:id/pdf|xml)
  const resolveDownloadUrl = (rawUrl?: string | null): string | null => {
    if (!rawUrl) return null;
    if (rawUrl.startsWith('/api/') && tenantId && !rawUrl.includes('tenant_id=')) {
      const sep = rawUrl.includes('?') ? '&' : '?';
      return `${rawUrl}${sep}tenant_id=${encodeURIComponent(tenantId)}`;
    }
    return rawUrl;
  };

  // Cancelación SAT en historial
  const [cancellingInvoiceId, setCancellingInvoiceId] = useState<string | null>(null);
  const [cancelMotive, setCancelMotive] = useState<'01' | '02' | '03' | '04'>('02');

  const handleConfirmCancelInvoice = async (invoiceId: string) => {
    try {
      await cancelInvoice(invoiceId, cancelMotive);
      setCancellingInvoiceId(null);
      setStatusMessage(`CFDI cancelado ante el SAT con motivo ${cancelMotive}.`);
    } catch {
      // El hook ya actualiza `error`
    }
  };

  // Tabs
  const [activeTab, setActiveTab] = useState<TabType>('nueva');
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientsList, setClientsList] = useState<ClientRecord[]>([]);

  // Datos del Receptor
  const [receptorNombre, setReceptorNombre] = useState('');
  const [receptorRfc, setReceptorRfc] = useState('');
  const [receptorRegimen, setReceptorRegimen] = useState('601');
  const [receptorUsoCfdi, setReceptorUsoCfdi] = useState('G03');
  const [receptorCp, setReceptorCp] = useState('');
  const [receptorEmail, setReceptorEmail] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string>('');

  // Partidas / Conceptos
  const [items, setItems] = useState<FacturaItemState[]>([
    {
      id: 'item-1',
      name: 'Honorarios Contables y Asesoría Fiscal',
      price: 3500,
      quantity: 1,
      description: 'Servicios de asesoría fiscal y contable correspondiente al periodo.',
      productKey: '84111500', // Servicios contables
      unit: 'E48', // Unidad de servicio
      taxPercentage: 16,
    },
  ]);

  // Condiciones de Pago
  const [metodoPago, setMetodoPago] = useState<'PUE' | 'PPD'>('PUE');
  const [formaPago, setFormaPago] = useState('03'); // Transferencia
  const [observaciones, setObservaciones] = useState('');

  // Factura recién emitida (éxito)
  const [facturaEmitida, setFacturaEmitida] = useState<any | null>(null);
  const [copiedUuid, setCopiedUuid] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Cargar clientes de Expediente Único para autollenado
  useEffect(() => {
    if (!tenantId) return;
    apiClient.clients
      .list({ tenant_id: tenantId, estado: 'activo' })
      .then((res) => setClientsList(res))
      .catch(() => {});
  }, [tenantId]);

  // Autollenar al seleccionar cliente registrado
  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    if (!clientId) return;
    const client = clientsList.find((c) => c.id === clientId);
    if (client) {
      setReceptorNombre(client.nombre || '');
      setReceptorRfc(client.rfc ? client.rfc.toUpperCase() : '');
      const metadata = (client.metadata || {}) as Record<string, any>;
      if (metadata.codigo_postal) setReceptorCp(String(metadata.codigo_postal));
      if (metadata.regimen_fiscal) setReceptorRegimen(String(metadata.regimen_fiscal));
      if (metadata.email) setReceptorEmail(String(metadata.email));
    }
  };

  // Cálculos de Totales
  const { subtotal, totalIva, total } = useMemo(() => {
    let sub = 0;
    let iva = 0;
    for (const item of items) {
      const lineSub = Number(item.price || 0) * Number(item.quantity || 0);
      const lineIva = lineSub * (Number(item.taxPercentage || 0) / 100);
      sub += lineSub;
      iva += lineIva;
    }
    return {
      subtotal: sub,
      totalIva: iva,
      total: sub + iva,
    };
  }, [items]);

  // Manejadores de partidas
  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        name: 'Concepto adicional',
        price: 1000,
        quantity: 1,
        description: '',
        productKey: '84111500',
        unit: 'E48',
        taxPercentage: 16,
      },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleUpdateItem = (id: string, field: keyof FacturaItemState, value: any) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  };

  // Enviar y timbrar factura
  const handleEmitirFactura = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) {
      setStatusMessage('Debes conectar o seleccionar una cuenta de Facturapi primero.');
      return;
    }
    if (!receptorNombre.trim() || !receptorRfc.trim() || !receptorCp.trim()) {
      setStatusMessage(
        'Por favor completa todos los datos fiscales obligatorios del receptor (Nombre, RFC, CP).'
      );
      return;
    }

    const payload: FacturapiInvoiceInputPayload = {
      date: new Date().toISOString().slice(0, 10),
      client: {
        name: receptorNombre.trim(),
        identification: receptorRfc.trim().toUpperCase(),
        email: receptorEmail.trim() || undefined,
        cfdiUse: receptorUsoCfdi,
        regime: receptorRegimen,
        address: {
          zipCode: receptorCp.trim(),
        },
      },
      items: items.map((it) => ({
        name: it.name.trim(),
        price: Number(it.price) || 0,
        quantity: Number(it.quantity) || 1,
        description: it.description.trim() || undefined,
        productKey: it.productKey.trim() || '84111500',
        unit: it.unit.trim() || 'E48',
        tax: [
          {
            percentage: Number(it.taxPercentage) || 0,
            name: 'IVA',
          },
        ],
      })),
      paymentMethod: metodoPago,
      paymentForm: formaPago,
      observations: observaciones.trim() || undefined,
    };

    try {
      const res = await createInvoice(
        payload,
        selectedAccount.facturapi_account_id,
        selectedClientId || undefined
      );
      setFacturaEmitida(res);
      setStatusMessage(null);
    } catch (err: any) {
      // El hook ya actualiza `error`
    }
  };

  const handleCopyUuid = (uuid: string) => {
    void navigator.clipboard.writeText(uuid);
    setCopiedUuid(true);
    setTimeout(() => setCopiedUuid(false), 2000);
  };

  const handleResetForm = () => {
    setFacturaEmitida(null);
    setReceptorNombre('');
    setReceptorRfc('');
    setReceptorCp('');
    setReceptorEmail('');
    setSelectedClientId('');
    setItems([
      {
        id: `item-${Date.now()}`,
        name: 'Honorarios Contables y Asesoría Fiscal',
        price: 3500,
        quantity: 1,
        description: 'Servicios de asesoría fiscal y contable correspondiente al periodo.',
        productKey: '84111500',
        unit: 'E48',
        taxPercentage: 16,
      },
    ]);
  };

  const inputBase =
    'border border-ds-border-input bg-surface rounded-lg px-3 py-2 text-xs outline-none focus:border-ds-primary focus:ring-2 focus:ring-primary-tint/20';

  return (
    <div
      data-testid="timbrado-root"
      className="animate-fade-in mx-auto max-w-[1280px] space-y-8 px-6 py-10 md:px-10"
    >
      {/* Botón Volver */}
      {onBack && (
        <Button variant="secondary" onClick={onBack} className="flex items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          Volver a Cobros
        </Button>
      )}

      {/* Header Principal */}
      <div className="flex flex-col justify-between gap-6 border-b border-ds-hairline pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-ds-body-strong">
              COBROS & TIMBRADO SAT
            </span>
            <span className="text-muted">•</span>
            <span className="text-xs text-muted">CFDI 4.0 con Facturapi PAC</span>
            <span className="text-muted">•</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-medium text-ds-success">
              <ShieldCheck className="h-3 w-3" />
              AES-GCM 256-bit
            </span>
          </div>

          <h1 className="mt-2 text-xl font-bold text-ink md:text-3xl">
            Timbrado de Facturas CFDI 4.0
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-muted">
            Emite tus facturas fiscales con Certificado de Sello Digital en modo preview / Sandbox
            SAT sin salir de ARK LEDGER. Timbrado directo con Facturapi (Sandbox SAT{' '}
            <code className="font-mono text-xs">EKU9003173C9</code>). El timbrado en vivo está
            deshabilitado hasta que los precios de distribuidor ATEB/Facturapi se firmen por
            escrito.
          </p>
        </div>

        {/* Acciones de Cuenta */}
        <div className="flex shrink-0 items-center gap-3">
          {hasConnectedAccount && selectedAccount && (
            <div className="flex items-center gap-2 rounded-xl border border-ds-hairline bg-ds-canvas px-3 py-2">
              <Building2 className="h-4 w-4 text-ds-success" />
              <div className="text-left">
                <div className="max-w-[160px] truncate text-xs font-bold text-ink">
                  {selectedAccount.facturapi_company_name || selectedAccount.facturapi_email}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted">
                  <span>{selectedAccount.facturapi_rfc || 'Sin RFC'}</span>
                  {selectedAccount.facturapi_rfc === 'EKU9003173C9' ||
                  selectedAccount.environment === 'sandbox' ? (
                    <span className="font-semibold text-ds-warning">• Sandbox SAT</span>
                  ) : selectedAccount.csd_configured ? (
                    <span className="font-semibold text-ds-success">• CSD Activo</span>
                  ) : (
                    <span className="font-semibold text-ds-warning">• Sin CSD</span>
                  )}
                </div>
              </div>
            </div>
          )}

          <Button
            variant="secondary"
            onClick={() => setIsConnectModalOpen(true)}
            className="flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-sm"
          >
            <Key className="h-3.5 w-3.5" />
            {hasConnectedAccount ? 'Conectar otra cuenta' : 'Conectar Facturapi'}
          </Button>
        </div>
      </div>

      {/* Banner Proactivo de Cuentas que Requieren Atención */}
      {!isBannerDismissed && accountsNeedingAttention.length > 0 && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-ds-warning/20 bg-warn-wash p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-lg bg-warn-wash p-2 text-ds-warning">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-ds-warning">
                Atención requerida en tu cuenta de Facturapi
              </h4>
              <p className="mt-0.5 text-xs text-ds-warning">
                {accountsNeedingAttention[0]?.facturapi_company_name ||
                  accountsNeedingAttention[0]?.facturapi_email}{' '}
                no tiene Certificado de Sello Digital (CSD) verificado o requiere reconectar su
                clave API.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center">
            <a
              href="https://dashboard.facturapi.io/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 rounded-lg bg-ds-warning px-3 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              Configurar CSD en Facturapi
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              onClick={dismissBannerFor7Days}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ds-warning transition-colors hover:bg-ds-warning/10"
            >
              Ocultar por 7 días
            </button>
          </div>
        </div>
      )}

      {/* ESTADO ONBOARDING (Si no hay cuentas conectadas) */}
      {!loading && !hasConnectedAccount && (
        <div className="grid grid-cols-1 items-start gap-8 py-4 lg:grid-cols-12">
          <div
            data-testid="timbrado-heroe"
            className="rounded-3xl border border-ds-hairline bg-surface p-8 shadow-tarjeta md:p-10 lg:col-span-8"
          >
            <div className="mb-6 inline-flex rounded-2xl bg-ds-success/10 p-3 text-ds-success">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h2 className="mb-3 text-xl font-bold text-ink md:text-2xl">
              Emite Facturas CFDI 4.0 directamente desde tu despacho
            </h2>
            <p className="mb-8 max-w-2xl text-sm leading-relaxed text-muted">
              Conecta tu cuenta de Facturapi en modo Sandbox{' '}
              <code className="font-mono">sk_test_...</code> para timbrar CFDI de prueba ante el
              SAT. El modo Producción <code className="font-mono">sk_live_...</code> está
              deshabilitado (preview_only).
            </p>

            <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-ds-hairline bg-surface p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-ds-success">
                  <CheckCircle2 className="h-4 w-4" />
                  PAC Autorizado Facturapi
                </div>
                <p className="text-xs text-muted">
                  Timbrado garantizado bajo las especificaciones de la reforma fiscal y Anexo 20 del
                  SAT, con Sandbox de pruebas inmediato.
                </p>
              </div>

              <div className="rounded-xl border border-ds-hairline bg-surface p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-ds-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Tus Sellos Seguros
                </div>
                <p className="text-xs text-muted">
                  Tu CSD (.cer / .key) permanece seguro en Facturapi. ARK LEDGER nunca toca tus
                  contraseñas privadas.
                </p>
              </div>

              <div className="rounded-xl border border-ds-hairline bg-surface p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-ds-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Multi-Organización por Despacho
                </div>
                <p className="text-xs text-muted">
                  Gestiona múltiples razones sociales o clientes con llaves independientes de
                  Facturapi.
                </p>
              </div>

              <div className="rounded-xl border border-ds-hairline bg-surface p-4">
                <div className="mb-1 flex items-center gap-2 text-sm font-bold text-ds-success">
                  <CheckCircle2 className="h-4 w-4" />
                  Descarga y Cancelación SAT
                </div>
                <p className="text-xs text-muted">
                  Obtén el Folio Fiscal UUID, XML sellado, PDF impreso y cancela CFDI con motivos
                  01–04 en un clic.
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              onClick={() => setIsConnectModalOpen(true)}
              className="flex items-center gap-2"
            >
              <Key className="h-4 w-4" />
              Conectar Cuenta de Facturapi Ahora
            </Button>
          </div>

          {/* RUTA ALTERNATIVA (No bloqueante) */}
          <Card
            title="¿Prefieres utilizar otro PAC?"
            className="space-y-4 rounded-3xl border p-6 md:p-8 lg:col-span-4"
          >
            <div className="inline-flex rounded-xl bg-warn-wash p-2.5 text-ds-warning">
              <FileCode className="h-5 w-5" />
            </div>
            <p className="text-xs leading-relaxed text-muted">
              La integración con Facturapi v2 (Sandbox SAT / modo preview) es 100% opcional. Si tu
              despacho ya cuenta con otro proveedor de timbrado (ej. Facturama, Finkok o el portal
              del SAT), puedes timbrar por fuera sin problema.
            </p>
            <div className="border-t border-ds-hairline pt-2">
              <p className="mb-3 text-xs text-muted">
                Una vez timbrado tu comprobante, puedes auditar su estructura y sellos fiscales en
                nuestro validador:
              </p>
              {onNavigateToValidador ? (
                <Button
                  variant="secondary"
                  onClick={onNavigateToValidador}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-ds-hairline px-4 py-2.5 text-xs font-semibold"
                >
                  <FileCode className="h-4 w-4 text-ds-warning" />
                  Ir al Validador XML CFDI
                </Button>
              ) : (
                <a
                  href="#validador-cfdi"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-ds-hairline px-4 py-2.5 text-xs font-semibold text-ink"
                >
                  <FileCode className="h-4 w-4 text-ds-warning" />
                  Ir al Validador XML CFDI
                </a>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* INTERFAZ PRINCIPAL (Cuando hay cuentas conectadas) */}
      {hasConnectedAccount && (
        <div className="space-y-6">
          {/* Navegación por Pestañas */}
          <div className="flex items-center gap-2 border-b border-ds-hairline">
            <Button
              variant={activeTab === 'nueva' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('nueva')}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold ${
                activeTab === 'nueva'
                  ? 'border-ds-primary text-ds-success'
                  : 'border-transparent text-muted'
              }`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              Nueva Factura
            </Button>
            <Button
              variant="secondary"
              onClick={() => setActiveTab('historial')}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold ${
                activeTab === 'historial'
                  ? 'border-ds-primary text-ds-success'
                  : 'border-transparent text-muted'
              }`}
            >
              <History className="h-4 w-4" />
              Historial Emitido ({(invoices || []).length})
            </Button>
            <Button
              variant="secondary"
              onClick={() => setActiveTab('cuentas')}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-bold ${
                activeTab === 'cuentas'
                  ? 'border-ds-primary text-ds-success'
                  : 'border-transparent text-muted'
              }`}
            >
              <Settings className="h-4 w-4" />
              Cuentas Conectadas ({(accounts || []).length})
            </Button>
          </div>

          {/* MENSAJES DE ERROR O ESTADO */}
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-ds-error/20 bg-bad-wash p-4 text-sm text-ds-error">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">{error}</p>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="flex items-start gap-3 rounded-xl border border-ds-warning/20 bg-warn-wash p-4 text-sm text-ds-warning">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{statusMessage}</p>
            </div>
          )}

          {/* RESULTADO DE FACTURA RECIÉN EMITIDA */}
          {facturaEmitida && (
            <div className="animate-fade-in space-y-4 rounded-xl border border-ds-success/20 bg-ok-wash p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-ds-success p-2.5 text-white">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-ds-success">
                      ¡Factura Timbrada con Éxito ante el SAT!
                    </h3>
                    <p className="text-xs text-ds-success">
                      Folio:{' '}
                      <strong>{facturaEmitida.folio || facturaEmitida.facturapi_invoice_id}</strong>{' '}
                      • Total: $
                      {Number(facturaEmitida.total || 0).toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      MXN
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-lg border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ds-body-strong">
                      SANDBOX SAT • PRUEBA • NO VÁLIDO FISCALMENTE • CSD EKU9003173C9
                    </span>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  onClick={handleResetForm}
                  className="rounded-xl bg-ds-success px-4 py-2 text-xs font-bold text-white shadow-sm"
                >
                  Emitir otra factura
                </Button>
              </div>

              {facturaEmitida.uuid && (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-ds-hairline bg-surface p-3">
                  <div>
                    <span className="block text-xs font-bold text-muted">
                      Folio Fiscal (UUID SAT)
                    </span>
                    <span className="font-mono text-sm font-bold text-ink">
                      {facturaEmitida.uuid}
                    </span>
                  </div>
                  <button
                    onClick={() => handleCopyUuid(facturaEmitida.uuid)}
                    className="flex items-center gap-1.5 rounded-lg p-2 text-xs font-semibold text-muted transition-colors hover:bg-ds-canvas hover:text-ds-success"
                  >
                    {copiedUuid ? (
                      <Check className="h-4 w-4 text-ds-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copiedUuid ? 'Copiado' : 'Copiar'}
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {facturaEmitida.xml_url && (
                  <a
                    href={resolveDownloadUrl(facturaEmitida.xml_url) || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-ds-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ds-canvas"
                  >
                    <Download className="h-4 w-4 text-ds-success" />
                    Descargar XML Fiscal
                  </a>
                )}
                {facturaEmitida.pdf_url && (
                  <a
                    href={resolveDownloadUrl(facturaEmitida.pdf_url) || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-ds-hairline bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-ds-canvas"
                  >
                    <Download className="h-4 w-4 text-ds-error" />
                    Descargar Representación PDF
                  </a>
                )}
              </div>
            </div>
          )}

          {/* PESTAÑA 1: NUEVA FACTURA */}
          {activeTab === 'nueva' && !facturaEmitida && (
            <form onSubmit={handleEmitirFactura} className="space-y-8">
              {/* Selector de Empresa Emisora */}
              <Card title="Empresa Emisora (Cuenta Facturapi)" className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-ds-success" />
                    <span className="text-xs font-bold text-ds-body-strong">
                      Empresa Emisora (Cuenta Facturapi)
                    </span>
                  </div>
                  {accounts.length > 1 && (
                    <span className="text-xs text-muted">
                      {accounts.length} cuentas disponibles
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {accounts.map((acc) => (
                    <div
                      key={acc.facturapi_account_id}
                      onClick={() => setSelectedAccountId(acc.facturapi_account_id)}
                      className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                        selectedAccountId === acc.facturapi_account_id
                          ? 'border-ds-primary bg-ok-wash/50 shadow-tarjeta'
                          : 'border-ds-hairline bg-surface hover:border-ds-border-input'
                      }`}
                    >
                      <div className="truncate text-xs font-bold text-ink">
                        {acc.facturapi_company_name || acc.facturapi_email}
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="text-muted">RFC: {acc.facturapi_rfc || 'Configurar'}</span>
                        {acc.csd_configured ? (
                          <span className="font-semibold text-ds-success">CSD Listo</span>
                        ) : (
                          <span className="font-semibold text-ds-warning">Sin CSD</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedAccount && !selectedAccount.csd_configured && (
                  <p className="pt-1 text-xs text-ds-warning">
                    ⚠️ Esta cuenta no tiene Certificado CSD configurado en Facturapi. Puedes
                    preparar la factura en Sandbox, pero requerirás subir tu CSD en Facturapi antes
                    de timbrar en vivo.
                  </p>
                )}
              </Card>

              {/* SECCIÓN 1: DATOS DEL RECEPTOR */}
              <Card
                title="1. Datos Fiscales del Receptor (Cliente)"
                step={1}
                className="space-y-4 p-6"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-ds-hairline pb-3 sm:flex-row sm:items-center">
                  {clientsList.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-muted" />
                      <Select
                        value={selectedClientId}
                        onChange={(e) => handleClientSelect(e.target.value)}
                        className="w-auto min-w-[220px]"
                      >
                        <option value="">Cargar de Expediente Único...</option>
                        {clientsList.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} {c.rfc ? `(${c.rfc})` : ''}
                          </option>
                        ))}
                      </Select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <Field htmlFor="receptor-nombre" label="Razón Social o Nombre Completo *">
                      <input
                        id="receptor-nombre"
                        type="text"
                        required
                        value={receptorNombre}
                        onChange={(e) => setReceptorNombre(e.target.value)}
                        placeholder="Ej. CLIENTE EJEMPLO SA DE CV"
                        className={`w-full ${inputBase}`}
                      />
                    </Field>
                  </div>

                  <div>
                    <Field htmlFor="receptor-rfc" label="RFC del Receptor *">
                      <input
                        id="receptor-rfc"
                        type="text"
                        required
                        maxLength={13}
                        value={receptorRfc}
                        onChange={(e) => setReceptorRfc(e.target.value.toUpperCase())}
                        placeholder="XAXX010101000"
                        className={`w-full font-mono ${inputBase}`}
                      />
                    </Field>
                  </div>

                  <div>
                    <Field htmlFor="receptor-cp" label="Código Postal Fiscal * (CFDI 4.0)">
                      <input
                        id="receptor-cp"
                        type="text"
                        required
                        maxLength={5}
                        value={receptorCp}
                        onChange={(e) => setReceptorCp(e.target.value)}
                        placeholder="06600"
                        className={`w-full font-mono ${inputBase}`}
                      />
                    </Field>
                  </div>

                  <div>
                    <Field htmlFor="receptor-regimen" label="Régimen Fiscal Receptor *">
                      <Select
                        id="receptor-regimen"
                        value={receptorRegimen}
                        onChange={(e) => setReceptorRegimen(e.target.value)}
                        className={`w-full ${inputBase}`}
                      >
                        {REGIMENES_FISCALES.map((r) => (
                          <option key={r.clave} value={r.clave}>
                            {r.clave} - {r.nombre}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <div>
                    <Field htmlFor="receptor-uso" label="Uso de CFDI *">
                      <Select
                        id="receptor-uso"
                        value={receptorUsoCfdi}
                        onChange={(e) => setReceptorUsoCfdi(e.target.value)}
                        className={`w-full ${inputBase}`}
                      >
                        {USOS_CFDI.map((u) => (
                          <option key={u.clave} value={u.clave}>
                            {u.clave} - {u.nombre}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <div>
                    <Field htmlFor="receptor-email" label="Correo Electrónico (Opcional)">
                      <input
                        id="receptor-email"
                        type="email"
                        value={receptorEmail}
                        onChange={(e) => setReceptorEmail(e.target.value)}
                        placeholder="facturas@cliente.com"
                        className={`w-full ${inputBase}`}
                      />
                    </Field>
                  </div>
                </div>
              </Card>

              {/* SECCIÓN 2: CONCEPTOS / PARTIDAS */}
              <Card title="2. Conceptos y Servicios a Facturar" step={2} className="space-y-4 p-6">
                <div className="flex items-center justify-between border-b border-ds-hairline pb-3">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Layers className="h-4 w-4 text-ds-success" />
                    2. Conceptos y Servicios a Facturar
                  </h3>
                  <Button
                    type="button"
                    onClick={handleAddItem}
                    variant="secondary"
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar Partida
                  </Button>
                </div>

                <div className="space-y-4">
                  {items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-xl border border-ds-hairline bg-surface p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-muted">Partida #{idx + 1}</span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="p-1 text-muted transition-colors hover:text-ds-error"
                            title="Eliminar partida"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="md:col-span-4">
                          <Field htmlFor={`concepto-${item.id}`} label="Concepto / Descripción *">
                            <input
                              id={`concepto-${item.id}`}
                              type="text"
                              required
                              value={item.name}
                              onChange={(e) => handleUpdateItem(item.id, 'name', e.target.value)}
                              placeholder="Ej. Asesoría Contable"
                              className={`w-full ${inputBase}`}
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field htmlFor={`productkey-${item.id}`} label="Clave SAT (Prod/Serv)">
                            <input
                              id={`productkey-${item.id}`}
                              type="text"
                              value={item.productKey}
                              onChange={(e) =>
                                handleUpdateItem(item.id, 'productKey', e.target.value)
                              }
                              placeholder="84111500"
                              className={`w-full font-mono ${inputBase}`}
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field htmlFor={`unit-${item.id}`} label="Clave Unidad SAT">
                            <input
                              id={`unit-${item.id}`}
                              type="text"
                              value={item.unit}
                              onChange={(e) => handleUpdateItem(item.id, 'unit', e.target.value)}
                              placeholder="E48"
                              className={`w-full font-mono ${inputBase}`}
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-1">
                          <Field htmlFor={`quantity-${item.id}`} label="Cantidad">
                            <input
                              id={`quantity-${item.id}`}
                              type="number"
                              min="1"
                              step="1"
                              required
                              value={item.quantity}
                              onChange={(e) =>
                                handleUpdateItem(item.id, 'quantity', Number(e.target.value))
                              }
                              className={`w-full px-2 py-1.5 text-right text-xs ${inputBase}`}
                            />
                          </Field>
                        </div>

                        <div className="md:col-span-2">
                          <Field htmlFor={`price-${item.id}`} label="Precio Unitario ($)">
                            <input
                              id={`price-${item.id}`}
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={item.price}
                              onChange={(e) =>
                                handleUpdateItem(item.id, 'price', Number(e.target.value))
                              }
                              className={`w-full text-right font-mono text-xs ${inputBase}`}
                            />
                          </Field>
                        </div>

                        <div className="flex flex-col justify-end text-right md:col-span-1">
                          <span className="text-xs text-muted">Importe</span>
                          <span className="font-mono text-xs font-bold text-ink">
                            ${(Number(item.price || 0) * Number(item.quantity || 0)).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* SECCIÓN 3: CONDICIONES DE PAGO Y TOTALES */}
              <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
                <div className="space-y-4 rounded-xl border border-ds-hairline bg-surface p-6 shadow-tarjeta lg:col-span-7">
                  <h3 className="text-sm font-bold text-ink">3. Método y Forma de Pago</h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Field htmlFor="metodo-pago" label="Método de Pago">
                        <Select
                          id="metodo-pago"
                          value={metodoPago}
                          onChange={(e) => setMetodoPago(e.target.value as 'PUE' | 'PPD')}
                          className="w-full"
                        >
                          <option value="PUE">PUE - Pago en una sola exhibición</option>
                          <option value="PPD">PPD - Pago en parcialidades o diferido</option>
                        </Select>
                      </Field>
                    </div>

                    <div>
                      <Field htmlFor="forma-pago" label="Forma de Pago SAT">
                        <Select
                          id="forma-pago"
                          value={formaPago}
                          onChange={(e) => setFormaPago(e.target.value)}
                          className="w-full"
                        >
                          {FORMAS_PAGO.map((f) => (
                            <option key={f.clave} value={f.clave}>
                              {f.nombre}
                            </option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                  </div>

                  <div>
                    <Field
                      htmlFor="observaciones"
                      label="Observaciones / Condiciones Comerciales (Opcional)"
                    >
                      <textarea
                        id="observaciones"
                        rows={2}
                        value={observaciones}
                        onChange={(e) => setObservaciones(e.target.value)}
                        placeholder="Ej. Pago correspondiente a la mensualidad de Octubre 2026."
                        className={`w-full ${inputBase}`}
                      />
                    </Field>
                  </div>
                </div>

                {/* Resumen Económico */}
                <Card className="p-6 lg:col-span-5">
                  <h4 className="font-mono text-xs font-bold text-muted">
                    Resumen Económico CFDI 4.0
                  </h4>

                  <div className="space-y-2 border-t border-ds-hairline pt-2">
                    <SummaryRow
                      label="Subtotal"
                      value={`$${subtotal.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                      valueClassName="font-mono tabular-nums text-ink"
                    />
                    <SummaryRow
                      label="IVA Trasladado (16%)"
                      value={`$${totalIva.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                      valueClassName="font-mono tabular-nums text-ink"
                    />
                    <SummaryRow
                      label="Total MXN"
                      value={`$${total.toLocaleString('es-MX', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                      valueClassName="font-mono tabular-nums text-ds-success"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold shadow-tarjeta disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Timbrando con Facturapi PAC...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Emitir y Timbrar CFDI 4.0
                      </>
                    )}
                  </Button>
                  <p className="text-center text-xs text-muted">
                    Facturapi generará el XML CFDI 4.0 de prueba y lo timbrará en el Sandbox SAT
                    (CSD EKU9003173C9).
                  </p>
                </Card>
              </div>
            </form>
          )}

          {/* PESTAÑA 2: HISTORIAL DE FACTURAS */}
          {activeTab === 'historial' && (
            <Card title="Historial de Facturas Emitidas" className="space-y-4 p-6">
              <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
                <div>
                  <p className="text-sm font-bold text-ink">
                    Historial de Facturas Emitidas ({invoices.length})
                  </p>
                  <p className="text-xs text-muted">
                    Comprobantes timbrados y registrados en este despacho.
                  </p>
                </div>
                <button
                  onClick={() => refreshInvoices()}
                  className="flex items-center gap-1.5 rounded-lg p-2 text-xs font-semibold text-muted transition-colors hover:bg-ds-canvas"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Actualizar
                </button>
              </div>

              {(invoices || []).length === 0 ? (
                <div className="py-12 text-center text-muted">
                  <FileText className="mx-auto mb-3 h-12 w-12 opacity-30" />
                  <p className="text-sm font-medium">
                    Aún no hay facturas emitidas en este despacho.
                  </p>
                  <button
                    onClick={() => setActiveTab('nueva')}
                    className="mt-3 text-xs font-bold text-ds-success hover:underline"
                  >
                    Emitir la primera factura →
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-ds-hairline text-muted">
                        <th className="px-3 py-2.5" scope="col">
                          Fecha
                        </th>
                        <th className="px-3 py-2.5" scope="col">
                          Folio
                        </th>
                        <th className="px-3 py-2.5" scope="col">
                          Folio Fiscal (UUID)
                        </th>
                        <th className="px-3 py-2.5" scope="col">
                          Cliente / Receptor
                        </th>
                        <th className="px-3 py-2.5 text-right" scope="col">
                          Total
                        </th>
                        <th className="px-3 py-2.5 text-center" scope="col">
                          Estado
                        </th>
                        <th className="px-3 py-2.5 text-right" scope="col">
                          Comprobantes
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ds-hairline/60 font-sans">
                      {invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-ds-canvas">
                          <td className="whitespace-nowrap px-3 py-3 text-muted">
                            {new Date(inv.created_at * 1000).toLocaleDateString('es-MX')}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 font-semibold text-ink">
                            {inv.folio || 'N/A'}
                          </td>
                          <td className="px-3 py-3 font-mono text-xs text-muted">
                            {inv.uuid ? (
                              <button
                                onClick={() => handleCopyUuid(inv.uuid!)}
                                className="flex items-center gap-1 hover:text-ds-success"
                                title="Copiar UUID"
                              >
                                {inv.uuid.slice(0, 8)}...{inv.uuid.slice(-4)}
                                <Copy className="h-3 w-3 text-muted" />
                              </button>
                            ) : (
                              'Sin timbrar'
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-semibold text-ink">{inv.customer_name}</div>
                            <div className="font-mono text-xs text-muted">{inv.customer_rfc}</div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-ink">
                            $
                            {Number(inv.total || 0).toLocaleString('es-MX', {
                              minimumFractionDigits: 2,
                            })}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {inv.status === 'void' ? (
                              <span className="inline-flex items-center rounded-full border border-ds-error/20 bg-bad-wash px-2 py-0.5 text-xs font-bold text-ds-error">
                                Cancelada SAT
                              </span>
                            ) : (
                              <>
                                <span className="inline-flex items-center rounded-full border border-ds-success/20 bg-ok-wash px-2 py-0.5 text-xs font-bold text-ds-success">
                                  Timbrada
                                </span>
                                <span className="ml-1 inline-flex items-center gap-1 rounded-lg border border-ds-hairline bg-ds-canvas px-2 py-0.5 text-xs font-bold text-ds-body-strong">
                                  SANDBOX SAT
                                </span>
                              </>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {(inv.xml_url || inv.facturapi_invoice_id) && (
                                <a
                                  href={
                                    resolveDownloadUrl(
                                      inv.xml_url ||
                                        `/api/facturapi/invoices/${inv.facturapi_invoice_id}/xml`
                                    ) || '#'
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg p-1.5 text-muted transition-colors hover:text-ds-success"
                                  title="Descargar XML CFDI 4.0"
                                >
                                  <FileCode className="h-4 w-4 text-ds-success" />
                                </a>
                              )}
                              {(inv.pdf_url || inv.facturapi_invoice_id) && (
                                <a
                                  href={
                                    resolveDownloadUrl(
                                      inv.pdf_url ||
                                        `/api/facturapi/invoices/${inv.facturapi_invoice_id}/pdf`
                                    ) || '#'
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-lg p-1.5 text-muted transition-colors hover:text-ds-error"
                                  title="Descargar PDF CFDI 4.0"
                                >
                                  <FileText className="h-4 w-4 text-ds-error" />
                                </a>
                              )}
                              {inv.status !== 'void' && (
                                <>
                                  {cancellingInvoiceId === (inv.facturapi_invoice_id || inv.id) ? (
                                    <div className="flex items-center gap-1 rounded-lg border border-ds-error/20 bg-bad-wash px-2 py-1">
                                      <Select
                                        value={cancelMotive}
                                        onChange={(e) =>
                                          setCancelMotive(
                                            e.target.value as '01' | '02' | '03' | '04'
                                          )
                                        }
                                        aria-label="Motivo de cancelación SAT"
                                        className="rounded border border-ds-error/40 bg-surface px-1.5 py-0.5 text-xs"
                                      >
                                        <option value="02">02 - Sin relación</option>
                                        <option value="01">01 - Con relación</option>
                                        <option value="03">03 - No se realizó</option>
                                        <option value="04">04 - Factura global</option>
                                      </Select>
                                      <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={() =>
                                          void handleConfirmCancelInvoice(
                                            inv.facturapi_invoice_id || inv.id
                                          )
                                        }
                                        className="bg-ds-error px-2 py-0.5 text-xs font-bold text-white hover:bg-ds-error/90"
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setCancellingInvoiceId(null)}
                                        className="px-1 text-xs text-muted"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCancellingInvoiceId(inv.facturapi_invoice_id || inv.id)
                                      }
                                      className="px-2 py-1 text-xs font-semibold text-ds-error transition-colors hover:bg-bad-wash/50"
                                      title="Cancelar CFDI ante el SAT"
                                    >
                                      Cancelar CFDI
                                    </button>
                                  )}
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* PESTAÑA 3: GESTIÓN DE CUENTAS */}
          {activeTab === 'cuentas' && (
            <Card title="Cuentas Facturapi Vinculadas" className="space-y-6 p-6">
              <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
                <div>
                  <p className="text-sm font-bold text-ink">
                    Cuentas Facturapi Vinculadas ({accounts.length})
                  </p>
                  <p className="text-xs text-muted">
                    Conecta múltiples empresas o razones sociales administradas por este despacho.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setIsConnectModalOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Conectar otra cuenta
                </Button>
              </div>

              <div className="space-y-3">
                {accounts.map((acc) => (
                  <div
                    key={acc.facturapi_account_id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-ds-hairline bg-surface p-4 md:flex-row md:items-center"
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 rounded-xl bg-ok-wash p-2.5 text-ds-success">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-ink">
                            {acc.facturapi_company_name || acc.facturapi_email}
                          </h4>
                          {acc.is_default && (
                            <span className="rounded-full border border-ds-success/40 bg-ok-wash px-2 py-0.5 text-xs font-bold text-ds-success">
                              Predeterminada
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                              acc.status === 'active'
                                ? 'bg-ok-wash text-ds-success'
                                : 'bg-bad-wash text-ds-error'
                            }`}
                          >
                            {acc.status === 'active' ? 'Conectada' : acc.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          Email: {acc.facturapi_email} • RFC: {acc.facturapi_rfc || 'No detectado'}
                        </p>
                        <div className="mt-2 flex items-center gap-3 text-xs">
                          <span
                            className={`flex items-center gap-1 font-semibold ${
                              acc.csd_configured ? 'text-ds-success' : 'text-ds-warning'
                            }`}
                          >
                            {acc.csd_configured ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            )}
                            {acc.csd_configured
                              ? 'CSD Vigente en Facturapi'
                              : 'Sin Certificado CSD configurado'}
                          </span>
                          {acc.last_checked_at && (
                            <span className="text-muted">
                              Verificado:{' '}
                              {new Date(acc.last_checked_at * 1000).toLocaleDateString('es-MX')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end md:self-center">
                      <button
                        onClick={() => refreshAccountStatus(acc.facturapi_account_id)}
                        className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-ds-canvas"
                        title="Verificar CSD y credenciales con Facturapi"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Verificar
                      </button>

                      {!acc.is_default && (
                        <button
                          onClick={() => setDefaultAccount(acc.facturapi_account_id)}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:bg-ds-canvas"
                        >
                          Hacer default
                        </button>
                      )}

                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `¿Estás seguro de desconectar la cuenta ${acc.facturapi_company_name || acc.facturapi_email}?`
                            )
                          ) {
                            void disconnectAccount(acc.facturapi_account_id);
                          }
                        }}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ds-error transition-colors hover:bg-bad-wash/50"
                      >
                        Desconectar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Modal de Conexión */}
      <FacturapiConnectModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
        onConnect={connectAccount}
        onSuccess={() => {
          setActiveTab('nueva');
        }}
      />
    </div>
  );
};
