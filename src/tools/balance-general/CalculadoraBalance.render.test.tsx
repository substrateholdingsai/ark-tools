import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CalculadoraBalance } from './CalculadoraBalance';

const CABECERA = 'codigo,nombre,naturaleza,montoActual,montoAnterior,rubro';
const BALANZA_CUADRADA = [
  CABECERA,
  '1121,Caja,Deudora,50000,40000,Activo Corriente',
  '1122,Cuentas por Cobrar,Deudora,50000,30000,Activo Corriente',
  '2101,Proveedores,Acreedora,60000,40000,Pasivo Corriente',
  '3101,Capital Social,Acreedora,40000,30000,Patrimonio',
].join('\n');

function archivoBalanza(contenido: string): File {
  return new File([contenido], 'balanza.csv', { type: 'text/csv' });
}

function filaDe(nombreCuenta: string): HTMLElement {
  return screen.getByText(nombreCuenta).closest('tr') as HTMLElement;
}

describe('CalculadoraBalance cifras visibles', () => {
  it('muestra las cifras del caso por defecto tras cargar la balanza', async () => {
    render(<CalculadoraBalance />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [archivoBalanza(BALANZA_CUADRADA)] } });

    await waitFor(() => {
      expect(screen.getByText('Ecuación Contable')).toBeInTheDocument();
    });

    // Cuadre
    expect(screen.getByText('Activo = Pasivo + Patrimonio')).toBeInTheDocument();
    expect(screen.getByText('CUADRADO')).toBeInTheDocument();
    expect(screen.queryByText('NO CUADRADO')).toBeNull();
    expect(document.body.textContent).toContain('A=$100000.00 · P+P=$100000.00 · Dif=$0.00');
    expect(screen.getAllByText('$100,000.00')).toHaveLength(2);

    // Totales (aparecen en la card de ecuación y en la tabla)
    expect(screen.getAllByText('$60,000.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$40,000.00').length).toBeGreaterThan(0);

    // Filas de la tabla
    expect(screen.getByText('Código')).toBeInTheDocument();
    expect(screen.getByText('Monto BG (Actual)')).toBeInTheDocument();
    expect(screen.getByText('Monto LY (Anterior)')).toBeInTheDocument();
    expect(screen.getByText('AH %')).toBeInTheDocument();
    expect(screen.getByText('AV % (Actual)')).toBeInTheDocument();

    const caja = filaDe('Caja');
    expect(within(caja).getByText('25.00%')).toBeInTheDocument();
    expect(within(caja).getByText('50.00%')).toBeInTheDocument();
    expect(within(caja).getByText('40.00%')).toBeInTheDocument();

    const cuentas = filaDe('Cuentas por Cobrar');
    expect(within(cuentas).getByText('66.67%')).toBeInTheDocument();

    const proveedores = filaDe('Proveedores');
    expect(within(proveedores).getByText('60.00%')).toBeInTheDocument();

    // Variaciones
    expect(within(caja).getByText('10,000.00')).toBeInTheDocument();
    expect(within(cuentas).getByText('20,000.00')).toBeInTheDocument();

    // Composición Patrimonial
    const grafica = screen.getByText('Composición Patrimonial').closest('div') as HTMLElement;
    expect(within(grafica).getByText('Composición Patrimonial')).toBeInTheDocument();
    expect(within(grafica).getByText('Activo Corriente')).toBeInTheDocument();
    expect(within(grafica).getByText('Activo No Corriente')).toBeInTheDocument();
    expect(within(grafica).getAllByText('Patrimonio').length).toBeGreaterThan(0);
    expect(within(grafica).getAllByText('$100,000')).toHaveLength(1);
    expect(within(grafica).getAllByText('$0')).toHaveLength(1);
  });

  it('muestra la barra de Activo No Corriente cuando existe', async () => {
    const BALANZA_CON_NO_CORRIENTE = [
      CABECERA,
      '1121,Caja,Deudora,50000,40000,Activo Corriente',
      '1201,Inmuebles,Deudora,40000,30000,Activo No Corriente',
      '2101,Proveedores,Acreedora,60000,40000,Pasivo Corriente',
      '3101,Capital Social,Acreedora,30000,30000,Patrimonio',
    ].join('\n');

    render(<CalculadoraBalance />);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [archivoBalanza(BALANZA_CON_NO_CORRIENTE)] } });

    await waitFor(() => {
      expect(screen.getByText('Composición Patrimonial')).toBeInTheDocument();
    });

    const grafica = screen.getByText('Composición Patrimonial').closest('div') as HTMLElement;
    expect(within(grafica).getByText('Activo No Corriente')).toBeInTheDocument();
    expect(within(grafica).getByText('$40,000')).toBeInTheDocument();
  });
});
