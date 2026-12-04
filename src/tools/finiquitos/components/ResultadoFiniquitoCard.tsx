import { Check, Copy, DollarSign, Download, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, Card, Chip, DataTile, TotalBlock } from '@/components/ds';
import type { EntradaFiniquito, ResultadoFiniquito } from '../types';

interface Props {
  entrada: EntradaFiniquito;
  resultado: ResultadoFiniquito;
}

const money = (value: number) =>
  value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function ResultadoFiniquitoCard({ entrada, resultado }: Props) {
  const [copiado, setCopiado] = useState(false);
  const timerRef = useRef<number | null>(null);
  const esLiquidacion = entrada.tipoBaja === 'liquidacion';
  const granTotal = esLiquidacion ? resultado.totalLiquidacion : resultado.totalFiniquito;

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const handleCopiar = async () => {
    const texto = generarResumenTexto(entrada, resultado);
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = texto;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiado(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopiado(false), 2000);
  };

  const handleDescargarCSV = () => {
    const blob = new Blob([generarContenidoCSV(entrada, resultado)], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `calculo-${entrada.tipoBaja}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-sans text-xs font-medium text-muted">
            CÁLCULO DEFINITIVO · {esLiquidacion ? 'DESPIDO INJUSTIFICADO' : 'RENUNCIA VOLUNTARIA'}
          </span>
          <h3 className="mt-1 font-sans text-xl font-semibold text-ink">
            {esLiquidacion ? 'Total de Liquidación Legal' : 'Total de Finiquito Ordinario'}
          </h3>
        </div>
        <Chip>LFT OFICIAL 2026</Chip>
      </div>

      <TotalBlock
        label={
          <span className="flex items-center justify-end gap-1.5">
            <DollarSign size={14} /> Importe bruto a liquidar
          </span>
        }
        value={`$${money(granTotal)}`}
        formula={
          esLiquidacion
            ? `Prestaciones devengadas: $${money(resultado.totalFiniquito)} · Indemnización constitucional: $${money(resultado.importeIndem90 + resultado.importe20dias)}`
            : 'Solo prestaciones devengadas proporcionales (no incluye indemnizaciones constitucionales de despido).'
        }
      />
      <div className="mt-3 text-right font-sans text-xs text-muted">
        {resultado.diasAntiguedad.toLocaleString('es-MX')} días laborados (
        {resultado.aniosExactos.toFixed(2)} años)
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DataTile
          label="Aguinaldo"
          value={
            <>
              <span>${money(resultado.importeAguinaldo)}</span>
              <span className="mt-1 block text-xs text-muted">Art. 87 LFT</span>
            </>
          }
        />
        <DataTile
          label="Vacaciones + Prima"
          value={
            <>
              <span>${money(resultado.importeVacaciones + resultado.importePrimaVacacional)}</span>
              <span className="mt-1 block text-xs text-muted">Arts. 76, 80 LFT</span>
            </>
          }
        />
        <DataTile
          label="Prima Antigüedad"
          value={
            <>
              <span>
                {entrada.incluirPrimaAntiguedad
                  ? `$${money(resultado.importePrimaAntiguedad)}`
                  : '—'}
              </span>
              <span className="mt-1 block text-xs text-muted">Art. 162 LFT</span>
            </>
          }
        />
        <DataTile
          label={esLiquidacion ? 'Indemnización 90d' : 'Indemnizaciones'}
          value={
            <>
              <span>
                {esLiquidacion && entrada.incluirIndem90Dias
                  ? `$${money(resultado.importeIndem90)}`
                  : 'N/A'}
              </span>
              <span className="mt-1 block text-xs text-muted">
                {esLiquidacion ? 'Art. 50 LFT' : 'Finiquito'}
              </span>
            </>
          }
        />
      </div>

      {resultado.advertencias.length > 0 && (
        <div className="mt-4 rounded-md border border-ds-warning bg-ds-canvas p-3 font-sans text-xs text-ds-warning">
          <strong>Avisos legales</strong>
          <ul className="mt-2 list-inside list-disc space-y-1">
            {resultado.advertencias.map((advertencia, index) => (
              <li key={index}>{advertencia}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 flex flex-col gap-3 border-t border-ds-hairline pt-4 sm:flex-row">
        <Button variant="primary" onClick={handleCopiar} className="flex-1">
          {copiado ? (
            <>
              <Check size={16} />
              ¡Copiado al Portapapeles!
            </>
          ) : (
            <>
              <Copy size={16} />
              Copiar Resumen Ejecutivo
            </>
          )}
        </Button>
        <Button onClick={handleDescargarCSV}>
          <Download size={16} />
          Descargar Excel (CSV)
        </Button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-ds-hairline pt-3 font-sans text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={14} />
          Cálculo fundamentado en LFT con reforma Vacaciones Dignas y tope de 2×SMG.
        </span>
        <span className="hidden sm:inline">ARK SYSTEMS · SOVEREIGN COMPUTE</span>
      </div>
    </Card>
  );
}

function generarResumenTexto(entrada: EntradaFiniquito, resultado: ResultadoFiniquito): string {
  const esLiquidacion = entrada.tipoBaja === 'liquidacion';
  const total = esLiquidacion ? resultado.totalLiquidacion : resultado.totalFiniquito;
  const lineas: string[] = [
    `═══════════════════════════════════════════════════════════`,
    `ARK LEDGER — DICTAMEN DE ${esLiquidacion ? 'LIQUIDACIÓN LABORAL' : 'FINIQUITO LABORAL'}`,
    `═══════════════════════════════════════════════════════════`,
    `Régimen: ${esLiquidacion ? 'Despido Injustificado / Rescisión Patronal' : 'Renuncia Voluntaria / Término de Contrato'}`,
    `Fecha de Ingreso: ${entrada.fechaIngreso}`,
    `Fecha de Baja:    ${entrada.fechaBaja}`,
    `Antigüedad:       ${resultado.diasAntiguedad.toLocaleString('es-MX')} días (${resultado.aniosExactos.toFixed(2)} años)`,
    `Salario Diario:   $${entrada.salarioDiario.toFixed(2)} MXN`,
    `Salario Integrado (SDI): $${entrada.sdi.toFixed(2)} MXN`,
    `───────────────────────────────────────────────────────────`,
    `OBSERVACIONES LEGALES:`,
    ...resultado.advertencias.map((a) => `• ${a}`),
    `───────────────────────────────────────────────────────────`,
    `CONCEPTOS CALCULADOS:`,
  ];
  for (const c of resultado.desglose) {
    if (!c.deshabilitado && c.importe > 0) {
      lineas.push(
        `• ${c.concepto.padEnd(38, ' ')}: $${c.importe.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN (${c.fundamento})`
      );
    }
  }
  lineas.push(
    `───────────────────────────────────────────────────────────`,
    `TOTAL A PERCIBIR: $${total.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MXN`,
    `═══════════════════════════════════════════════════════════`,
    `Calculado en ARK LEDGER (https://ledger.arksystems.site) conforme a la Ley Federal del Trabajo.`
  );
  return lineas.join('\n');
}

function generarContenidoCSV(entrada: EntradaFiniquito, resultado: ResultadoFiniquito): string {
  const BOM = '\uFEFF';
  const esLiquidacion = entrada.tipoBaja === 'liquidacion';
  const total = esLiquidacion ? resultado.totalLiquidacion : resultado.totalFiniquito;
  const filas: string[] = [
    `"ARK LEDGER — Calculadora de Finiquitos y Liquidaciones"`,
    `"Tipo de Cálculo","${esLiquidacion ? 'Liquidación (Despido Injustificado)' : 'Finiquito (Renuncia Voluntaria)'}"`,
    `"Fecha de Ingreso","${entrada.fechaIngreso}"`,
    `"Fecha de Baja","${entrada.fechaBaja}"`,
    `"Días de Antigüedad","${resultado.diasAntiguedad}"`,
    `"Años Exactos","${resultado.aniosExactos}"`,
    `"Salario Diario","${entrada.salarioDiario}"`,
    `"Salario Diario Integrado (SDI)","${entrada.sdi}"`,
    ``,
    `"Concepto","Fórmula","Días","Fundamento","Importe"`,
  ];
  for (const c of resultado.desglose) {
    const imp = c.deshabilitado ? '0.00' : c.importe.toFixed(2);
    const d = c.dias !== undefined ? c.dias.toString() : '';
    filas.push(
      `"${c.concepto}","${c.formula.replace(/"/g, '""')}","${d}","${c.fundamento}","${imp}"`
    );
  }
  filas.push(
    ``,
    `"TOTAL A PAGAR","","","","${total.toFixed(2)}"`,
    `"Fecha de Generación","${new Date().toISOString()}"`,
    `"Fundamento Legal","Ley Federal del Trabajo (Arts. 50, 76, 79, 80, 87, 162, 486)"`
  );
  return BOM + filas.join('\r\n');
}
