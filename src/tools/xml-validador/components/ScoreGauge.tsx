/**
 * ARK LEDGER — Validador de XMLs CFDI
 * Componente: ScoreGauge — Visualizador de puntaje interno
 */

import React from 'react';

interface ScoreGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score, size = 'md', showLabel = true }) => {
  const getColor = (val: number) => {
    if (val >= 90)
      return { text: 'text-ds-success', border: 'border-ds-success', bg: 'bg-surface' };
    if (val >= 70)
      return { text: 'text-ds-warning', border: 'border-ds-warning', bg: 'bg-surface' };
    return { text: 'text-ds-error', border: 'border-ds-error', bg: 'bg-surface' };
  };

  const colors = getColor(score);

  const dimensionClasses = {
    sm: 'h-10 w-10 text-xs',
    md: 'h-14 w-14 text-base font-bold',
    lg: 'h-20 w-20 text-2xl font-black',
  };

  return (
    <div className="inline-flex items-center gap-3">
      <div
        className={`flex items-center justify-center rounded-full border-2 font-mono tabular-nums ${colors.bg} ${colors.border} ${colors.text} ${dimensionClasses[size]}`}
      >
        <span>{score}%</span>
      </div>
      {showLabel && (
        <div className="flex flex-col">
          <span className="text-xs font-bold text-muted">Evaluación interna</span>
          <span className={`text-xs font-semibold ${colors.text}`}>
            {score >= 90 ? 'Score alto' : score >= 70 ? 'Con observaciones' : 'Revisar resultado'}
          </span>
        </div>
      )}
    </div>
  );
};
