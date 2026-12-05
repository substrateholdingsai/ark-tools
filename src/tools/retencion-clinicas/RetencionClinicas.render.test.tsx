import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RetencionClinicas } from './RetencionClinicas';

describe('RetencionClinicas cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(<RetencionClinicas />);

    expect(screen.getByText('$10,000.00')).toBeInTheDocument();
    expect(screen.getByText('−$200.00')).toBeInTheDocument();
    expect(screen.getByText('$300.00')).toBeInTheDocument();
    expect(screen.getByText('$9,800.00')).toBeInTheDocument();
  });
});
