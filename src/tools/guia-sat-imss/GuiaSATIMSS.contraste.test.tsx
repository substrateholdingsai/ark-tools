import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuiaSATIMSS } from './GuiaSATIMSS';

const { getProgress, saveStep } = vi.hoisted(() => ({
  getProgress: vi.fn(),
  saveStep: vi.fn(),
}));

vi.mock('@/hooks', () => ({
  useAuth: () => ({
    tenantId: 'ark',
    userId: 'u1',
    tenantName: 'Despacho Prueba',
  }),
}));

vi.mock('@/lib/apiClient', () => ({
  apiClient: {
    guia: {
      getProgress,
      saveStep,
    },
  },
}));

async function renderGuia() {
  const { container } = render(<GuiaSATIMSS />);
  await screen.findByText('Despacho: Despacho Prueba');
  return container;
}

describe('GuiaSATIMSS — contraste (sistema A)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProgress.mockResolvedValue([]);
    saveStep.mockResolvedValue({});
    localStorage.clear();
  });

  it('los contenedores de "Plazos clave" y "Regla de oro ARK Systems" no tienen bg-navy ni text-white', async () => {
    await renderGuia();

    const plazos = screen.getByTestId('guia-plazos-clave');
    expect(within(plazos).getByText('Plazos clave • no negociables')).toBeInTheDocument();
    expect(plazos).not.toHaveClass('bg-navy');
    expect(plazos).not.toHaveClass('text-white');

    const regla = screen.getByTestId('guia-regla-oro');
    expect(within(regla).getByText('Regla de oro ARK Systems')).toBeInTheDocument();
    expect(regla).not.toHaveClass('bg-navy');
    expect(regla).not.toHaveClass('text-white');
  });

  it('hay exactamente 1 botón con la clase de primario bg-ds-primary', async () => {
    const container = await renderGuia();

    const primarios = Array.from(container.querySelectorAll('button')).filter((boton) =>
      boton.classList.contains('bg-ds-primary')
    );
    expect(primarios).toHaveLength(1);
  });

  it('el filtro activo y el paso activo usan bg-ds-primary-tint (nunca bg-ds-primary) y el paso lleva aria-current="step"', async () => {
    await renderGuia();

    const filtroActivo = screen.getByRole('button', { name: /^todos$/i });
    expect(filtroActivo).toHaveClass('bg-ds-primary-tint');
    expect(filtroActivo).not.toHaveClass('bg-ds-primary');

    const pasoActivo = screen.getByRole('button', { name: /Recibes la notificación/ });
    expect(pasoActivo).toHaveClass('bg-ds-primary-tint');
    expect(pasoActivo).not.toHaveClass('bg-ds-primary');
    expect(pasoActivo).toHaveAttribute('aria-current', 'step');
  });
});
