/**
 * ARK LEDGER — Landing Pública
 *
 * Página de aterrizaje para usuarios no autenticados.
 * Presenta vistas previas de la suite y facilita el acceso al catálogo completo.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  FileSpreadsheet,
  ShieldCheck,
  Wallet,
  Building2,
  Sparkles,
  Scale,
  Globe,
  ShieldAlert,
  ArrowRight,
  CheckCircle2,
  Users,
  X,
  FileCode,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiClient } from '@/lib/apiClient';
import { Logo } from './Logo';
import { Footer } from './Footer';
import { SimmpleReferralButton } from './SimmpleReferralButton';
import { TOTAL_HERRAMIENTAS } from '@/data/catalogo-herramientas';
import { Button, Card, Chip } from './ds';

interface ToolPreview {
  icon: typeof Calculator;
  category: string;
  title: string;
  description: string;
  tag: string;
}

type PreviewCategory = 'all' | 'fiscal' | 'sat' | 'cobros' | 'compliance';

const TOOLS_PREVIEW: ToolPreview[] = [
  // Fiscal
  {
    icon: Calculator,
    category: 'Fiscal',
    title: 'Calculadora ISN 2026',
    description:
      'Impuesto Sobre Nómina estatal con las tasas oficiales de las 32 entidades federativas, base gravable y desglose exportable a Excel.',
    tag: '32 Estados',
  },
  {
    icon: Building2,
    category: 'Fiscal',
    title: 'Calculadora SBC 2026',
    description:
      'Salario Base de Cotización con factor de integración automático por años de antigüedad, tope de 25 UMAs y salario mínimo general/frontera.',
    tag: 'IMSS / UMA',
  },
  {
    icon: Wallet,
    category: 'Fiscal',
    title: 'Nómina Rápida 2026',
    description:
      'Cálculo exacto de ISR con subsidio al empleo actualizado, cuotas obrero-patronales del IMSS y neto a pagar en segundos.',
    tag: 'ISR + IMSS',
  },
  {
    icon: Scale,
    category: 'Fiscal',
    title: 'Finiquitos y Liquidaciones',
    description:
      'Cálculo conforme a la LFT con Vacaciones Dignas 2023, aguinaldo proporcional, prima de antigüedad y despido injustificado (Art. 50).',
    tag: 'LFT 2026',
  },
  {
    icon: Calculator,
    category: 'Fiscal',
    title: 'Calculadora RESICO 2026',
    description:
      'Determinación mensual de ISR e IVA para Personas Físicas (tasas 1.0% a 2.5%, retención 1.25%) y Morales (flujo de efectivo) con Cédula Oficial y QR.',
    tag: 'Art. 113-E / 206',
  },
  {
    icon: Users,
    category: 'Fiscal',
    title: 'Cierre de Nómina Masivo',
    description:
      'Procesamiento en lote por período. Retenciones SAT, cuotas IMSS, ISN estatal, Cédula con código QR de verificación de referencia (solo expedientes archivados) y archivo de dispersión bancaria.',
    tag: 'BATCH DOF',
  },
  {
    icon: ShieldAlert,
    category: 'Fiscal',
    title: 'Simulador Modalidad 40',
    description:
      'Proyección de pensión Ley 73 con la restricción del Acuerdo DOF 21/10/2026 (Último SBC + 1 UMA), cálculo de cuota vigente, ROI y Cédula QR.',
    tag: 'DOF 21/10/2026',
  },
  // SAT
  {
    icon: FileSpreadsheet,
    category: 'SAT & CFDI',
    title: 'Conversor XML → CSV para Excel',
    description:
      'Extrae CFDI 3.3 y 4.0 a CSV con una fila por comprobante: hasta 200 archivos de 10 MB cada uno.',
    tag: 'Hasta 200 archivos',
  },
  {
    icon: ShieldCheck,
    category: 'SAT & CFDI',
    title: 'Validador de XMLs',
    description:
      'Verificación de presencia de sellos digitales (sin validación criptográfica de firma), estructura XML y cotejo preventivo contra listados Art. 69-B.',
    tag: 'Art. 69-B CFF',
  },
  // Cobros & Finanzas
  {
    icon: Globe,
    category: 'Cobros',
    title: 'Generador Links de Pago SPEI',
    description:
      'Genera links de cobro instantáneos a través de SPEI / Clip Checkout para honorarios contables sin fricción ni comisiones ocultas.',
    tag: 'SPEI / Clip',
  },
  {
    icon: FileCode,
    category: 'Cobros',
    title: 'Timbrado de Facturas CFDI 4.0',
    description:
      'Pre-validación y timbrado CFDI 4.0 con Facturapi v2 en modo preview / Sandbox SAT (CSD de prueba EKU9003173C9) sin salir de ARK LEDGER.',
    tag: 'Facturapi v2 (Sandbox)',
  },
  {
    icon: Building2,
    category: 'Cobros',
    title: 'Calculadora Leasing',
    description:
      'Simulador financiero y fiscal de arrendamiento puro vs financiero, análisis de deducción máxima de ISR y tabla de amortización.',
    tag: 'Deducción Fiscal',
  },
  // Compliance
  {
    icon: Scale,
    category: 'Compliance',
    title: 'Guía Requerimientos SAT / IMSS',
    description:
      'Metodología en 8 pasos procesales para responder auditorías, cartas invitación y multas con fundamentos legales y plazos estrictos.',
    tag: 'Defensa Fiscal',
  },
  {
    icon: ShieldAlert,
    category: 'Compliance',
    title: 'Auditoría Legal de Cobranza',
    description:
      'Compara contratos de crédito contra bitácoras CRM, detecta conductas ilícitas de cobranza extrajudicial y emite un dictamen formal exportable.',
    tag: 'CONDUSEF',
  },
  {
    icon: Sparkles,
    category: 'Compliance',
    title: 'Mapa de Activos Virtuales',
    description:
      'Matriz legal de consulta para contadores sobre 12 conductas con criptoactivos: Ley Fintech, LFPIORPI (prevención de lavado) y Código Fiscal.',
    tag: 'Fintech',
  },
  // Compliance (nuevas #16, #17)
  {
    icon: FileSpreadsheet,
    category: 'Compliance',
    title: 'Conciliación Anexo 24',
    description:
      'Cruce automatizado CFDI vs Catálogo y Balanza Anexo 24, filtro de canceladas con Metadata SAT, exportación CSV BOM UTF-8 y layouts Contpaqi/COI.',
    tag: 'CFF Art. 28',
  },
  {
    icon: ShieldAlert,
    category: 'Compliance',
    title: 'Monitor LFPIORPI',
    description:
      'Evaluación determinista antilavado Art. 17 LFPIORPI, regla de acumulación móvil 6 meses, umbrales UMA 2026 y semáforo Verde/Amarillo/Rojo por cliente.',
    tag: 'Art. 17 LFPIORPI',
  },
  // Fiscal (nuevas #15, #18)
  {
    icon: Calculator,
    category: 'Fiscal',
    title: 'Balance General Comparativo',
    description:
      'Análisis Horizontal y Vertical, validación A=P+C con tolerancia $0.02, parser CSV/Excel, export CSV BOM UTF-8 y Papel de Trabajo PDF con Folio de Integridad y QR de consulta.',
    tag: 'Herramienta #15',
  },
  {
    icon: Wallet,
    category: 'Fiscal',
    title: 'Actualización y Recargos CFF',
    description:
      'Cálculo determinista Art. 17-A CFF (factor INPC truncado a 4 decimales, no-deflación) y tasa mensual de mora vigente en LIF. Desglose mes a mes y Cédula QR.',
    tag: 'Art. 17-A CFF',
  },
];

export const PENDING_AUTH_KEY = 'ark.auth.pending-action.v1';
export const EMAIL_CONFIRMED_KEY = 'ark.auth.email-confirmed.v1';

type PendingAction = { action: 'verify' | 'reset'; token: string };

type LinkStatus = 'valid' | 'expired' | 'used' | 'already_verified' | 'invalid';

/**
 * Lee una acción pendiente desde la URL: ?auth=verify|reset&token= o las rutas
 * /verify-email?token= y /reset-password?token=.
 */
