import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraResico } from './CalculadoraResico';

describe('CalculadoraResico cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraResico />);

    expect(screen.getAllByText('TASA ISR 1.5%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$350.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$6,600.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('6,950.00').length).toBeGreaterThan(0);
    expect(screen.getByText(/Acumulado: \$185,000\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Disponible: \$3,315,000\.00/)).toBeInTheDocument();
  });

  it('conserva las cifras al cargar el caso demo', () => {
    render(<CalculadoraResico />);

    fireEvent.click(screen.getByRole('button', { name: 'Probar con caso demo' }));

    expect(screen.getAllByText('TASA ISR 1.5%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$350.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$6,600.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('6,950.00').length).toBeGreaterThan(0);
  });
});
