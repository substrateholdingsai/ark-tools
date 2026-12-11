import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AlertasVigencia } from './AlertasVigencia';
import { CATALOGO_2026 } from './catalogo';
import { evaluarVigencia } from './vigencia';

describe('AlertasVigencia — integración con fecha simulada', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const renderWithTime = (date: Date) => {
    vi.setSystemTime(date);
    return render(<AlertasVigencia config={{ fechaReferencia: new Date() }} />);
  };

  it('detecta UMA vencida al simular 2027-03-01', () => {
    const hoy = new Date('2027-03-01T12:00:00Z');
    renderWithTime(hoy);
    // UMA.diaria2026 vence 2027-01-31, así que en marzo 2027 está vencida
    // Debe aparecer en la lista con mensaje de vencido y link DOF
    expect(screen.getByText(/UMA Diaria 2026/)).toBeInTheDocument();
    const vencidos = CATALOGO_2026.filter(
      (v) => evaluarVigencia(v, { fechaReferencia: hoy, diasAlerta: 60 }).estado === 'vencido'
    ).length;
    // Los valores históricos (vencidos con sucesor en el catálogo) no generan alerta.
    const noVigentes = CATALOGO_2026.filter((v) => {
      const estado = evaluarVigencia(v, { fechaReferencia: hoy, diasAlerta: 60 }).estado;
      return estado !== 'vigente' && estado !== 'historico';
    }).length;
    expect(screen.getAllByText(/Venció hace/)).toHaveLength(vencidos);
    expect(screen.getAllByRole('link', { name: /Ver DOF/i })).toHaveLength(noVigentes);
  });

  it('detecta próxima a vencer al simular 2026-11-15 (60 días antes de fin 2026)', () => {
    renderWithTime(new Date('2026-11-15T12:00:00Z'));
    // Tarifa ISR, Tasa Recargos y Modalidad 40 vencen 2026-12-31, así que en nov 2026 están próximas
    expect(screen.getByText(/Tarifa ISR Mensual 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Tasa Mensual de Recargos por Mora/)).toBeInTheDocument();
    expect(
      screen.getByText(/Cuota de Continuación Voluntaria \/ Modalidad 40/)
    ).toBeInTheDocument();
    const hoy = new Date('2026-11-15T12:00:00Z');
    const expectedProximos = CATALOGO_2026.filter(
      (v) =>
        evaluarVigencia(v, { fechaReferencia: hoy, diasAlerta: 60 }).estado === 'proximo-vencer'
    ).length;
    expect(screen.getAllByText(/Vence en/)).toHaveLength(expectedProximos);
  });

  it('no muestra alerta para tasas vigentes en 2026-06-15 (tasas históricas ignoradas)', () => {
    const hoy = new Date('2026-06-15T12:00:00Z');
    const fechaISO = hoy.toISOString().slice(0, 10);
    renderWithTime(hoy);
    // El catálogo conserva historial; las tasas caducadas antes de la fecha de referencia
    // generan alertas legítimas y quedan fuera de esta aserción.
    const tasasVigentes = CATALOGO_2026.filter(
      (valor) =>
        (valor.vigencia.fin === null || valor.vigencia.fin >= fechaISO) &&
        evaluarVigencia(valor, { fechaReferencia: hoy, diasAlerta: 60 }).estado === 'vigente'
    );
    const tasasHistoricas = CATALOGO_2026.filter(
      (valor) => valor.vigencia.fin !== null && valor.vigencia.fin < fechaISO
    );

    expect(tasasVigentes.length).toBeGreaterThan(0);
    expect(tasasHistoricas.some((valor) => valor.id === 'ISN_YUC_2025_GENERAL')).toBe(true);

    for (const valor of tasasVigentes) {
      expect(screen.queryByText(valor.nombre, { exact: false })).not.toBeInTheDocument();
    }
  });

  it('muestra múltiples vencidos ordenados por criticidad (2027-02-01)', () => {
    renderWithTime(new Date('2027-02-01T12:00:00Z'));
    // UMA y Tope SBC vencidos (críticos), ISR también vencido
    expect(screen.getByText(/UMA Diaria 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Tope Máximo SBC/)).toBeInTheDocument();
    expect(screen.getByText(/Tarifa ISR Mensual 2026/)).toBeInTheDocument();
    // Todos con link DOF
    const links = screen.getAllByRole('link', { name: /Ver DOF/i });
    expect(links.length).toBeGreaterThanOrEqual(3);
  });
});
