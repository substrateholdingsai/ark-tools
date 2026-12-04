import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExpedienteProvider } from '@/context/ExpedienteContext';
import { CalculadoraISN } from './CalculadoraISN';

function renderCalculadora() {
  return render(
    <ExpedienteProvider>
      <CalculadoraISN />
    </ExpedienteProvider>
  );
}

function cambiarEstado(id: string) {
  fireEvent.change(screen.getByLabelText('Estado'), { target: { value: id } });
}

describe('CalculadoraISN diseño condicional', () => {
  it('no muestra la tarjeta ni el estímulo de Yucatán en Guanajuato', () => {
    renderCalculadora();

    cambiarEstado('GTO');

    expect(
      screen.queryByRole('heading', { name: '2. Ejercicio, Plantilla y Estímulos Fiscales' })
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Estímulo Decreto 147/2025 (−0.75%)')).not.toBeInTheDocument();
  });

  it('muestra la tarjeta y el estímulo de Yucatán en Yucatán', () => {
    renderCalculadora();

    fireEvent.click(screen.getByRole('button', { name: 'Demo YUC 15 emp ($250k)' }));

    expect(
      screen.getByRole('heading', { name: '2. Ejercicio, Plantilla y Estímulos Fiscales' })
    ).toBeInTheDocument();
    expect(screen.getByText('Estímulo Decreto 147/2025 (−0.75%)')).toBeInTheDocument();
  });

  it('muestra el aviso de gobierno estatal solo en Yucatán', () => {
    const aviso =
      'Estímulo no confirmado para gobierno estatal: Se aplica la tasa bruta del 4.75% (3.75% + 1% Art. 24) sin descuento del Decreto 147/2025 hasta confirmación de la AAFY.';
    const coincideConAviso = (_: string, element: Element | null) =>
      element?.tagName === 'SPAN' && element.textContent === aviso;

    renderCalculadora();
    fireEvent.click(screen.getByRole('button', { name: 'Demo YUC 15 emp ($250k)' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Empleado de gobierno estatal/ }));

    expect(screen.getByText(coincideConAviso)).toBeInTheDocument();

    cambiarEstado('GTO');
    expect(screen.queryByText(coincideConAviso)).not.toBeInTheDocument();
  });

  it('muestra el alert y deshabilita descargas con base cero', () => {
    renderCalculadora();

    const count = screen.getAllByLabelText(/Monto gravado/).length;
    for (let index = 0; index < count; index += 1) {
      fireEvent.change(screen.getAllByLabelText(/Monto gravado/)[index]!, {
        target: { value: '0' },
      });
    }

    expect(
      screen.getAllByLabelText(/Monto gravado/).map((input) => (input as HTMLInputElement).value)
    ).toEqual(['', '', '', '']);
    expect(screen.getByRole('alert')).toHaveTextContent('Captura una base gravable mayor a cero.');
    expect(screen.getByRole('button', { name: 'Descargar Excel (CSV)' })).toBeDisabled();
  });

  it('escribir en el campo de base no cambia el neto ni los montos de la tabla', () => {
    renderCalculadora();

    const netoInicial = screen.getAllByText('$1,518.00');
    const montosIniciales = screen
      .getAllByLabelText(/Monto gravado/)
      .map((input) => (input as HTMLInputElement).value);

    fireEvent.change(screen.getByLabelText('Importe gravado para ISN'), {
      target: { value: '999999' },
    });

    expect(screen.getAllByText('$1,518.00').length).toBe(netoInicial.length);
    expect(
      screen.getAllByLabelText(/Monto gravado/).map((input) => (input as HTMLInputElement).value)
    ).toEqual(montosIniciales);
  });

  it('elimina avisos YUC al cambiar de Yucatán a Jalisco y conserva el neto', () => {
    const desdeYuc = renderCalculadora();
    fireEvent.click(screen.getByRole('button', { name: 'Demo YUC 15 emp ($250k)' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Empleado de gobierno estatal/ }));
    cambiarEstado('JAL');

    expect(screen.queryByRole('button', { name: /Cédula AAFY/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Estímulo no confirmado/i)).not.toBeInTheDocument();
    const netoDesdeYuc = screen.getAllByText('$5,000.00').length;
    desdeYuc.unmount();

    renderCalculadora();
    fireEvent.click(screen.getByRole('button', { name: 'Demo YUC 15 emp ($250k)' }));
    cambiarEstado('JAL');

    expect(screen.getAllByText('$5,000.00').length).toBe(netoDesdeYuc);
  });
});
