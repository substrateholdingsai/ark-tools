/**
 * ARK LEDGER — Generador de Links de Pago (Clip)
 * Componente: Formulario de Configuración de Cobro
 */

import React, { useState } from 'react';
import { DollarSign, FileText, User, Phone, Tag, Calendar, Sparkles, Loader2 } from 'lucide-react';
import { Button, Checkbox, SegmentedControl } from '@/components/ds';
import type { ClipCheckoutPayload } from '../types';

interface FormularioCobroProps {
  onGenerarLink: (payload: ClipCheckoutPayload) => Promise<void>;
  onMontoChange: (monto: number, msi: number) => void;
  isLoading: boolean;
}

const PRESETS_MONTO = [500, 1500, 3000, 5000, 10000];

export const FormularioCobro: React.FC<FormularioCobroProps> = ({
  onGenerarLink,
  onMontoChange,
  isLoading,
}) => {
  const [montoStr, setMontoStr] = useState('1500');
  const [concepto, setConcepto] = useState('Servicios Contables y Asesoría Fiscal');
  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  const [referencia, setReferencia] = useState('');
  const [msi, setMsi] = useState(0);
  const [enableOxxo, setEnableOxxo] = useState(true);
  const [diasExpiracion, setDiasExpiracion] = useState(7);
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);

  const handleMontoInputChange = (valor: string) => {
    setMontoStr(valor);
    const num = parseFloat(valor) || 0;
    onMontoChange(num, msi);
  };

  const handlePresetClick = (valor: number) => {
    setMontoStr(String(valor));
    onMontoChange(valor, msi);
  };

  const handleMsiChange = (nuevoMsi: number) => {
    setMsi(nuevoMsi);
    const num = parseFloat(montoStr) || 0;
    onMontoChange(num, nuevoMsi);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorValidacion(null);

    const montoNum = parseFloat(montoStr);
    if (!montoNum || montoNum < 1) {
      setErrorValidacion('Por favor ingresa un monto válido mayor o igual a $1.00 MXN.');
      return;
    }

    if (!concepto.trim()) {
      setErrorValidacion('Por favor ingresa una descripción para el cobro.');
      return;
    }

    await onGenerarLink({
      amount: montoNum,
      purchase_description: concepto.trim(),
      customer_name: cliente.trim() || undefined,
      customer_email: undefined,
      client_reference: referencia.trim() || undefined,
      enable_oxxo: enableOxxo,
      expires_in_days: diasExpiracion > 0 ? diasExpiracion : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-6">
      {/* Monto */}
      <div className="space-y-2">
        <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
          <DollarSign className="h-3.5 w-3.5 text-ds-primary" />
          Monto a cobrar (MXN)
        </label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-muted">
            $
          </span>
          <input
            type="number"
            step="0.01"
            min="1"
            max="500000"
            required
            value={montoStr}
            onChange={(e) => handleMontoInputChange(e.target.value)}
            className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-9 pr-4 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
            placeholder="0.00"
          />
        </div>

        {/* Botones rápidos de monto */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="mr-1 text-xs font-medium text-muted">Rápidos:</span>
          <SegmentedControl
            label="Rápidos"
            className="flex flex-wrap gap-2"
            value={String(parseFloat(montoStr))}
            onChange={(valor) => handlePresetClick(Number(valor))}
            options={PRESETS_MONTO.map((p) => ({
              value: String(p),
              label: `$${p.toLocaleString('es-MX')}`,
            }))}
          />
        </div>
      </div>

      {/* Concepto / Descripción */}
      <div className="space-y-2">
        <label className="flex items-center justify-between text-sm font-medium text-ink">
          <span className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-ds-primary" />
            Concepto del Cobro
          </span>
          <span className="text-xs text-muted">{concepto.length}/250</span>
        </label>
        <input
          type="text"
          maxLength={250}
          required
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          placeholder="Ej. Honorarios Contables Mensuales Marzo 2026"
          className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
        />
      </div>

      {/* Cliente y Teléfono WhatsApp */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <User className="h-3.5 w-3.5 text-ds-primary" />
            Nombre del Cliente (Opcional)
          </label>
          <input
            type="text"
            value={cliente}
            onChange={(e) => setCliente(e.target.value)}
            placeholder="Ej. Juan Pérez / Empresa SA"
            className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <Phone className="h-3.5 w-3.5 text-ds-primary" />
            WhatsApp del Cliente (Opcional)
          </label>
          <input
            type="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Ej. 5512345678"
            className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Referencia interna y Expiración */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <Tag className="h-3.5 w-3.5 text-ds-primary" />
            Folio o Referencia Interna
          </label>
          <input
            type="text"
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            placeholder="Ej. FAC-2026-088"
            className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-sm font-medium text-ink">
            <Calendar className="h-3.5 w-3.5 text-ds-primary" />
            Vigencia del Enlace
          </label>
          <SegmentedControl
            label="Vigencia del Enlace"
            value={String(diasExpiracion)}
            onChange={(valor) => setDiasExpiracion(Number(valor))}
            className="flex flex-wrap gap-2"
            options={[
              { value: '1', label: 'Expira en 24 horas' },
              { value: '3', label: 'Expira en 3 días' },
              { value: '7', label: 'Expira en 7 días (Recomendado)' },
              { value: '30', label: 'Expira en 30 días' },
              { value: '0', label: 'Sin expiración automática' },
            ]}
          />
        </div>
      </div>

      {/* Meses Sin Intereses */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-ink">
          Plazo / Meses Sin Intereses (MSI)
        </label>
        <SegmentedControl
          label="Plazo / Meses Sin Intereses (MSI)"
          value={String(msi)}
          onChange={(valor) => handleMsiChange(Number(valor))}
          className="flex flex-wrap gap-2"
          options={[
            { value: '0', label: 'Contado' },
            { value: '3', label: '3 MSI' },
            { value: '6', label: '6 MSI' },
            { value: '9', label: '9 MSI' },
            { value: '12', label: '12 MSI' },
          ]}
        />
      </div>

      {/* Toggle OXXO */}
      <div className="rounded-md border border-ds-hairline bg-ds-canvas p-4">
        <Checkbox
          checked={enableOxxo}
          onChange={(e) => setEnableOxxo(e.target.checked)}
          label="Aceptar Pagos en Efectivo en OXXO®"
          help="Permite al cliente generar un código de barras para liquidar en cualquier tienda OXXO."
        />
      </div>

      {errorValidacion && (
        <div className="rounded-md border border-ds-error bg-surface p-3 text-sm text-ds-error">
          {errorValidacion}
        </div>
      )}

      {/* Botón de Generación */}
      <Button type="submit" variant="primary" fullWidth disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Generando checkout en Clip...
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            Generar link de pago Clip
          </>
        )}
      </Button>
    </form>
  );
};
