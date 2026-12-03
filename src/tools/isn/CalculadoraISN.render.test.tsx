import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExpedienteProvider } from '@/context/ExpedienteContext';
import { CalculadoraISN } from './CalculadoraISN';

function renderCalculadora() {
  render(
    <ExpedienteProvider>
      <CalculadoraISN />
    </ExpedienteProvider>
  );
}

describe('CalculadoraISN cifras visibles', () => {
  it('muestra las cifras del demo Yucatán', () => {
    renderCalculadora();

    fireEvent.click(screen.getByRole('button', { name: 'Demo YUC 15 emp ($250k)' }));

    expect(screen.getAllByText('$250,000.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$9,375.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('−$1,875.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$7,500.00').length).toBeGreaterThan(0);
  });

  it('muestra base, ISN bruto e ISN neto del estado por defecto', () => {
    renderCalculadora();

    expect(screen.getAllByText('$50,600.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$1,518.00').length).toBeGreaterThan(0);
  });

  it('muestra el ISN neto de Guanajuato con la misma base', () => {
    renderCalculadora();

    const estado = screen.getByRole('option', { name: 'Guanajuato — 2.3%' }).closest('select');
    expect(estado).not.toBeNull();
    fireEvent.change(estado!, { target: { value: 'GTO' } });

    expect(screen.getAllByText('$1,163.80').length).toBeGreaterThan(0);
  });
});
