import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const verify = vi.hoisted(() => vi.fn());

vi.mock('@/lib/apiClient', () => ({
  apiClient: { expedientes: { verify } },
}));

import { VerificacionPublicaModal } from './VerificacionPublicaModal';

describe('VerificacionPublicaModal — sin datos del cliente', () => {
  it('no muestra el título aunque una respuesta vieja lo traiga', async () => {
    const hash = 'a'.repeat(64);
    verify.mockResolvedValue({
      verified: true,
      certificado: {
        input_hash: hash,
        tool_id: 'finiquitos',
        titulo: 'Finiquito Juan Pérez',
        catalog_version: 'DOF-2026',
        created_at: '2026-01-01T00:00:00.000Z',
      },
    });

    render(<VerificacionPublicaModal hash={hash} isOpen onClose={() => {}} />);

    expect(await screen.findByText('finiquitos')).toBeInTheDocument();
    expect(screen.queryByText(/Juan Pérez/)).not.toBeInTheDocument();
  });
});
