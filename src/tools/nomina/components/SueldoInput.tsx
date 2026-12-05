/**
 * ARK LEDGER — Calculadora Nómina Rápida 2026
 * SueldoInput
 *
 * Entrada de sueldo bruto del período, días trabajados y SBC estimado.
 * Incluye presets rápidos según el período seleccionado.
 */

import React from 'react';
import { Card, SegmentedControl } from '@/components/ds';
import { PRESETS_SUELDO } from '../data/defaults';
import { PERIODOS } from '../data/periodos';
import type { ParametrosNomina } from '../types';

interface SueldoInputProps {
  parametros: ParametrosNomina;
  onChange: <K extends keyof ParametrosNomina>(campo: K, valor: ParametrosNomina[K]) => void;
}

export function SueldoInput({ parametros, onChange }: SueldoInputProps) {
  const infoPeriodo = PERIODOS[parametros.periodo];

  // Presets adaptados al período actual
  const calcularPresetPeriodo = (valorMensual: number) => {
    switch (parametros.periodo) {
      case 'diario':
        return Math.round((valorMensual / 30) * 100) / 100;
      case 'semanal':
        return Math.round(((valorMensual * 12) / 52) * 100) / 100;
      case 'quincenal':
        return Math.round((valorMensual / 2) * 100) / 100;
      case 'mensual':
      default:
        return valorMensual;
    }
  };

  const handlePresetClick = (valorMensual: number) => {
    const nuevoSueldo = calcularPresetPeriodo(valorMensual);
    onChange('sueldoBruto', nuevoSueldo);

    // Ajustar SBC estimado correspondiente:
    // Salario diario = nuevoSueldo / diasPeriodo * factor integración 1.0493
    const salarioDiario = nuevoSueldo / infoPeriodo.dias;
    const nuevoSBC = Math.round(salarioDiario * 1.0493 * 100) / 100;
    onChange('sbcDiario', nuevoSBC);
  };

  const handleSueldoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value) || 0;
    onChange('sueldoBruto', val);

    // Auto-actualizar SBC estimado proporcional
    const salarioDiario = val / infoPeriodo.dias;
    const nuevoSBC = Math.round(salarioDiario * 1.0493 * 100) / 100;
    onChange('sbcDiario', nuevoSBC);
  };

  return (
    <Card>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-sans text-base font-semibold text-ink">
            2. Percepciones del período
          </h2>
          <span className="font-sans text-xs capitalize text-muted">{parametros.periodo}</span>
        </div>

        {/* Input Sueldo Bruto */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="sueldo-bruto" className="font-sans text-sm font-medium text-ink">
              Sueldo Bruto ({infoPeriodo.label})
            </label>
            <span className="rounded-md bg-ds-canvas px-2 py-0.5 font-sans text-xs text-muted">
              Base gravable
            </span>
          </div>

          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
              $
            </span>
            <input
              id="sueldo-bruto"
              type="number"
              min="0"
              step="100"
              value={parametros.sueldoBruto || ''}
              onChange={handleSueldoChange}
              className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-8 pr-4 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
              placeholder="0.00"
            />
          </div>

          {/* Presets rápidos */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-muted">Presets:</span>
            <SegmentedControl
              label="Presets"
              className="flex flex-wrap gap-2"
              value={
                PRESETS_SUELDO.find(
                  (preset) =>
                    Math.abs(parametros.sueldoBruto - calcularPresetPeriodo(preset.valor)) < 1
                )?.valor.toString() ?? ''
              }
              onChange={(valor) => handlePresetClick(Number(valor))}
              options={PRESETS_SUELDO.map((preset) => ({
                value: preset.valor.toString(),
                label: `${preset.label} ($${calcularPresetPeriodo(preset.valor).toLocaleString('es-MX')})`,
              }))}
            />
          </div>
        </div>

        {/* Días trabajados y SBC estimado en 2 columnas */}
        <div className="grid grid-cols-1 gap-4 border-t border-line pt-2 sm:grid-cols-2">
          {/* Días trabajados */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="dias-trabajados" className="font-sans text-sm font-medium text-ink">
                Días Trabajados
              </label>
              <span className="font-sans text-xs text-muted">de {parametros.diasPeriodo}d</span>
            </div>
            <input
              id="dias-trabajados"
              type="number"
              min="0"
              max={parametros.diasPeriodo}
              value={parametros.diasTrabajados}
              onChange={(e) =>
                onChange(
                  'diasTrabajados',
                  Math.min(parametros.diasPeriodo, Math.max(0, parseFloat(e.target.value) || 0))
                )
              }
              className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 py-2 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
            />
          </div>

          {/* Salario Base de Cotización (SBC) */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sbc-diario" className="font-sans text-sm font-medium text-ink">
                SBC Diario (IMSS)
              </label>
              <span className="font-sans text-xs text-muted">Factor ~1.05</span>
            </div>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                $
              </span>
              <input
                id="sbc-diario"
                type="number"
                min="0"
                step="10"
                value={parametros.sbcDiario || ''}
                onChange={(e) => onChange('sbcDiario', parseFloat(e.target.value) || 0)}
                className="min-h-10 w-full rounded-md border border-ds-border-input bg-surface py-2 pl-7 pr-3 font-sans text-sm text-ink focus:border-ds-primary focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
