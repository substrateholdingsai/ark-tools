import type { ReactNode } from 'react';
import { Card, TotalBlock } from '@/components/ds';
import { cn } from '@/lib/cn';
import type { DesgloseConcepto, ResultadoFiniquito } from '../types';

interface Props {
  resultado: ResultadoFiniquito;
}

export function DesgloseConceptosTable({ resultado }: Props) {
  const { desglose, totalFiniquito, totalLiquidacion } = resultado;
  const esLiquidacion = totalLiquidacion > totalFiniquito;
  const totalMostrado = esLiquidacion ? totalLiquidacion : totalFiniquito;
  return (
    <Card>
      <h2 className="font-sans text-xl font-semibold text-ink">Desglose de Conceptos</h2>
      <p className="mt-1 font-sans text-sm text-muted">
        {desglose.length} conceptos calculados conforme a la Ley Federal del Trabajo.
      </p>
      <div className="mt-4 hidden md:block">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-ds-hairline">
              <Th className="w-[22%]">Concepto</Th>
              <Th className="w-[34%]">Fórmula</Th>
              <Th align="right" className="w-[8%]">
                Días
              </Th>
              <Th className="w-[18%]">Fundamento</Th>
              <Th align="right" className="w-[18%]">
                Importe
              </Th>
            </tr>
          </thead>
          <tbody>
            {desglose.map((concepto, index) => (
              <FilaConcepto key={index} concepto={concepto} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-col gap-3 md:hidden">
        {desglose.map((concepto, index) => (
          <FilaConceptoMobile key={index} concepto={concepto} />
        ))}
      </div>
      <TotalBlock
        label={esLiquidacion ? 'Total Liquidación' : 'Total Finiquito'}
        value={`$${money(totalMostrado)}`}
      />
    </Card>
  );
}

export const DesgloseFiniquitoTable = DesgloseConceptosTable;

function Th({
  children,
  align = 'left',
  className,
}: {
  children: ReactNode;
  align?: 'left' | 'right';
  className?: string;
}) {
  return (
    <th
      className={cn(
        'pb-3 font-sans text-xs font-medium text-muted',
        align === 'right' ? 'text-right' : 'text-left',
        className
      )}
    >
      {children}
    </th>
  );
}

function FilaConcepto({ concepto }: { concepto: DesgloseConcepto }) {
  return (
    <tr className={cn('border-b border-ds-hairline', concepto.deshabilitado && 'opacity-50')}>
      <td className="py-4 pr-4 align-top font-sans text-sm font-semibold text-ink">
        {concepto.concepto}
      </td>
      <td className="py-4 pr-4 align-top font-sans text-xs text-muted">{concepto.formula}</td>
      <td className="py-4 pr-4 text-right align-top font-sans text-sm tabular-nums text-ink">
        {concepto.dias !== undefined && concepto.dias > 0
          ? concepto.dias.toLocaleString('es-MX', { maximumFractionDigits: 2 })
          : '—'}
      </td>
      <td className="py-4 pr-4 align-top">
        <span className="rounded-md border border-ds-hairline bg-ds-canvas px-2 py-1 font-sans text-xs font-medium">
          {concepto.fundamento}
        </span>
      </td>
      <td className="py-4 text-right align-top font-sans text-sm font-semibold tabular-nums text-ink">
        {concepto.deshabilitado || concepto.importe === 0 ? '—' : `$${money(concepto.importe)}`}
      </td>
    </tr>
  );
}

function FilaConceptoMobile({ concepto }: { concepto: DesgloseConcepto }) {
  return (
    <div
      className={cn(
        'rounded-md border border-ds-hairline bg-ds-canvas p-4',
        concepto.deshabilitado && 'opacity-50'
      )}
    >
      <div className="flex justify-between gap-3">
        <strong className="font-sans text-sm text-ink">{concepto.concepto}</strong>
        {!concepto.deshabilitado && concepto.importe > 0 && (
          <span className="font-sans text-sm font-semibold tabular-nums text-ink">
            ${money(concepto.importe)}
          </span>
        )}
      </div>
      <p className="mt-2 font-sans text-xs text-muted">{concepto.formula}</p>
      <div className="mt-2 flex flex-wrap gap-2 font-sans text-xs">
        {concepto.dias !== undefined && concepto.dias > 0 && (
          <span className="rounded-md bg-surface px-2 py-1 tabular-nums">
            {concepto.dias.toLocaleString('es-MX', { maximumFractionDigits: 2 })} días
          </span>
        )}
        <span className="rounded-md bg-surface px-2 py-1">{concepto.fundamento}</span>
      </div>
    </div>
  );
}

function money(value: number) {
  return value.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
