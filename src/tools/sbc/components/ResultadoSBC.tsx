import { AlertTriangle, Check, CheckCircle2, Copy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Card, SummaryRow, TotalBlock, Chip } from '@/components/ds';
import { CONSTANTES_IMSS } from '../data/uma';
import { formatearFactor, formatearMXN, generarResumenTexto } from '../lib/calcularSBC';
import type { ParametrosSBC, ResultadoSBC as ResultadoSBCType } from '../types';

interface ResultadoSBCProps {
  parametros: ParametrosSBC;
  resultado: ResultadoSBCType;
}

export function ResultadoSBC({ parametros, resultado }: ResultadoSBCProps) {
  const [copiado, setCopiado] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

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

  const zonaLabel = resultado.zona === 'frontera' ? 'ZLFN' : 'zona general';

  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <div className="font-sans text-xs font-medium text-muted">SBC 2026</div>
          <h2 className="mt-0.5 font-sans text-xl font-semibold text-ink">Resultado</h2>
        </div>
        <Chip>Factor {formatearFactor(resultado.factor)}</Chip>
      </div>

      <SummaryRow label="SBC bruto" value={formatearMXN(resultado.sbcBruto)} />
      <SummaryRow label="Salario diario" value={formatearMXN(parametros.salarioDiario)} />
      <SummaryRow label="Factor" value={`× ${formatearFactor(resultado.factor)}`} />

      <TotalBlock
        label="SBC final IMSS"
        value={formatearMXN(resultado.sbcFinal)}
        formula={
          resultado.tipoTope === null
            ? '✓ Dentro de rango IMSS'
            : resultado.tipoTope === 'max'
              ? '⚑ Tope 25 UMAs aplicado'
              : `⚑ Mínimo de ${zonaLabel} aplicado`
        }
      />

      {resultado.tipoTope !== null && (
        <div className="mt-3 flex gap-2.5 rounded-md border border-ds-warning bg-ds-canvas p-3 font-sans text-xs leading-normal text-ds-warning">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            {resultado.tipoTope === 'max' ? (
              <>
                <strong>Tope de 25 UMAs aplicado:</strong> El SBC bruto (
                {formatearMXN(resultado.sbcBruto)}) supera el tope de{' '}
                {formatearMXN(CONSTANTES_IMSS.topePesos)}. El IMSS cotiza sobre el tope (LSS Art.
                28).
              </>
            ) : (
              <>
                <strong>Límite inferior aplicado:</strong> El SBC bruto (
                {formatearMXN(resultado.sbcBruto)}) es menor al salario mínimo de la {zonaLabel} (
                {formatearMXN(resultado.salarioMinimoAplicado)}). Se ajusta al mínimo de zona (LSS
                Art. 28).
              </>
            )}
          </div>
        </div>
      )}

      <div className="mt-4">
        <Button variant="primary" fullWidth onClick={handleCopiar}>
          {copiado ? (
            <>
              <Check size={16} strokeWidth={3} />
              Copiado
            </>
          ) : (
            <>
              <Copy size={16} strokeWidth={2.5} />
              Copiar resumen
            </>
          )}
        </Button>
        <div className="mt-3 flex items-center justify-center gap-1.5 text-center font-sans text-xs text-muted">
          <CheckCircle2 size={11} />
          Cálculo conforme LSS Arts. 27 y 28
        </div>
      </div>
    </Card>
  );
}
