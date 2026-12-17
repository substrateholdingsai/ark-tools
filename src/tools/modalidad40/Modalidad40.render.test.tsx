import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpedienteProvider } from '@/context/ExpedienteContext';
import { Modalidad40 } from './Modalidad40';

describe('Modalidad40 cifras visibles', () => {
  // Cifras del caso por defecto con la cuota 2026 (14.438%); la tasa depende de la fecha.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-17T18:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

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
    expect(screen.getByText(/Cuota 14\.438%/)).toBeInTheDocument();
  });

  it('desde el 1 de enero de 2027 muestra la cuota de 15.528%', () => {
    vi.setSystemTime(new Date('2027-01-01T12:00:00Z'));
    render(
      <ExpedienteProvider>
        <Modalidad40 />
      </ExpedienteProvider>
    );

    expect(screen.getByText(/Cuota 15\.528%/)).toBeInTheDocument();
    expect(screen.getByText('18,636.43')).toBeInTheDocument();
  });
});
