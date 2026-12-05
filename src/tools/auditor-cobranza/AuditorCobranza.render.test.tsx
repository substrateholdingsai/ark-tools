import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AuditorCobranza from './AuditorCobranza';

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

vi.mock('@/hooks', () => ({
  useAuth: () => ({
    tenantId: 'ten-test',
    tenantName: 'Despacho Demo',
  }),
}));

describe('AuditorCobranza cifras visibles', () => {
  it('muestra el dictamen del caso sintético de comparadores y conductas', () => {
    const { container } = render(<AuditorCobranza />);
    const ids = [
      '8.1',
      '8.2',
      '8.3',
      '8.4',
      '8.5',
      '8.6',
      '8.7',
      '8.8',
      '8.9',
      '8.10',
      '8.11',
      '8.12',
    ];
    const estados = ['Coincide', 'Difiere', 'Parcial', 'No verificable'];

    fireEvent.change(screen.getByPlaceholderText('Cliente / Empresa auditada'), {
      target: { value: 'Cliente Prueba' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nombre del revisor'), {
      target: { value: 'Revisor Prueba' },
    });

    ids.forEach((id, index) => {
      const card = container.querySelector(`[data-comparador-id="${id}"]`);
      expect(card).not.toBeNull();
      fireEvent.click(
        within(card as HTMLElement).getByRole('button', { name: estados[index % 4] })
      );
    });
    fireEvent.click(
      screen.getByRole('checkbox', { name: /1\.1 — Usurpación de identidad corporativa/ })
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /2\.1 — Amenaza fuera de proceso/ }));

    expect(screen.getByText('Cliente Prueba')).toBeVisible();
    expect(screen.getByText('Revisor: Revisor Prueba')).toBeVisible();
    expect(screen.getByText('16')).toBeVisible();
    expect(screen.getByText('73 / 450')).toBeVisible();
    expect(screen.getAllByText('CRÍTICO')).toHaveLength(2);
    expect(screen.getByText('8')).toBeVisible();
    expect(screen.getByText('3')).toBeVisible();
    expect(screen.getAllByText('9')).toHaveLength(1);
    expect(screen.getAllByText('2')).toHaveLength(1);
    expect(screen.getByText('11 elementos ordenados por severidad')).toBeVisible();
    expect(screen.getAllByRole('row')).toHaveLength(12);
  });
});
