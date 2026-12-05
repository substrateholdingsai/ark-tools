import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExpedienteProvider } from '@/context/ExpedienteContext';
import { Modalidad40 } from './Modalidad40';

describe('Modalidad40 cifras visibles', () => {
  it('muestra las cifras del caso por defecto', () => {
    render(
      <ExpedienteProvider>
        <Modalidad40 />
      </ExpedienteProvider>
    );

    expect(screen.getByText('18,636.43')).toBeInTheDocument();
    expect(screen.getByText('$3,367.84')).toBeInTheDocument();
    expect(screen.getByText('$121,242.24')).toBeInTheDocument();
    expect(screen.getByText('+$2,708.56')).toBeInTheDocument();
  });
});
