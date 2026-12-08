/**
 * ARK LEDGER — Modal de Conexión de Cuenta Facturapi (PAC CFDI 4.0)
 *
 * Permite al despacho conectar su Secret Key de Facturapi (`sk_test_...` para Sandbox
 * con CSD de prueba SAT `EKU9003173C9` o `sk_live_...` para Producción con CSD propio).
 * La llave se cifra con AES-GCM (256 bits) en el Worker y nunca se expone al navegador.
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  Key,
  Loader2,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { FacturapiAccount } from '@/lib/apiClient';

interface FacturapiConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (account: FacturapiAccount) => void;
  onConnect: (params: {
    facturapi_email?: string;
    facturapi_token: string;
    is_default?: boolean;
  }) => Promise<FacturapiAccount>;
}

export const FacturapiConnectModal: React.FC<FacturapiConnectModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onConnect,
}) => {
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isDefault, setIsDefault] = useState(true);
  const [csdConfirmed, setCsdConfirmed] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const trimmedToken = token.trim();
  const isSandboxKey = trimmedToken.startsWith('sk_test_');
  const isLiveKey = trimmedToken.startsWith('sk_live_');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedToken) {
      setError('Por favor ingresa tu Secret Key de Facturapi (sk_test_... o sk_live_...).');
      return;
    }
    if (!isSandboxKey && !csdConfirmed) {
      setError(
        'Por favor confirma que tu organización cuenta con CSD configurado para timbrar en vivo.'
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const account = await onConnect({
        facturapi_email: email.trim() || undefined,
        facturapi_token: trimmedToken,
        is_default: isDefault,
      });
      onSuccess(account);
      onClose();
    } catch (err: any) {
      setError(
        err?.message ||
          'Error al conectar la cuenta con Facturapi. Verifica tu Secret Key (sk_test_... o sk_live_...).'
      );
    } finally {
      setLoading(false);
    }
  };

  const inputBase =
    'border border-ds-border-input bg-surface rounded-lg px-3 py-2 text-xs outline-none focus:border-ds-primary focus:ring-2 focus:ring-primary-tint/20';

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-ink/20 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="facturapi-modal-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl border border-ds-hairline bg-surface shadow-tarjeta"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-ds-hairline bg-ds-canvas p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-ds-success/10 p-2 text-ds-success">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 id="facturapi-modal-title" className="text-lg font-bold text-ink">
                Conectar Cuenta de Facturapi
              </h3>
              <p className="text-xs text-muted">
                Timbrado directo de Facturas CFDI 4.0 (Sandbox SAT & Producción)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-ds-canvas"
            title="Cerrar modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-ds-error/20 bg-bad-wash p-3 text-sm text-ds-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          {/* Secret Key de Facturapi */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-ds-body-strong">
                Secret Key de Facturapi *
              </label>
              <a
                href="https://dashboard.facturapi.io"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs font-medium text-ds-success hover:underline"
              >
                Obtener Secret Key en Facturapi
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type={showToken ? 'text' : 'password'}
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="sk_test_... o sk_live_..."
                disabled={loading}
                className={`w-full pl-9 pr-10 font-mono ${inputBase} disabled:opacity-50`}
              />
              <button
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ds-body-strong"
              >
                {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-1 text-xs text-muted">
              Se cifra con AES-GCM (256 bits) en reposo y nunca se expone al navegador.
            </p>
          </div>

          {/* Indicador dinámico de Entorno (Sandbox vs Live) */}
          {isSandboxKey && (
            <div className="flex items-start gap-2.5 rounded-lg border border-ds-warning/20 bg-warn-wash/80 p-3 text-xs text-ds-warning">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-ds-warning" />
              <div>
                <strong>Modo Sandbox SAT Detectado (`sk_test_`):</strong> Facturapi firmará
                automáticamente con el CSD oficial de prueba del SAT (
                <code className="font-mono font-bold">EKU9003173C9</code>). Puedes timbrar y
                descargar XML/PDF al instante sin subir sellos propios.
              </div>
            </div>
          )}

          {isLiveKey && (
            <div className="flex items-start gap-2.5 rounded-lg border border-ds-error/20 bg-bad-wash/80 p-3 text-xs text-ds-error">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-ds-error" />
              <div>
                <strong>Modo Producción detectado (`sk_live_`) — BLOQUEADO:</strong> timbrado en
                vivo deshabilitado (preview_only). No se emitirá ningún CFDI con validez fiscal
                real. Usa una llave <code className="font-mono">sk_test_...</code> de Sandbox para
                pruebas.
              </div>
            </div>
          )}

          {/* Email / Etiqueta Opcional */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ds-body-strong">
              Correo o Etiqueta de la Organización (Opcional)
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="facturacion@tudespacho.com (se autocompleta si lo dejas vacío)"
                disabled={loading}
                className={`w-full pl-9 pr-3 ${inputBase} disabled:opacity-50`}
              />
            </div>
          </div>

          {/* Confirm CSD (solo obligatorio si no es Sandbox) */}
          {!isSandboxKey && (
            <div className="pt-1">
              <label className="flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={csdConfirmed}
                  onChange={(e) => setCsdConfirmed(e.target.checked)}
                  disabled={loading}
                  className="mt-0.5 h-4 w-4 rounded border border-ds-border-input text-ds-success focus:ring-ds-primary"
                />
                <span className="text-xs leading-relaxed text-muted">
                  Confirmo que esta organización en Facturapi tiene cargado su{' '}
                  <strong className="text-ink">Certificado de Sello Digital (CSD)</strong> (o que
                  usaré una llave <code className="font-mono">sk_test_...</code> de Sandbox).
                </span>
              </label>
            </div>
          )}

          {/* Default Account */}
          <div>
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                disabled={loading}
                className="h-4 w-4 rounded border border-ds-border-input text-ds-success focus:ring-ds-primary"
              />
              <span className="text-xs text-muted">
                Usar como cuenta predeterminada para timbrar facturas en este despacho.
              </span>
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-ds-hairline pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-muted transition-colors hover:bg-ds-canvas"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || (!isSandboxKey && !csdConfirmed)}
              className="flex items-center gap-2 rounded-lg border-ds-primary bg-ds-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-ds-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Validando con Facturapi...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Conectar Facturapi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
