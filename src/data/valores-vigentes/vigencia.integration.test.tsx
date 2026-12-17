import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AlertasVigencia } from './AlertasVigencia';
import { CATALOGO_2026 } from './catalogo';
import { evaluarLote, evaluarVigencia } from './vigencia';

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
    // UMA.diaria2026 vence 2027-01-31 y no hay UMA 2027 cargada: debe salir vencida.
    expect(screen.getByText(/UMA Diaria 2026/)).toBeInTheDocument();
    const lote = evaluarLote(CATALOGO_2026, { fechaReferencia: hoy, diasAlerta: 60 });
    const alertadas = new Set(
      [...lote.criticos, ...lote.vencidos, ...lote.proximosAVencer, ...lote.provisionales].map(
        (v) => v.id
      )
    );
    expect(screen.getAllByText(/Venció hace/)).toHaveLength(lote.vencidos.length);
    expect(screen.getAllByRole('link', { name: /Ver DOF/i })).toHaveLength(alertadas.size);
  });

  it('en 2026-11-15 no alerta valores cuyo reemplazo 2027 ya está cargado', () => {
    const hoy = new Date('2026-11-15T12:00:00Z');
    renderWithTime(hoy);
    // Tarifa ISR, recargos y Modalidad 40 2026 vencen el 31-dic, pero ya tienen entrada 2027.
    expect(screen.queryByText(/Tarifa ISR Mensual 2026/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tasa Mensual de Recargos por Mora/)).not.toBeInTheDocument();
    const lote = evaluarLote(CATALOGO_2026, { fechaReferencia: hoy, diasAlerta: 60 });
    expect(screen.queryAllByText(/Vence en/)).toHaveLength(lote.proximosAVencer.length);
  });

  it('en 2027-02-01 muestra UMA y tope SBC vencidos y la tarifa ISR 2027 como provisional', () => {
    renderWithTime(new Date('2027-02-01T12:00:00Z'));
    expect(screen.getByText(/UMA Diaria 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Tope Máximo SBC/)).toBeInTheDocument();
    expect(screen.getByText(/Tarifa ISR Mensual 2027 — PROVISIONAL/)).toBeInTheDocument();
    expect(screen.queryByText(/Tarifa ISR Mensual 2026/)).not.toBeInTheDocument();
    const links = screen.getAllByRole('link', { name: /Ver DOF/i });
    expect(links.length).toBeGreaterThanOrEqual(3);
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
});
