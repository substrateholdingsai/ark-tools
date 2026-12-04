import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraFiniquitos } from './CalculadoraFiniquitos';

describe('CalculadoraFiniquitos cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraFiniquitos />);

    expect(screen.getAllByText('$13,424.66').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$5,917.81').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$6,005.48').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$1,501.37').length).toBeGreaterThan(0);
  });
});
