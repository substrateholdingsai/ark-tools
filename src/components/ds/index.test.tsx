import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Button,
  Card,
  Checkbox,
  Chip,
  DataTile,
  Field,
  MoneyInput,
  Select,
  SummaryRow,
  TotalBlock,
} from './index';

describe('componentes ds', () => {
  it('renderiza Card', () => {
    render(
      <Card title="Tarjeta" step={1}>
        Contenido
      </Card>
    );
    expect(screen.getByRole('heading', { name: '1. Tarjeta' })).toBeInTheDocument();
  });

  it('renderiza Field con error', () => {
    render(
      <Field htmlFor="field" label="Campo" error="Error">
        <input id="field" />
      </Field>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Error');
  });

  it('renderiza MoneyInput', () => {
    render(<MoneyInput aria-label="Importe" value="100" readOnly />);
    expect(screen.getByRole('textbox', { name: 'Importe' })).toBeInTheDocument();
  });

  it('renderiza Select', () => {
    render(
      <Select aria-label="Estado" defaultValue="YUC">
        <option value="YUC">Yucatán</option>
      </Select>
    );
    expect(screen.getByRole('combobox', { name: 'Estado' })).toBeInTheDocument();
  });

  it('renderiza Checkbox', () => {
    render(<Checkbox id="micro" label="Microempresa" />);
    expect(screen.getByRole('checkbox', { name: 'Microempresa' })).toBeInTheDocument();
  });

  it('renderiza Button', () => {
    render(<Button>Guardar</Button>);
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeInTheDocument();
  });

  it('renderiza SummaryRow', () => {
    render(<SummaryRow label="Base" value="$100.00" />);
    expect(screen.getByText('Base')).toBeInTheDocument();
  });

  it('renderiza TotalBlock', () => {
    render(<TotalBlock label="Total" value="$100.00" formula="$100.00 × 1%" />);
    expect(screen.getByText('$100.00')).toBeInTheDocument();
  });

  it('renderiza DataTile', () => {
    render(<DataTile label="Tasa" value="3%" />);
    expect(screen.getByText('3%')).toBeInTheDocument();
  });

  it('renderiza Chip', () => {
    render(<Chip>Vigente</Chip>);
    expect(screen.getByText('Vigente')).toBeInTheDocument();
  });
});
