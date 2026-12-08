/**
 * ARK LEDGER — Pruebas de UI de CierreNomina Tanda 7 - Commit C
 * Textos visibles de la pestaña de cruce + lote que faltaban en el rediseño DS.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CierreNomina } from './CierreNomina';

const { ACTIVE_CLIENT, SAVE } = vi.hoisted(() => ({
  ACTIVE_CLIENT: {
    id: 'cli-test-1',
    tipo: 'empresa' as const,
    nombre: 'Inmobiliaria Modelo S.A.',
    rfc: 'IMO120304AB1',
    created_at: '2026-01-01',
    updated_at: '2026-01-01',
  },
  SAVE: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/context/ExpedienteContext', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    useExpediente: () => ({
      activeClient: ACTIVE_CLIENT,
      saveCalculoExpediente: SAVE,
    }),
  };
});

vi.mock('@/context/AuthContext', async (importOriginal) => {
  const actual: any = await importOriginal();
  return {
    ...actual,
    useOptionalAuth: () => null,
  };
});

describe('CierreNomina Tanda 7 — Commit C: cruce y textos visibles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-15T12:00:00-06:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('pestaña de cruce visible con LFT 132 · SAT 27', () => {
    render(<CierreNomina onBack={() => {}} />);
    expect(screen.getAllByText('LFT 132 · SAT 27')).toHaveLength(1);
  });

  it('cruce muestra score, KPIs, alertas y textos visibles', async () => {
    render(<CierreNomina onBack={() => {}} />);

    fireEvent.click(screen.getByText('Cruce Laboral-Fiscal (CFDI vs Checador)'));

    fireEvent.click(screen.getByText('Cargar Demo (CFDI + Checador)'));
    await waitFor(() => {
      expect(screen.getByText(/Auditoría de Jornada/i)).toBeDefined();
    });

    fireEvent.click(screen.getByText('Ejecutar Cruce de Jornada'));
    await waitFor(() => {
      expect(screen.getByText(/Auditoría de Jornada/i)).toBeDefined();
    });

    expect(screen.getAllByText(/35\s*\/\s*100/)).toHaveLength(1);
    expect(screen.getAllByText(/score de consistencia/i)).toHaveLength(1);
    expect(screen.getAllByText('Materialidad LISR & LFT')).toHaveLength(1);
    expect(screen.getAllByText(/riesgo cr[ií]tico/i)).toHaveLength(1);
    expect(screen.getAllByText('4 colaborador(es) con observación')).toHaveLength(1);
    expect(screen.getAllByText('Auditoría cerrada al 15/11/2026')).toHaveLength(1);

    expect(screen.getAllByText('Auditados Totales')).toHaveLength(1);
    expect(screen.getAllByText('colaboradores en el lote')).toHaveLength(1);
    expect(screen.getAllByText('Con Discrepancia')).toHaveLength(1);
    expect(screen.getAllByText('requieren aclaración')).toHaveLength(1);
    expect(screen.getAllByText('22 hrs')).toHaveLength(1);
    expect(screen.getAllByText('registradas en biométrico')).toHaveLength(1);
    expect(screen.getAllByText('24 hrs')).toHaveLength(1);
    expect(screen.getAllByText('Dif: -2 hrs')).toHaveLength(1);

    expect(screen.getAllByText(/1 colaborador\(es\) tienen CFDI de nómina emitido/i)).toHaveLength(
      1
    );
    expect(screen.getAllByText(/laboraron tiempo extraordinario/i)).toHaveLength(1);
    expect(screen.getAllByText(/recibieron pago de horas extras/i)).toHaveLength(1);
    expect(screen.getAllByText(/excedieron el límite semanal de 9 horas extras/i)).toHaveLength(1);
  }, 30000);

  it('lote muestra 3.00% efectiva · general tras procesar con CDMX', async () => {
    render(<CierreNomina onBack={() => {}} />);

    fireEvent.click(screen.getByText('Probar con 5 colaboradores de ejemplo'));
    await waitFor(() => {
      expect(screen.getByText('Colaboradores Listos (5)')).toBeDefined();
    });

    const btnProcesar = screen.getByText('Procesar Cierre y Generar Cédula');
    fireEvent.click(btnProcesar);
    await waitFor(() => {
      expect(screen.getByText('Cierre Procesado & Folio de Integridad Generado')).toBeDefined();
    });

    expect(screen.getAllByText(/3\.00% efectiva · general/i)).toHaveLength(1);
  }, 30000);
});
