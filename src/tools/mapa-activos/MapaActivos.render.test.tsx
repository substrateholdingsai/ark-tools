import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MapaActivos from './MapaActivos';

describe('MapaActivos cifras visibles', () => {
  it('muestra el estado inicial, filtros y expansión', () => {
    render(<MapaActivos />);

    // Estado inicial: 12 conductas
    expect(screen.getByText('12 de 12 conductas')).toBeInTheDocument();

    // Filtro de búsqueda
    const input = screen.getByPlaceholderText(/Buscar conducta, artículo, sanción.../i);
    fireEvent.change(input, { target: { value: 'hackeo' } });
    expect(screen.getByText('1 de 12 conductas')).toBeInTheDocument();
    expect(
      screen.getByText(/Obtener, extraer o transferir activos virtuales sin autorización/i)
    ).toBeInTheDocument();

    // Restablecer búsqueda
    fireEvent.change(input, { target: { value: '' } });
    expect(screen.getByText('12 de 12 conductas')).toBeInTheDocument();

    // Filtro de marco
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0]!, { target: { value: 'Ley Fintech' } });
    expect(screen.getByText('6 de 12 conductas')).toBeInTheDocument();

    // Restablecer marco
    fireEvent.change(selects[0]!, { target: { value: 'TODOS' } });
    expect(screen.getByText('12 de 12 conductas')).toBeInTheDocument();

    // Filtro de gravedad
    fireEvent.change(selects[1]!, { target: { value: 'CRITICA' } });
    expect(screen.getByText('4 de 12 conductas')).toBeInTheDocument();

    // Restablecer gravedad
    fireEvent.change(selects[1]!, { target: { value: 'TODAS' } });

    // Expandir una conducta
    const tituloConducta = screen.getByText(
      'Operar plataforma de activos virtuales sin autorización de la CNBV'
    );
    const card = tituloConducta.closest('button')!;
    expect(screen.queryByText('DETALLE COMPLETO')).not.toBeInTheDocument();
    fireEvent.click(card);
    expect(screen.getByText('DETALLE COMPLETO')).toBeInTheDocument();
  });
});
