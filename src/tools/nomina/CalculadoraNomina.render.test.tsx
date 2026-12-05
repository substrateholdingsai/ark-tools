import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraNomina } from './CalculadoraNomina';

describe('CalculadoraNomina cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraNomina />);

    expect(screen.getAllByText('$18,000.00').length).toBeGreaterThan(0);
    expect(screen.getByText('-$1,956.45')).toBeInTheDocument();
    expect(screen.getByText('-$412.46')).toBeInTheDocument();
    expect(screen.getByText('$15,631.09')).toBeInTheDocument();
    expect(screen.getByText(/Total retenciones: \$2,368\.91/)).toBeInTheDocument();
  });
});
