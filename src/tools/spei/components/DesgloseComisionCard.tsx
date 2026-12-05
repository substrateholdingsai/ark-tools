/**
 * ARK LEDGER — Generador de Links de Pago (Clip)
 * Componente: Tarjeta de Desglose de Comisiones Clip y Neto a Recibir
 */

import React from 'react';
import { Banknote, HelpCircle } from 'lucide-react';
import { Card, Chip } from '@/components/ds';
import { formatearMXN } from '../lib/clipClient';
import type { ComisionClip } from '../types';

interface DesgloseComisionCardProps {
  comision: ComisionClip;
}

export const DesgloseComisionCard: React.FC<DesgloseComisionCardProps> = ({ comision }) => {
  return (
    <Card className="w-full">
      <div className="flex flex-col gap-6">
        {/* Cabecera */}
        <div className="flex items-center justify-between border-b border-ds-hairline pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ds-primary-tint text-ds-primary">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-sans text-xl font-semibold text-ink">
                  Liquidación Bancaria Estimada
                </h3>
                <Chip>Clip Checkout</Chip>
              </div>
              <p className="text-xs text-muted">
                Transferencia automática a tu cuenta CLABE al siguiente día hábil
              </p>
            </div>
          </div>
        </div>

        {/* Cifra Clave: Neto a Recibir */}
        <div className="space-y-2 rounded-md bg-ds-canvas p-4">
          <span className="text-sm font-medium text-muted">
            Neto estimado a depositar en tu banco
          </span>
          <div className="font-sans text-3xl font-bold tabular-nums text-ink">
            {formatearMXN(comision.netoRecibido)}
          </div>
          <div className="flex items-center gap-2 pt-1 text-xs text-muted">
            <span>
              De un cobro total de <strong>{formatearMXN(comision.montoCobrado)}</strong>
            </span>
            <span>•</span>
            <span className="text-ds-warning">
              Comisión total Clip: -{formatearMXN(comision.comisionTotal)}
            </span>
          </div>
        </div>

        {/* Desglose de Comisiones */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-md border border-ds-hairline bg-surface p-4">
            <span className="block text-xs font-medium text-muted">Comisión Base Clip</span>
            <p className="mt-1 font-sans text-base font-semibold text-ink">3.60% + IVA</p>
            <span className="mt-0.5 block text-xs text-muted">4.176% tasa efectiva</span>
          </div>

          <div className="rounded-md border border-ds-hairline bg-surface p-4">
            <span className="block text-xs font-medium text-muted">Sobretasa MSI</span>
            <p className="mt-1 font-sans text-base font-semibold text-ink">
              {comision.msiMeses > 0 ? `+${comision.sobretasaMSIPorcentaje}%` : 'Contado (0%)'}
            </p>
            <span className="mt-0.5 block text-xs text-muted">
              {comision.msiMeses > 0
                ? `${comision.msiMeses} Meses Sin Intereses`
                : 'Sin financiamiento'}
            </span>
          </div>

          <div className="col-span-2 rounded-md border border-ds-hairline bg-surface p-4 sm:col-span-1">
            <span className="block text-xs font-medium text-muted">Total Retenido Clip</span>
            <p className="mt-1 font-sans text-base font-semibold text-ds-error">
              -{formatearMXN(comision.comisionTotal)}
            </p>
            <span className="mt-0.5 block text-xs text-muted">Incluye IVA acreditable</span>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-md bg-ds-canvas p-3 text-xs text-muted">
          <HelpCircle className="h-4 w-4 shrink-0 text-ds-primary" />
          <span>
            Clip emite factura CFDI con el desglose de comisiones mensuales para deducir el gasto y
            acreditar el IVA.
          </span>
        </div>
      </div>
    </Card>
  );
};
