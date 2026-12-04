import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraSBC } from './CalculadoraSBC';

describe('CalculadoraSBC cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<CalculadoraSBC />);

    expect(screen.getAllByText('$608.60').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$580.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1.0493').length).toBeGreaterThan(0);
    expect(screen.getByText('3.00 días')).toBeInTheDocument();
    expect(screen.getByText('18.00 días')).toBeInTheDocument();
  });
});
