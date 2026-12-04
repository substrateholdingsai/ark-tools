import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraRecargos } from './CalculadoraRecargos';

describe('CalculadoraRecargos cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraRecargos />);

    expect(screen.getAllByText('$45,000.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+$567.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$45,567.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+$3,349.17').length).toBeGreaterThan(0);
    expect(screen.getAllByText('48,916.17').length).toBeGreaterThan(0);
  });
});
