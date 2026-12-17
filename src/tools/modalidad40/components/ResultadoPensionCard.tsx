import { useState } from 'react';
import { FileText, Check, Share2 } from 'lucide-react';
import { Button, Card, Chip } from '@/components/ds';
import type { ResultadoModalidad40 } from '../types';
import { CITACION_ACUERDO_MODALIDAD40, NOTA_FOLIO_INTEGRIDAD_MODALIDAD40 } from '../mensajes';

interface Props {
  resultado: ResultadoModalidad40;
  nombreAsegurado?: string;
  nssAsegurado?: string;
  onVerCedula: () => void;
}

export function ResultadoPensionCard({
  resultado,
  nombreAsegurado = 'Asegurado Proyectado',
  nssAsegurado = '0000-00-0000',
  onVerCedula,
}: Props) {
  const [copied, setCopied] = useState(false);
  const { pension, inversion, roi, limites } = resultado;
  const folioDisponible = resultado.selloSha256.length > 0;

  const handleCopyWhatsApp = () => {
    const texto = `🏛️ *ARK LEDGER — Proyección de Pensión Ley 73 & Modalidad 40 (DOF 2026)*
👤 *Asegurado:* ${nombreAsegurado}
📋 *NSS:* ${nssAsegurado}
━━━━━━━━━━━━━━━━━━━━
💰 *Pensión Mensual Estimada:* $${pension.pensionMensualEstimada.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN/mes
🎁 *Aguinaldo Anual:* $${pension.aguinaldoAnual.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
📊 *Semanas Totales:* ${pension.semanasTotales} semanas
⚖️ *SBC Modalidad 40:* $${limites.sbcEfectivo.toFixed(2)} MXN/día (Límite DOF 2026: $${limites.limitePermitidoDof2026.toFixed(2)})
💳 *Aportación Mensual al IMSS:* $${inversion.cuotaMensual.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN (${inversion.tasaCuotaPct}% vigente)
💵 *Inversión Total (${resultado.parametros.mesesAportacion} meses):* $${inversion.inversionTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
📈 *Ganancia Mensual Neta:* +$${roi.incrementoMensualPension.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
⏱️ *Retorno de Inversión (ROI):* Recuperas el 100% de lo invertido en ${roi.tiempoRecuperacionFormateado}.
⚖️ *Fundamento del límite aplicado:* ${CITACION_ACUERDO_MODALIDAD40}
⚠️ *Alcance:* ${resultado.advertencias.join(' ')}
━━━━━━━━━━━━━━━━━━━━
📌 *Folio de Integridad:* ${folioDisponible ? `${resultado.selloSha256.slice(0, 16)}...` : 'en cálculo'} (${NOTA_FOLIO_INTEGRIDAD_MODALIDAD40})
🌐 *Generado con ARK LEDGER:* https://ledger.arksystems.site`;

    void navigator.clipboard.writeText(texto).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <Card className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="block font-sans text-xs font-semibold text-muted">
            Proyección actuarial Ley 73
          </span>
          <h2 className="mt-0.5 font-sans text-xl font-semibold text-ink">
            Pensión Mensual Estimada
          </h2>
        </div>
        <Chip>Cuota vigente: {inversion.tasaCuotaPct}% LSS</Chip>
      </div>

      {/* Cúpula de Cristal con Cifra Magnificada */}
      <div className="rounded-md bg-ds-canvas px-4 py-7 text-center">
        <span className="mb-1 block font-sans text-xs font-semibold text-muted">
          Pensión mensual neta estimada (a los {resultado.parametros.edadJubilacion} años)
        </span>
        <div className="my-2 flex items-baseline justify-center gap-1.5">
          <span className="text-2xl font-bold text-ink">$</span>
          <span className="font-sans text-4xl font-bold tabular-nums text-ink sm:text-6xl">
            {pension.pensionMensualEstimada.toLocaleString('es-MX', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="font-sans text-xs font-semibold text-muted">MXN / mes</span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-muted">
          <span>
            🎁 Aguinaldo Anual:{' '}
            <strong className="font-bold text-ink">
              ${pension.aguinaldoAnual.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
            </strong>
          </span>
          <span>•</span>
          <span>
            Semanas Reconocidas:{' '}
            <strong className="font-bold text-ink">{pension.semanasTotales}</strong>
          </span>
          <span>•</span>
          <span>
            Factor Edad ({pension.factorEdadPct}%):{' '}
            <strong className="font-bold text-ink">
              {resultado.parametros.edadJubilacion} Años
            </strong>
          </span>
        </div>
      </div>

      {/* Cuadrícula de Métricas de Inversión y ROI */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {/* Métrica 1: Cuota Mensual */}
        <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3 text-center">
          <span className="block text-xs font-semibold text-muted">Cuota Mensual M40</span>
          <div className="mt-1 font-sans text-sm font-bold text-ink sm:text-base">
            ${inversion.cuotaMensual.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-muted">Tasa {inversion.tasaCuotaPct}%</span>
        </div>

        {/* Métrica 2: Inversión Total */}
        <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3 text-center">
          <span className="block text-xs font-semibold text-muted">Inversión Acumulada</span>
          <div className="mt-1 font-sans text-sm font-bold text-ink sm:text-base">
            ${inversion.inversionTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-muted">
            {resultado.parametros.mesesAportacion} meses pagados
          </span>
        </div>

        {/* Métrica 3: Ganancia Mensual Neta */}
        <div className="rounded-md border border-ds-success bg-surface p-3 text-center">
          <span className="block text-xs font-semibold text-ds-success">Ganancia Mensual</span>
          <div className="mt-1 font-sans text-sm font-bold text-ds-success sm:text-base">
            +${roi.incrementoMensualPension.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-ds-success">vs. Pensión sin M40</span>
        </div>

        {/* Métrica 4: Recuperación de Inversión (ROI) */}
        <div className="rounded-md border border-ds-hairline bg-ds-canvas p-3 text-center">
          <span className="block text-xs font-semibold text-muted">Retorno de Inversión</span>
          <div className="mt-1 font-sans text-sm font-bold text-ink sm:text-base">
            {roi.tiempoRecuperacionFormateado}
          </div>
          <span className="text-xs text-muted">{roi.mesesRecuperacionRoi} mensualidades</span>
        </div>
      </div>

      <div className="space-y-2 rounded-md border border-ds-warning bg-surface p-4 text-xs text-ink">
        <strong className="block">Advertencias de la proyección</strong>
        <ul className="list-disc space-y-1 pl-5">
          {resultado.advertencias.map((advertencia) => (
            <li key={advertencia}>{advertencia}</li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-muted">{NOTA_FOLIO_INTEGRIDAD_MODALIDAD40}</p>

      {/* Botones de Acción */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ds-hairline pt-4">
        <Button onClick={handleCopyWhatsApp}>
          {copied ? <Check size={16} className="text-ds-success" /> : <Share2 size={16} />}
          {copied ? '¡Copiado para WhatsApp!' : 'Compartir Resumen'}
        </Button>

        <Button variant="primary" onClick={onVerCedula} disabled={!folioDisponible}>
          <FileText size={16} />
          {folioDisponible
            ? 'Emitir cédula de proyección · Folio de Integridad'
            : 'Preparando Folio de Integridad...'}
        </Button>
      </div>
    </Card>
  );
}
