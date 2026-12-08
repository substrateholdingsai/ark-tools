/**
 * ARK LEDGER — Pruebas de UI de CierreNomina Tanda 7 - Commit A
 * Fijación de valores visibles EXACTOS antes del rediseño DS.
 * Este test captura los valores tal como se renderizan en el estado actual
 * y servirá de referencia para verificar que el rediseño no cambie textos/importos.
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

describe('CierreNomina Tanda 7 — Commit A: Valores visibles antes rediseño', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-15T12:00:00-06:00'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renderiza título, badges y controles iniciales', () => {
    render(<CierreNomina onBack={() => {}} />);

    expect(screen.getByText('Cierre de Nómina Masivo')).toBeDefined();
    expect(screen.getByText('BATCH DOF 2026')).toBeDefined();
    expect(screen.getByText('Cargar 5 de Muestra')).toBeDefined();
    expect(screen.getByText('Probar con 5 colaboradores de ejemplo')).toBeDefined();
    expect(screen.getByText('Cruce Laboral-Fiscal (CFDI vs Checador)')).toBeDefined();
  });

  it('carga 5 colaboradores al hacer clic en "Probar con 5 colaboradores de ejemplo"', async () => {
    render(<CierreNomina onBack={() => {}} />);

    fireEvent.click(screen.getByText('Probar con 5 colaboradores de ejemplo'));
    await waitFor(() => {
      expect(screen.getByText('Colaboradores Listos (5)')).toBeDefined();
    });

    const names = [
      'HERNANDEZ GARCIA ROBERTO',
      'LOPEZ MARTINEZ MARIANA',
      'SANCHEZ PEREZ CARLOS EDUARDO',
      'RAMIREZ ORTIZ VALENTINA',
      'GONZALEZ VAZQUEZ ALEJANDRO',
    ];
    names.forEach((name) => {
      expect(screen.getByText(name)).toBeDefined();
    });
  });

  it('muestra totales de percepciones, ISR, IMSS, ISN y neto después de procesar lote', async () => {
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

    // KPIs principales - usar getAllByText por que se repiten en multiples elementos
    expect(screen.getAllByText('$58,355.60').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$8,289.13').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$1,358.99').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$1,750.67').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$10,066.87').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$48,357.48').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3.00%').length).toBeGreaterThan(0);
  });

  it('muestra importes por trabajador en la cedula despues de procesar lote', async () => {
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

    // Abrir cedula para ver montos por trabajador
    const btnCedula = screen.getByText('Ver Cédula Oficial (PDF & Sello)');
    fireEvent.click(btnCedula);
    await waitFor(() => {
      expect(screen.getByText('Papel de Trabajo de Auditoría Laboral & Fiscal')).toBeDefined();
    });

    // HERNANDEZ GARCIA ROBERTO (worker 1) - desde la tabla de la cedula
    expect(screen.getAllByText('$8750.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$925.41').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$194.59').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$7630.00').length).toBeGreaterThan(0);

    // LOPEZ MARTINEZ MARIANA (worker 2)
    expect(screen.getAllByText('$15450.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$2355.95').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$359.64').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$12484.41').length).toBeGreaterThan(0);

    // SANCHEZ PEREZ CARLOS EDUARDO (worker 3)
    expect(screen.getAllByText('$4725.60').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$334.65').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$99.30').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$4291.65').length).toBeGreaterThan(0);

    // RAMIREZ ORTIZ VALENTINA (worker 4)
    expect(screen.getAllByText('$23550.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$4212.87').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$564.82').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$18772.31').length).toBeGreaterThan(0);

    // GONZALEZ VAZQUEZ ALEJANDRO (worker 5)
    expect(screen.getAllByText('$5880.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$460.25').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$140.64').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$5179.11').length).toBeGreaterThan(0);
  });

  it('cambia ISN state a YUC y muestra valores efectivos correctos', async () => {
    render(<CierreNomina onBack={() => {}} />);

    fireEvent.click(screen.getByText('Probar con 5 colaboradores de ejemplo'));
    await waitFor(() => {
      expect(screen.getByText('Colaboradores Listos (5)')).toBeDefined();
    });

    fireEvent.change(screen.getByLabelText('Estado ISN'), { target: { value: 'YUC' } });

    const btnProcesar = screen.getByText('Procesar Cierre y Generar Cédula');
    fireEvent.click(btnProcesar);
    await waitFor(() => {
      expect(screen.getByText('Cierre Procesado & Folio de Integridad Generado')).toBeDefined();
    });

    // Con opcionesIsn, YUC 2026 micro/pequeña aplica 3.0% efectivo (no 3.75%).
    expect(screen.getAllByText('3.00%').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/micro peque/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$1,750\.67/).length).toBeGreaterThan(0);
  });
});
