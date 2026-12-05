import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MonitorLFPIORPI } from './MonitorLFPIORPI';

const { ACTIVE_CLIENT, SAVE } = vi.hoisted(() => ({
  ACTIVE_CLIENT: {
    id: 'cli-test-1',
    tenant_id: 'ten-test',
    nombre: 'Inmobiliaria Modelo S.A.',
    tipo: 'empresa' as const,
    rfc: 'IMO120304AB1',
    created_at: '2026-01-01',
    updated_at: '2026-01-01',
  },
  SAVE: vi.fn().mockResolvedValue({
    expediente: {
      id: 'exp-1',
      tenant_id: 'ten-test',
      client_id: 'cli-test-1',
      tool_id: 'monitor-lfpiorpi',
      titulo: 'Auditoría Antilavado LFPIORPI',
      input_hash: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2',
      catalog_version: 'DOF 2026',
      inputs: {},
      outputs: {},
      created_at: '2026-04-01',
    },
  }),
}));

vi.mock('@/context/ExpedienteContext', () => ({
  useExpediente: () => ({
    activeClient: ACTIVE_CLIENT,
    saveCalculoExpediente: SAVE,
  }),
}));

vi.mock('@/context/AuthContext', () => ({
  useOptionalAuth: () => ({
    tenantName: 'Despacho Demo',
  }),
}));

describe('MonitorLFPIORPI cifras visibles', () => {
  it('muestra el resultado de la plantilla de ejemplo de cobranza', async () => {
    render(<MonitorLFPIORPI />);

    fireEvent.click(screen.getByRole('button', { name: /Cargar Muestra 1-Click/i }));

    await waitFor(() => {
      expect(screen.getByText('Resultados del Monitoreo')).toBeVisible();
      expect(screen.getByText('9 pagos agrupados en 4 clientes')).toBeVisible();
    });

    expect(screen.getByText('$1,085,000')).toBeVisible();
    expect(screen.getAllByText('2')).toHaveLength(1);
    expect(screen.getAllByText('1')).toHaveLength(2);
    expect(screen.getAllByText('4')).toHaveLength(1);
    expect(screen.getAllByText('9 pagos evaluados')).toHaveLength(1);

    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(5);
    expect(within(table).getByText('LOGI771020TL4')).toBeVisible();
    expect(within(table).getByText('$420,000.00')).toBeVisible();
    expect(within(table).getByText('INM-CORP-9801')).toBeVisible();
    expect(within(table).getByText('$390,000.00')).toBeVisible();
    expect(within(table).getByText('GARM850412HR9')).toBeVisible();
    expect(within(table).getByText('$225,000.00')).toBeVisible();
    expect(within(table).getByText('PERE900115LK2')).toBeVisible();
    expect(within(table).getByText('$50,000.00')).toBeVisible();
    expect(within(table).getAllByText('AVISO UIF')).toHaveLength(2);
    expect(within(table).getAllByText('IDENTIFICACIÓN')).toHaveLength(1);
    expect(within(table).getAllByText('POR DEBAJO')).toHaveLength(1);
    expect(within(table).getAllByText('100%')).toHaveLength(2);
    expect(within(table).getAllByText('59.8%')).toHaveLength(1);
    expect(within(table).getAllByText('13.3%')).toHaveLength(1);
  });
});
