import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GeneradorSPEI } from './GeneradorSPEI';

describe('GeneradorSPEI cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<GeneradorSPEI />);

    expect(screen.getByText('$1,500.00')).toBeInTheDocument();
    expect(screen.getByText('-$62.64')).toBeInTheDocument();
    expect(screen.getByText('$1,437.36')).toBeInTheDocument();
  });
});
