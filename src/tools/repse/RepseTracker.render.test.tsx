import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RepseTracker } from './RepseTracker';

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
  SAVE: vi.fn().mockResolvedValue(null),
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

describe('RepseTracker cifras visibles', () => {
  it('muestra el estado inicial con los seis proveedores de ejemplo', () => {
    render(<RepseTracker />);

    const resumenes = screen.getAllByText(/^(6|2|1)$/);
    expect(resumenes).toHaveLength(8);
    expect(screen.getByText('Total Proveedores')).toBeVisible();
    expect(screen.getByText('Activos')).toBeVisible();
    expect(screen.getAllByText('En Renovación')).toHaveLength(3);
    expect(screen.getByText('Suspendidos')).toBeVisible();
    expect(screen.getByText('Vencidos')).toBeVisible();
    expect(screen.getByText('Expiran ≤ 30 días')).toBeVisible();
    expect(screen.getByText('Expiran ≤ 60 días')).toBeVisible();
    expect(screen.getByText('Expiran ≤ 90 días')).toBeVisible();

    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(7);
    expect(within(table).getAllByText('Activo')).toHaveLength(2);
    expect(within(table).getAllByText('En Renovación')).toHaveLength(2);
    expect(within(table).getAllByText('Suspendido')).toHaveLength(1);
    expect(within(table).getAllByText('Vencido')).toHaveLength(1);
    expect(within(table).getAllByText('Bajo')).toHaveLength(2);
    expect(within(table).getAllByText('Alto')).toHaveLength(2);
    expect(within(table).getAllByText('Crítico')).toHaveLength(2);
    expect(within(table).getAllByText('Ejemplo')).toHaveLength(6);
  });
});