function readPendingFromUrl(): PendingAction | null {
  if (typeof window === 'undefined') return null;
  const url = new URL(window.location.href);
  const action = url.searchParams.get('auth');
  const token = url.searchParams.get('token');
  if ((action === 'verify' || action === 'reset') && token) {
    return { action, token };
  }
  const pathname = window.location.pathname;
  if ((pathname === '/verify-email' || pathname === '/reset-password') && token) {
    return { action: pathname === '/verify-email' ? 'verify' : 'reset', token };
  }
  return null;
}

function readStoredPending(): PendingAction | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(PENDING_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { action?: unknown; token?: unknown } | null;
    if (
      (parsed?.action === 'verify' || parsed?.action === 'reset') &&
      typeof parsed.token === 'string' &&
      parsed.token
    ) {
      return { action: parsed.action, token: parsed.token };
    }
    return null;
  } catch {
    try {
      sessionStorage.removeItem(PENDING_AUTH_KEY);
    } catch {
      // Almacenamiento no disponible: no hay clave que limpiar.
    }
    return null;
  }
}

/**
 * El login responde 403 ("Tu correo aún no está confirmado.") cuando la cuenta
 * existe pero el correo sigue sin verificar. El status ya viaja en el error
 * (ApiAuthorizationError de apiFetch); el texto exacto del servidor es respaldo.
 */
function isUnverifiedLoginError(err: unknown, message: string): boolean {
  const status = (err as { status?: unknown } | null)?.status;
  return status === 403 || message === 'Tu correo aún no está confirmado.';
}

/**
 * Limpia auth/token de la URL (y normaliza /verify-email y /reset-password a /)
 * antes de montar el modal, conservando el resto de la dirección.
 */
function clearAuthUrl(): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const hadParams = url.searchParams.has('auth') || url.searchParams.has('token');
  const isAuthPath = url.pathname === '/verify-email' || url.pathname === '/reset-password';
  if (!hadParams && !isAuthPath) return;
  url.searchParams.delete('auth');
  url.searchParams.delete('token');
  if (isAuthPath) url.pathname = '/';
  window.history.replaceState({}, '', url.toString());
}

