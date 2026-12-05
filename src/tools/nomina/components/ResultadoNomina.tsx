/**
 * ARK LEDGER — Calculadora Nómina Rápida 2026
 * ResultadoNomina
 *
 * Card dorada con el Sueldo Neto a Pagar.
 * Usa LiquidGlassDome + TextMagnified + GlassButton (ARK Physical System).
 */

import { useState, useRef, useEffect } from 'react';
import { Copy, Check, ShieldCheck, DollarSign } from 'lucide-react';
import { Button, Card, Chip, DataTile } from '@/components/ds';
import { formatearMXN } from '../lib/calcularISR';
import { generarResumenTexto } from '../lib/calcularNomina';
import type { ParametrosNomina, ResultadoNomina as ResultadoNominaType } from '../types';

interface ResultadoNominaProps {
  parametros: ParametrosNomina;
  resultado: ResultadoNominaType;
}

export function ResultadoNomina({ parametros, resultado }: ResultadoNominaProps) {
  const [copiado, setCopiado] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopiar = async () => {
    const texto = generarResumenTexto(parametros, resultado);
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = texto;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiado(true);
      timerRef.current = window.setTimeout(() => setCopiado(false), 2000);
    }
  };

  const pctNeto =
    resultado.sueldoBruto > 0
      ? Math.round((resultado.neto / resultado.sueldoBruto) * 1000) / 10
      : 0;

  return (
    <Card>
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <span className="block font-sans text-xs font-semibold text-muted">
            Resultado final · Nómina {resultado.periodo.label.toUpperCase()}
          </span>
          <h3 className="mt-0.5 font-sans text-xl font-bold text-ink">Sueldo Neto a Percibir</h3>
        </div>
        <Chip>Oficial 2026</Chip>
      </div>

      {/* Cifra Magnificada: Sueldo Neto */}
      <div className="my-5 rounded-lg bg-ds-canvas p-5">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-muted">
          <DollarSign className="h-3.5 w-3.5 text-ds-primary" />
          Depósito neto estimado
        </div>
        <div className="font-sans text-3xl font-bold tabular-nums text-ink">
          {formatearMXN(resultado.neto)}
        </div>
        <div className="mt-2 flex items-center justify-between font-sans text-xs text-muted">
          <span>{pctNeto}% percibido del salario bruto</span>
          <span className="font-semibold text-ink">{resultado.periodo.dias} días / período</span>
        </div>
      </div>

      {/* Métricas clave en grid */}
      <div className="my-4 grid grid-cols-3 gap-2 text-center">
        <DataTile label="Sueldo Bruto" value={formatearMXN(resultado.sueldoBruto)} />
        <DataTile label="Retención ISR" value={<>-{formatearMXN(resultado.isr.isrFinal)}</>} />
        <DataTile label="IMSS Obrero" value={<>-{formatearMXN(resultado.imss.total)}</>} />
      </div>

      {/* Nota de validez legal */}
      <div className="my-4 flex items-start gap-2.5 rounded-md bg-ds-canvas p-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ds-primary" />
        <p className="text-sm leading-relaxed text-muted">
          Cálculo ajustado a la <span className="font-semibold text-ink">RMF 2026 Anexo 8</span>{' '}
          (tarifa y subsidio al empleo) y cuotas obrero del{' '}
          <span className="font-semibold text-ink">IMSS (LSS 2026)</span>.
        </p>
      </div>

      {/* Acciones */}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button variant="primary" onClick={handleCopiar} className="w-full justify-center">
          {copiado ? (
            <>
              <Check className="h-4 w-4" />
              <span>¡Copiado al portapapeles!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copiar resumen de nómina</span>
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
