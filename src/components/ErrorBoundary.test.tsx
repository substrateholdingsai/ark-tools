import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary';
import { SinValorVigenteError } from '@/data/valores-vigentes/porFecha';

function ProblemChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Simulated crash in component');
  }
  return <div>Componente Funcionando</div>;
}

describe('ErrorBoundary Component', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renderiza a los hijos normalmente cuando no hay errores', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Componente Funcionando')).toBeInTheDocument();
  });

  it('captura el error y renderiza la interfaz institucional de recuperación', () => {
    render(
      <ErrorBoundary toolName="Calculadora Nómina">
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Interrupción en Calculadora Nómina')).toBeInTheDocument();
    expect(screen.getByText(/El sistema aisló una excepción/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated crash in component/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
  });

  it('permite ejecutar la acción de reset al hacer clic en Volver al Catálogo', async () => {
    const handleReset = vi.fn();
    render(
      <ErrorBoundary onReset={handleReset}>
        <ProblemChild shouldThrow={true} />
      </ErrorBoundary>
    );

    const backButton = screen.getByRole('button', { name: /Volver al Catálogo/i });
    await userEvent.click(backButton);

    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  it('detecta falla de chunk dinámico y ofrece actualizar la plataforma', async () => {
    function ChunkFailChild(): JSX.Element {
      throw new Error(
        'Failed to fetch dynamically imported module: https://ledger.arksystems.site/assets/index-BV46_aFI.js'
      );
    }

    const reloadMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { reload: reloadMock },
    });

    render(
      <ErrorBoundary toolName="Cierre de Nómina Masivo">
        <ChunkFailChild />
      </ErrorBoundary>
    );

    expect(screen.getByText('Actualización Disponible')).toBeInTheDocument();
    expect(screen.getByText(/Se ha desplegado una versión actualizada/i)).toBeInTheDocument();
    const updateButton = screen.getByRole('button', { name: /Actualizar Plataforma/i });
    expect(updateButton).toBeInTheDocument();

    await userEvent.click(updateButton);
    expect(reloadMock).toHaveBeenCalledTimes(1);
  });

  it('muestra aviso propio sin traza técnica cuando falta un valor del catálogo', () => {
    function MissingValueChild(): JSX.Element {
      throw new SinValorVigenteError('UMA_DIARIA', '2027-02-01');
    }

    render(
      <ErrorBoundary toolName="SBC">
        <MissingValueChild />
      </ErrorBoundary>
    );

    expect(screen.getByText('Valor oficial no disponible')).toBeInTheDocument();
    expect(
      screen.getByText(/Falta el valor oficial de UMA_DIARIA para 2027-02-01/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/el cálculo vuelve a funcionar en cuanto se cargue el valor publicado/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Detalle técnico/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reintentar/i })).toBeInTheDocument();
  });
});
