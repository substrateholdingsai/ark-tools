/**
 * ARK LEDGER — Generador de Links de Pago (Clip)
 * Componente: Tarjeta de Enlace Generado y Acciones de Compartir
 */

import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, ExternalLink, MessageCircle, Share2, Info } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ds';
import { generarMensajeWhatsApp, formatearMXN } from '../lib/clipClient';
import type { ClipCheckoutResult } from '../types';

interface LinkGeneradoCardProps {
  resultado: ClipCheckoutResult;
  cliente?: string;
  telefono?: string;
  onCopiarTexto?: (msg: string) => void;
}

export const LinkGeneradoCard: React.FC<LinkGeneradoCardProps> = ({
  resultado,
  cliente,
  telefono,
  onCopiarTexto,
}) => {
  const [copiado, setCopiado] = useState(false);

  const handleCopiar = () => {
    navigator.clipboard?.writeText(resultado.payment_request_url);
    setCopiado(true);
    if (onCopiarTexto) onCopiarTexto('Enlace copiado al portapapeles');
    setTimeout(() => setCopiado(false), 2000);
  };

  const whatsappUrl = generarMensajeWhatsApp({
    cliente,
    monto: resultado.amount,
    concepto: resultado.purchase_description,
    linkPago: resultado.payment_request_url,
    telefono,
  });

  return (
    <Card className="space-y-6">
      {/* Cabecera */}
      <div className="flex flex-col justify-between gap-4 border-b border-ds-hairline pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-md bg-ds-canvas text-ds-success">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-sans text-xl font-semibold text-ink">¡Link de Pago Generado!</h3>
              <Chip>Activo</Chip>
            </div>
            <p className="text-xs text-muted">
              Listo para enviar a tu cliente por WhatsApp, correo o mensaje
            </p>
          </div>
        </div>

        <div className="text-right">
          <span className="block text-xs font-medium text-muted">Monto a cobrar</span>
          <span className="font-sans text-xl font-bold text-ink">
            {formatearMXN(resultado.amount)}
          </span>
        </div>
      </div>

      {/* URL para Copiar */}
      <div className="space-y-2">
        <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <Share2 className="h-3.5 w-3.5 text-ds-primary" />
          Enlace Clip Checkout
        </label>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 select-all overflow-x-auto rounded-md border border-ds-hairline bg-surface p-3 font-sans text-xs text-ink">
            {resultado.payment_request_url}
          </div>
          <Button onClick={handleCopiar} className="shrink-0">
            {copiado ? (
              <>
                <Check className="h-4 w-4" />
                Copiado
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copiar
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Botones de Acción Inmediata */}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md border border-ds-border-input bg-surface px-4 py-2 text-center font-sans text-sm font-semibold text-ink hover:bg-ds-canvas"
        >
          <MessageCircle className="h-4 w-4" />
          Enviar por WhatsApp ahora
        </a>

        <a
          href={resultado.payment_request_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-ds-border-input bg-surface px-4 py-2 font-sans text-sm font-semibold text-ink hover:bg-ds-canvas"
        >
          <ExternalLink className="h-4 w-4 text-ds-primary" />
          Probar Link en Clip
        </a>
      </div>

      {/* Aviso de Modo o Certificación */}
      {resultado.is_mock && (
        <div className="flex items-start gap-2 rounded-md border border-ds-warning bg-surface p-3 text-xs text-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ds-warning" />
          <div>
            <strong className="font-semibold text-ds-warning">Modo de Demostración:</strong>{' '}
            {resultado.notice ||
              'Agrega CLIP_API_KEY y CLIP_API_SECRET en tus variables de Cloudflare para conectar directo con tu cuenta Clip.'}
          </div>
        </div>
      )}
    </Card>
  );
};
