import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraRecargos } from './CalculadoraRecargos';

describe('CalculadoraRecargos cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraRecargos />);

    expect(screen.getAllByText('$45,000.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+$558.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$45,558.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('+$3,348.51').length).toBeGreaterThan(0);
    expect(screen.getAllByText('48,906.51').length).toBeGreaterThan(0);
  });
});