export function LandingPage() {
  const { register, signIn, verifyEmail, requestPasswordReset, resetPassword } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<
    'register' | 'login' | 'forgot' | 'reset' | 'verify' | 'resend'
  >('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [authToken, setAuthToken] = useState('');
  const [previewCategory, setPreviewCategory] = useState<PreviewCategory>('all');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendResult, setResendResult] = useState<{ email: string; message: string } | null>(null);
  const resendStatusRef = useRef<HTMLDivElement>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingStatus, setPendingStatus] = useState<LinkStatus | null>(null);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [loginUnverified, setLoginUnverified] = useState(false);
  const [resetLinkExpired, setResetLinkExpired] = useState(false);

  const handleResendVerification = async (targetEmail: string) => {
    if (!targetEmail.trim() || loading || resendCooldown > 0) return;
    setLoading(true);
    setErrorMsg('');
    setResendResult(null);
    try {
      const message = await apiClient.auth.resendVerification(targetEmail.trim());
      setResendResult({ email: targetEmail.trim(), message: message.message });
      setResendCooldown(60);
      sessionStorage.removeItem(PENDING_AUTH_KEY);
      setPendingStatus(null);
      setPendingAction(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo reenviar el correo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    if (resendResult) {
      resendStatusRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [resendResult]);

  const generatePassphrase = () => {
    const palabras = [
      'auditoria',
      'nomina',
      'fiscal',
      'defensa',
      'blindaje',
      'expediente',
      'declaracion',
      'segura',
      'balance',
      'sat',
      'anexo24',
    ];
    const p1 = palabras[Math.floor(Math.random() * palabras.length)];
    const p2 = palabras[Math.floor(Math.random() * palabras.length)];
    const p3 = palabras[Math.floor(Math.random() * palabras.length)];
    const num = Math.floor(100 + Math.random() * 900);
    setPassword(`${p1}-${p2}-${p3}-${num}`);
  };

  const handleResendEmail = async () => {
    if (!email.trim() || resendCooldown > 0 || loading) return;
    setLoading(true);
    setErrorMsg('');
    try {
      if (authMode === 'register') {
        const message = await register({
          email: email.trim(),
          fullName: fullName.trim() || undefined,
          tenantName: tenantName.trim() || undefined,
        });
        setSuccessMsg(message);
        setResendCooldown(60);
      } else if (authMode === 'forgot') {
        const message = await requestPasswordReset(email.trim());
        setSuccessMsg(message);
        setResendCooldown(60);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo reenviar el correo.');
    } finally {
      setLoading(false);
    }
  };

  // Inicializa la acción pendiente desde la URL o desde sessionStorage (misma pestaña).
  useEffect(() => {
    const fromUrl = readPendingFromUrl();
    const stored = readStoredPending();
    const next = fromUrl || stored;
    if (!next) return;
    if (fromUrl) {
      sessionStorage.setItem(PENDING_AUTH_KEY, JSON.stringify(fromUrl));
      clearAuthUrl();
    }
    setPendingAction(next);
    setModalOpen(true);
    setAuthMode(next.action);
  }, []);

  // Consulta el estado del enlace sin consumirlo y configura el modal según el resultado.
  // Los enlaces reset no se consultan aquí: ese endpoint solo conoce tokens
  // verify_email y el token de recuperación se entrega directo al formulario;
  // si venció, el servidor responde al enviar.
  useEffect(() => {
    if (!pendingAction) return;
    if (pendingAction.action === 'reset') {
      setAuthToken(pendingAction.token);
      return;
    }
    let cancelled = false;
    apiClient.auth
      .verifyEmailStatus(pendingAction.token)
      .then((result) => {
        if (cancelled) return;
        setPendingStatus(result.status as LinkStatus);
        setMaskedEmail(result.email ?? '');
        if (result.status === 'valid' && pendingAction.action === 'verify') {
          setAuthToken(pendingAction.token);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setPendingStatus('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [pendingAction]);

  const openAuth = (mode: 'register' | 'login') => {
    setAuthMode(mode);
    setErrorMsg('');
    setSuccessMsg('');
    setPassword('');
    setLoginUnverified(false);
    setResetLinkExpired(false);
    setResendResult(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (['register', 'login', 'forgot'].includes(authMode) && !email.trim()) {
      setErrorMsg('Por favor ingresa tu correo electrónico.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    setLoginUnverified(false);
    setResetLinkExpired(false);
    setResendResult(null);
    try {
      if (authMode === 'verify') {
        await verifyEmail(authToken, password);
        setPassword('');
        setAuthToken('');
        sessionStorage.setItem(EMAIL_CONFIRMED_KEY, '1');
        sessionStorage.removeItem(PENDING_AUTH_KEY);
        setModalOpen(false);
        setSuccessMsg('Correo verificado. Tu cuenta está lista y tu sesión está iniciada.');
        setPendingStatus(null);
        setPendingAction(null);
      } else if (authMode === 'register') {
        const message = await register({
          email: email.trim(),
          fullName: fullName.trim() || undefined,
          tenantName: tenantName.trim() || undefined,
        });
        setSuccessMsg(message);
        setResendCooldown(60);
        setPassword('');
      } else if (authMode === 'login') {
        await signIn(email.trim(), password);
        setModalOpen(false);
      } else if (authMode === 'forgot') {
        setSuccessMsg(await requestPasswordReset(email.trim()));
        setResendCooldown(60);
      } else if (authMode === 'resend') {
        await handleResendVerification(email.trim());
      } else {
        setSuccessMsg(await resetPassword(authToken, password));
        setPassword('');
        setAuthToken('');
        sessionStorage.removeItem(PENDING_AUTH_KEY);
        setPendingStatus(null);
        setPendingAction(null);
        setAuthMode('login');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'No se pudo completar la solicitud.';
      setErrorMsg(message);
      if (authMode === 'login' && isUnverifiedLoginError(err, message)) {
        setLoginUnverified(true);
      }
      if (authMode === 'reset' && message.includes('no es válido o expiró')) {
        sessionStorage.removeItem(PENDING_AUTH_KEY);
        setPendingStatus(null);
        setPendingAction(null);
        setAuthToken('');
        setResetLinkExpired(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const selectPreviewCategory = (category: PreviewCategory) => {
    setPreviewCategory(category);
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  };

  const visibleTools = TOOLS_PREVIEW.filter((tool) => {
    if (previewCategory === 'all') return true;
    if (previewCategory === 'fiscal') return tool.category === 'Fiscal';
    if (previewCategory === 'sat') return tool.category === 'SAT & CFDI';
    if (previewCategory === 'cobros')
      return tool.category === 'Cobros' || tool.category === 'Finanzas';
    return tool.category === 'Compliance';
  });

  return (
    <div className="flex min-h-screen flex-col bg-surface font-sans text-ink antialiased selection:bg-ds-primary-tint selection:text-ink">
      {/* ─────────────────────────────────────────────────────────────
          NAVBAR PÚBLICA
      ───────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-ds-hairline bg-surface">
        <div className="mx-auto flex min-h-[64px] max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-2 sm:gap-4 md:min-h-[68px] md:px-10">
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Logo size={34} />
            <div className="leading-none">
              <div className="font-sans text-xs font-semibold text-ink sm:text-sm">ARK LEDGER</div>
              <div className="mt-[2px] hidden text-xs font-bold text-muted sm:block">
                SUITE FISCAL & FINANCIERA MX
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-3">
            <a
              href="https://wa.me/525657062511?text=Hola,%20solicito%20atenci%C3%B3n%20sobre%20ARK%20TOOLS"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-ds-hairline bg-ds-canvas px-3 py-1.5 text-xs font-semibold text-ds-success transition hover:bg-ds-canvas md:inline-flex"
              title="Atención directa por WhatsApp (+52 56 5706 2511)"
            >
              <MessageSquare size={13} className="text-ds-success" />
              <span>Soporte Directo</span>
            </a>

            <SimmpleReferralButton className="inline-flex" />

            <Button onClick={() => openAuth('login')} className="whitespace-nowrap">
              <span className="hidden sm:inline">Acceso Despachos</span>
              <span className="sm:hidden">Entrar</span>
            </Button>

            <Button
              variant="primary"
              onClick={() => openAuth('register')}
              className="whitespace-nowrap"
            >
              <span className="hidden sm:inline">Crear Cuenta Gratis</span>
              <span className="sm:hidden">Crear</span>
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>
        <nav
          aria-label="Navegación del catálogo"
          className="mx-auto flex max-w-[1280px] items-center gap-2 overflow-x-auto whitespace-nowrap border-t border-ds-hairline/70 px-4 py-2.5 md:px-10"
        >
          {(
            [
              ['all', 'Todas'],
              ['fiscal', 'Fiscal'],
              ['sat', 'SAT & CFDI'],
              ['cobros', 'Cobros'],
              ['compliance', 'Compliance'],
            ] as const
          ).map(([category, label]) => (
            <button
              key={category}
              type="button"
              onClick={() => selectPreviewCategory(category)}
              className={`min-h-10 rounded-md border px-3 py-2 font-sans text-sm font-medium transition ${
                previewCategory === category
                  ? 'border-ds-primary bg-ds-primary-tint text-ds-primary'
                  : 'border-ds-hairline bg-surface text-muted hover:text-ink'
              }`}
              aria-pressed={previewCategory === category}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          HERO SECTION
      ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-ds-hairline px-6 pb-16 pt-16 md:px-10 md:pt-24">
        {/* Glow de fondo decorativo */}
        <div className="pointer-events-none absolute left-1/2 top-0 hidden h-[350px] w-[800px] -translate-x-1/2 rounded-full bg-ds-canvas" />

        <div className="relative mx-auto max-w-[1100px] space-y-8 text-center">
          {/* Badge */}
          <Chip className="text-ds-primary">
            <ShieldCheck size={14} className="text-ds-primary" />
            <span>Suite fiscal y laboral para despachos en México</span>
          </Chip>

          {/* Headline */}
          <h1 className="font-sans text-4xl font-bold leading-tight text-ink sm:text-5xl md:text-6xl">
            {TOTAL_HERRAMIENTAS} herramientas. <br />
            <span className="text-ink">Cada cálculo cita la ley.</span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto max-w-[760px] font-sans text-base leading-relaxed text-muted md:text-lg">
            Suite fiscal y laboral para despachos y empresas en México. 32 estados, cálculos al 2026
            y el artículo exacto citado en cada resultado: LISR, LSS, CFF, LFT y las leyes de
            hacienda estatales. Listo para tus papeles de trabajo.
          </p>

          {/* Caja de acceso libre */}
          <div className="mx-auto max-w-[800px] rounded-lg border border-ds-hairline bg-ds-canvas p-6 text-left">
            <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <p className="text-sm leading-relaxed text-muted">
                  Las calculadoras y el conversor XML son de acceso libre y sin límite de cálculos
                  diarios. Crea tu cuenta y empieza a calcular en segundos, sin tarjeta.
                </p>
              </div>

              <Button
                onClick={() => openAuth('register')}
                className="self-stretch whitespace-nowrap sm:self-auto"
              >
                <span>Comenzar gratis</span>
                <ArrowRight size={14} />
              </Button>
            </div>
          </div>

          {/* Trust points */}
          <div className="flex flex-wrap items-center justify-center gap-6 pt-2 text-xs font-medium text-muted">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-ds-success" />
              <span>Sin tarjeta de crédito</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-ds-success" />
              <span>Cita el artículo de ley en cada cálculo</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-ds-success" />
              <span>Cobertura en los 32 estados</span>
            </div>
          </div>

          {/* Aviso legal (letra chica) */}
          <p className="mx-auto max-w-[820px] text-xs leading-[1.6] text-muted/70">
            Aviso: ARK LEDGER entrega resultados de referencia y el fundamento legal aplicable; la
            decisión final corresponde al profesional. El Folio de Integridad es una referencia
            interna determinista: no es un sello SHA-256, una constancia NOM-151 ni una
            certificación oficial. El portal no emite dictámenes. El timbrado CFDI 4.0 opera en modo
            preview (Sandbox SAT).
          </p>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SHOWCASE: LAS HERRAMIENTAS
      ───────────────────────────────────────────────────────────── */}
      <section id="catalogo" className="scroll-mt-32 bg-surface px-6 py-20 md:px-10">
        <div className="mx-auto max-w-[1280px] space-y-12">
          <div className="space-y-3 text-center">
            <div className="font-sans text-xs font-bold text-ds-primary">
              Catálogo de Herramientas
            </div>
            <h2 className="font-sans text-3xl font-bold leading-[1.05] text-ink md:text-4xl">
              {visibleTools.length} vistas previas de herramientas
            </h2>
            <p className="mx-auto max-w-[580px] text-sm text-muted">
              El catálogo canónico de Ledger contiene {TOTAL_HERRAMIENTAS} herramientas; esta
              sección muestra un subconjunto que puede filtrarse por categoría.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visibleTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <Card
                  key={tool.title}
                  className="group flex flex-col justify-between bg-ds-canvas/60 transition hover:border-ds-primary hover:bg-ds-canvas"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-md border border-ds-hairline bg-surface text-ink transition group-hover:scale-105 group-hover:text-ds-primary">
                        <Icon size={22} />
                      </div>
                      <Chip className="text-ds-primary">{tool.tag}</Chip>
                    </div>

                    <div>
                      <div className="font-sans text-xs font-semibold text-muted">
                        {tool.category}
                      </div>
                      <h3 className="mt-0.5 text-lg font-bold text-ink transition group-hover:text-ink">
                        {tool.title}
                      </h3>
                      <p className="mt-2 text-sm leading-[1.6] text-muted">{tool.description}</p>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-ds-hairline/60 pt-4 text-xs font-semibold text-ink">
                    <span>Cálculo libre e ilimitado</span>
                    <CheckCircle2 size={14} className="text-ds-success" />
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          BLOQUE DE TRANSPARENCIA: FUNDAMENTO LEGAL Y CERTEZA TÉCNICA
      ───────────────────────────────────────────────────────────── */}
      <section className="border-y border-ds-hairline bg-surface px-6 py-20 md:px-10">
        <div className="mx-auto max-w-[1280px] space-y-12">
          <div className="mx-auto max-w-[760px] space-y-3 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-ds-hairline bg-ds-primary-tint px-3 py-1 font-sans text-xs font-bold text-ink">
              <Scale size={14} className="text-ds-primary" />
              <span>Transparencia Jurídica & Cero Cajas Negras</span>
            </div>
            <h2 className="font-sans text-3xl font-bold leading-[1.05] text-ink md:text-4xl">
              Cálculos fundamentados en la ley. <br className="hidden sm:inline" />
              Justificables ante el SAT y tus clientes.
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              En materia tributaria, un número sin origen no sirve para declarar. Cada resultado
              emitido por ARK LEDGER desglosa su fórmula matemática y cita el artículo de ley
              aplicable, listo para respaldar tus papeles de trabajo.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Tarjeta 1: ISR & Nómina */}
            <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-6 transition hover:border-ds-primary">
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-ds-hairline bg-surface px-2.5 py-1 font-sans text-xs font-bold text-ink">
                  ISR & Retenciones
                </span>
                <span className="text-xs font-semibold text-ds-success">2026 Vigente</span>
              </div>
              <h3 className="text-sm font-bold text-ink">Art. 96 LISR y RMF Anexo 8</h3>
              <p className="text-sm leading-relaxed text-muted">
                Tarifas progresivas mensuales y quincenales, límite inferior, cuota fija y
                porcentaje sobre excedente, integrando el Decreto de Subsidio para el Empleo.
              </p>
            </div>

            {/* Tarjeta 2: IMSS & Salario Base */}
            <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-6 transition hover:border-ds-primary">
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-ds-hairline bg-surface px-2.5 py-1 font-sans text-xs font-bold text-ink">
                  IMSS & SBC
                </span>
                <span className="text-xs font-semibold text-ink">Tope 25 UMAs</span>
              </div>
              <h3 className="text-sm font-bold text-ink">Arts. 27 y 28 LSS + LFT</h3>
              <p className="text-sm leading-relaxed text-muted">
                Factor de integración mínimo de 1.0493 conforme a Vacaciones Dignas (Art. 76 LFT),
                aguinaldo (Art. 87 LFT) y tope de 25 UMAs ($2,932.75/día).
              </p>
            </div>

            {/* Tarjeta 3: ISN Estatal */}
            <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-6 transition hover:border-ds-primary">
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-ds-hairline bg-surface px-2.5 py-1 font-sans text-xs font-bold text-ink">
                  ISN Estatal
                </span>
                <span className="text-xs font-semibold text-ds-primary">32 Entidades</span>
              </div>
              <h3 className="text-sm font-bold text-ink">Leyes de Hacienda Estatales</h3>
              <p className="text-sm leading-relaxed text-muted">
                Tasas de nómina locales (CDMX 3%, Edomex 3%, NL 3%, etc.) con base gravable
                estricta, separando percepciones exentas y no integrables por estado.
              </p>
            </div>

            {/* Tarjeta 4: Auditoría SAT & CFF */}
            <div className="space-y-3 rounded-lg border border-ds-hairline bg-ds-canvas p-6 transition hover:border-ds-primary">
              <div className="flex items-center justify-between">
                <span className="rounded-md border border-ds-hairline bg-surface px-2.5 py-1 font-sans text-xs font-bold text-ink">
                  Prevención Fiscal
                </span>
                <span className="text-xs font-semibold text-ds-success">CFF Art. 69-B</span>
              </div>
              <h3 className="text-sm font-bold text-ink">Listas Negras & EFOS/EDOS</h3>
              <p className="text-sm leading-relaxed text-muted">
                Cotejo preventivo contra listados oficiales del SAT para proteger la materialidad y
                deducibilidad de facturas frente a presuntas operaciones simuladas.
              </p>
            </div>
          </div>

          {/* Banner de confianza técnica */}
          <div className="flex flex-col items-center justify-between gap-6 rounded-lg bg-ink p-6 text-white md:flex-row">
            <div className="space-y-1 text-center md:text-left">
              <div className="font-sans text-xs font-semibold text-ds-primary-tint">
                Certeza en Papeles de Trabajo
              </div>
              <div className="text-base font-semibold text-white">
                ¿Necesitas justificar un cálculo ante un cliente o una auditoría?
              </div>
              <p className="max-w-[640px] text-sm text-white/80">
                Todas las herramientas permiten copiar y exportar el desglose analítico paso a paso
                con los artículos y porcentajes oficiales citados expresamente.
              </p>
            </div>

            <Button onClick={() => openAuth('register')}>
              <span>Probar herramientas gratis</span>
              <ArrowRight size={15} />
            </Button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          CTA FINAL
      ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-ink px-6 py-20 text-center text-white md:px-10">
        <div className="relative mx-auto max-w-[760px] space-y-6">
          <div className="font-sans text-xs font-bold text-ds-primary">Empieza gratis hoy</div>
          <h2 className="font-sans text-4xl font-bold leading-[1] text-white md:text-5xl">
            Deja de verificar a mano. <br className="hidden sm:inline" />
            Calcula con fundamento.
          </h2>
          <p className="mx-auto max-w-[520px] text-sm leading-relaxed text-white/80">
            Crea tu cuenta y accede a las {TOTAL_HERRAMIENTAS} herramientas de ARK LEDGER. Sin
            tarjeta de crédito, sin límite de cálculos.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 pt-4 sm:flex-row">
            <Button onClick={() => openAuth('register')}>
              <span>Registrarse gratis ahora</span>
              <ArrowRight size={16} />
            </Button>

            <Button onClick={() => openAuth('login')}>Iniciar Sesión</Button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          FOOTER INSTITUCIONAL
      ───────────────────────────────────────────────────────────── */}
      <Footer onSelectTool={() => openAuth('register')} />

      {/* ─────────────────────────────────────────────────────────────
          MODAL DE AUTENTICACIÓN NATIVO (REGISTRO / LOGIN)
      ───────────────────────────────────────────────────────────── */}
      {modalOpen && (
        <div className="animate-in fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm duration-150">
          <div className="relative max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-6 overflow-y-auto rounded-lg border border-ds-hairline bg-surface p-6 sm:p-8">
            {/* Close button */}
            <button
              onClick={() => setModalOpen(false)}
              title="Cerrar"
              aria-label="Cerrar"
              className="absolute right-5 top-5 rounded-full p-1.5 text-muted transition hover:bg-ds-canvas hover:text-ink"
            >
              <X size={18} />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3">
              <Logo size={38} />
              <div>
                <h3 className="font-sans text-sm font-bold text-ink">ARK LEDGER</h3>
                <p className="font-semiboldst text-xs text-muted">
                  {authMode === 'register'
                    ? 'Crear Cuenta Gratuita'
                    : authMode === 'login'
                      ? 'Iniciar Sesión'
                      : authMode === 'forgot'
                        ? 'Recuperar Contraseña'
                        : authMode === 'reset'
                          ? 'Crear Nueva Contraseña'
                          : 'Verificar Correo'}
                </p>
              </div>
            </div>

            {/* Toggle Modes */}
            {(authMode === 'register' || authMode === 'login') && (
              <div className="flex rounded-md border border-ds-hairline/60 bg-ds-canvas p-1">
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className={`flex-1 rounded-lg py-1.5 font-sans text-xs font-bold transition ${
                    authMode === 'register' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  REGISTRO
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className={`flex-1 rounded-lg py-1.5 font-sans text-xs font-bold transition ${
                    authMode === 'login' ? 'bg-surface text-ink' : 'text-muted hover:text-ink'
                  }`}
                >
                  ENTRAR
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-md border border-ds-error bg-ds-canvas p-3 text-xs text-ds-error">
                {errorMsg}
                {authMode === 'login' && loginUnverified && (
                  <button
                    type="button"
                    disabled={loading || !email.trim()}
                    onClick={() => handleResendVerification(email)}
                    className="mt-2 block font-semibold text-ds-error underline hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reenviar confirmación
                  </button>
                )}
              </div>
            )}
            {successMsg && (
              <div className="space-y-3 rounded-md border border-ds-hairline bg-ds-canvas p-4 text-xs text-ds-success">
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-ds-success" />
                  <p className="leading-relaxed">{successMsg}</p>
                </div>
                {['register', 'forgot'].includes(authMode) && email.trim() && (
                  <div className="flex items-center justify-between border-t border-ds-hairline pt-2 text-xs">
                    <span className="text-ds-success">¿No lo encuentras en tu bandeja?</span>
                    <button
                      type="button"
                      disabled={resendCooldown > 0 || loading}
                      onClick={handleResendEmail}
                      className="cursor-pointer font-semibold text-ds-success underline hover:text-ds-success disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar correo'}
                    </button>
                  </div>
                )}
              </div>
            )}
            {authMode === 'verify' && pendingStatus === 'valid' && maskedEmail && (
              <p className="text-xs leading-relaxed text-muted">
                Crear contraseña para <span className="font-semibold">{maskedEmail}</span>. Abre
                este enlace solo en esta pestaña y sin otra sesión abierta.
              </p>
            )}
            {authMode === 'verify' && pendingStatus === null && (
              <p className="text-xs leading-relaxed text-muted">
                Confirma tu correo y crea una contraseña para completar tu cuenta. Este paso
                requiere tu acción explícita.
              </p>
            )}
            {authMode === 'verify' &&
              pendingStatus !== null &&
              pendingStatus !== 'valid' &&
              !resendResult && (
                <div className="space-y-3 rounded-md border border-ds-hairline bg-ds-canvas p-4 text-xs text-ds-error">
                  {pendingStatus === 'expired' ? (
                    <p className="leading-relaxed">El enlace venció (dura 24 h).</p>
                  ) : pendingStatus === 'used' ? (
                    <p className="leading-relaxed">
                      Este enlace ya se usó o pediste uno más nuevo; usa el correo más reciente.
                    </p>
                  ) : pendingStatus === 'already_verified' ? (
                    <>
                      <p className="leading-relaxed">
                        Tu correo ya está confirmado. Inicia sesión.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          sessionStorage.removeItem(PENDING_AUTH_KEY);
                          setPendingAction(null);
                          setPendingStatus(null);
                          setMaskedEmail('');
                          setAuthToken('');
                          setPassword('');
                          setErrorMsg('');
                          setSuccessMsg('');
                          setAuthMode('login');
                        }}
                        className="w-full py-2 font-semibold text-ink hover:underline"
                      >
                        Entrar
                      </button>
                    </>
                  ) : (
                    <p className="leading-relaxed">El enlace no es válido.</p>
                  )}
                  {pendingStatus !== 'already_verified' && (
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <label htmlFor="resend-expired-email" className="text-muted">
                        Correo electrónico
                      </label>
                      <input
                        id="resend-expired-email"
                        type="email"
                        value={resendEmail}
                        onChange={(e) => setResendEmail(e.target.value)}
                        className="h-10 w-full rounded-md border border-ds-hairline bg-ds-canvas px-3 text-sm text-ink"
                      />
                      <button
                        type="button"
                        disabled={!resendEmail.trim() || loading}
                        onClick={() => handleResendVerification(resendEmail)}
                        className="flex-1 py-2 font-semibold text-ds-success underline hover:text-ds-success disabled:opacity-50"
                      >
                        Reenviar correo de confirmación
                      </button>
                    </div>
                  )}
                </div>
              )}

            {/* Form */}
            {resendResult && (
              <div
                ref={resendStatusRef}
                role="status"
                aria-live="polite"
                className="space-y-3 rounded-md border border-ds-hairline bg-ds-canvas p-4 text-xs text-ds-success"
              >
                <p className="font-semibold">Listo</p>
                <p className="leading-relaxed">{resendResult.message}</p>
                <p className="font-semibold">{resendResult.email}</p>
                <p className="leading-relaxed">
                  Revisa tu bandeja y la carpeta de spam. Si pides otro, el anterior deja de servir.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setResendResult(null);
                    setEmail('');
                    setSuccessMsg('');
                  }}
                  className="w-full text-center text-xs font-semibold text-ink hover:underline"
                >
                  Volver a entrar
                </button>
                <button
                  type="button"
                  disabled={resendCooldown > 0 || loading}
                  onClick={() => handleResendVerification(resendResult.email)}
                  className="w-full text-center text-xs font-semibold text-ds-success underline hover:text-ds-success disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resendCooldown > 0 ? `Reenviar en ${resendCooldown}s` : 'Reenviar'}
                </button>
              </div>
            )}

            {!resendResult && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {['register', 'login', 'forgot', 'resend'].includes(authMode) && (
                  <div>
                    <label className="mb-1 block font-sans text-xs font-bold text-ink">
                      Correo Electrónico *
                    </label>
                    <input
                      type="email"
                      required
                      autoFocus
                      autoComplete="email"
                      placeholder="ejemplo@despacho.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11 w-full rounded-md border border-ds-hairline bg-ds-canvas px-3.5 text-sm text-ink outline-none transition focus:border-ds-primary focus:bg-surface"
                    />
                  </div>
                )}

                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="mb-1 block font-sans text-xs font-bold text-ink">
                        Nombre Completo
                      </label>
                      <input
                        type="text"
                        placeholder="C.P. Juan Pérez"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="h-11 w-full rounded-md border border-ds-hairline bg-ds-canvas px-3.5 text-sm text-ink outline-none transition focus:border-ds-primary focus:bg-surface"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block font-sans text-xs font-bold text-ink">
                        Nombre de Despacho o Firma
                      </label>
                      <input
                        type="text"
                        placeholder="Pérez & Asociados Asesores S.C."
                        value={tenantName}
                        onChange={(e) => setTenantName(e.target.value)}
                        className="h-11 w-full rounded-md border border-ds-hairline bg-ds-canvas px-3.5 text-sm text-ink outline-none transition focus:border-ds-primary focus:bg-surface"
                      />
                    </div>
                  </>
                )}

                {(['login', 'reset'].includes(authMode) ||
                  (authMode === 'verify' && pendingStatus === 'valid')) && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="block font-sans text-xs font-bold text-ink"
                      >
                        {authMode === 'login'
                          ? 'Contraseña *'
                          : authMode === 'reset'
                            ? 'Nueva Contraseña *'
                            : 'Crea una Contraseña *'}
                      </label>
                      {authMode !== 'login' && (
                        <button
                          type="button"
                          onClick={generatePassphrase}
                          className="cursor-pointer text-xs font-semibold text-ink hover:underline"
                        >
                          Sugerir frase segura
                        </button>
                      )}
                    </div>
                    <input
                      id="auth-password"
                      type={authMode === 'login' ? 'password' : 'text'}
                      required
                      minLength={authMode === 'login' ? undefined : 12}
                      maxLength={128}
                      autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                      placeholder={
                        authMode === 'login' ? '••••••••' : 'ej: auditoria-fiscal-segura-2026'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11 w-full rounded-md border border-ds-hairline bg-ds-canvas px-3.5 font-sans text-sm text-ink outline-none transition focus:border-ds-primary focus:bg-surface"
                    />
                    {authMode !== 'login' && (
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span
                          className={
                            password.length >= 12 ? 'font-medium text-ds-success' : 'text-muted'
                          }
                        >
                          {password.length >= 12
                            ? '✓ Longitud segura'
                            : `Mínimo 12 caracteres (${password.length}/12)`}
                        </span>
                        <span className="text-muted">Recomendamos una frase de 3 palabras.</span>
                      </div>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-ink font-sans text-xs font-bold text-white transition hover:bg-ds-primary-hover"
                >
                  <span>
                    {loading
                      ? 'PROCESANDO...'
                      : authMode === 'register'
                        ? 'CREAR CUENTA'
                        : authMode === 'login'
                          ? 'ENTRAR AL SISTEMA'
                          : authMode === 'forgot'
                            ? 'ENVIAR INSTRUCCIONES'
                            : authMode === 'reset'
                              ? 'ACTUALIZAR CONTRASEÑA'
                              : authMode === 'verify'
                                ? 'VERIFICAR Y CREAR CUENTA'
                                : authMode === 'resend'
                                  ? 'REENVIAR CONFIRMACIÓN'
                                  : 'CONFIRMAR CORREO'}
                  </span>
                  <ArrowRight size={14} />
                </button>
              </form>
            )}

            {authMode === 'login' && (
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('forgot');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="w-full text-center text-xs font-semibold text-ink hover:underline sm:w-auto"
                >
                  ¿Olvidaste tu contraseña?
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('resend');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className="w-full text-center text-xs font-semibold text-ink hover:underline sm:w-auto"
                >
                  ¿No confirmaste tu correo? Reenviar confirmación
                </button>
              </div>
            )}
            {authMode === 'reset' && resetLinkExpired && (
              <button
                type="button"
                onClick={() => {
                  setResetLinkExpired(false);
                  setErrorMsg('');
                  setAuthMode('forgot');
                }}
                className="w-full text-center text-xs font-semibold text-ink hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
            )}
            {(authMode === 'forgot' || authMode === 'reset' || authMode === 'verify') && (
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="w-full text-center text-xs font-semibold text-ink hover:underline"
              >
                Volver a iniciar sesión
              </button>
            )}
            {authMode === 'register' && (
              <p className="text-center text-xs leading-normal text-muted">
                Te enviaremos un enlace para confirmar tu correo y crear tu contraseña. Sin tarjeta
                de crédito requerida.
              </p>
            )}
            {authMode === 'resend' && successMsg && (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setSuccessMsg('');
                  setEmail('');
                }}
                className="w-full text-center text-xs font-semibold text-ink hover:underline"
              >
                Volver a entrar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default LandingPage;
