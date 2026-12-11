import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FichaFiscalCard } from '@/components/sectores/FichaFiscalCard';

describe('FichaFiscalCard', () => {
  it('cliente medicina sin ficha: invitación y botón completar; aviso presente', () => {
    const client = { rfc: 'XAXX010101000', metadata: { sector: 'medicina' } };
    render(<FichaFiscalCard client={client as any} />);
    expect(
      screen.getByText(
        'Contesta estas preguntas una vez y Ledger las usará en las calculadoras del sector.'
      )
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Completa la ficha fiscal' })).toBeTruthy();
    expect(screen.getByText(/Ledger no guarda historial médico/)).toBeTruthy();
  });

  it('cliente con ficha completa: etiquetas legibles, RFC, sedes, aseguradoras, fecha; botón Editar; aviso', () => {
    const client = {
      rfc: null,
      metadata: {
        fichaFiscal: {
          regimen: 'pm_general',
          formaFacturacion: 'sociedad_mercantil',
          sedes: ['Hospital A', 'Consultorio B'],
          aseguradoras: ['Seguros X'],
          actualizada: '2026-03-15',
        },
      },
    };
    render(<FichaFiscalCard client={client as any} />);
    expect(screen.getByText('Persona moral, régimen general')).toBeTruthy();
    expect(screen.getByText('Sociedad mercantil')).toBeTruthy();
    expect(screen.getByText('Sin RFC')).toBeTruthy();
    expect(screen.getByText('Hospital A, Consultorio B')).toBeTruthy();
    expect(screen.getByText('Seguros X')).toBeTruthy();
    expect(screen.getByText('15/03/2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByText(/Ledger no guarda historial médico/)).toBeTruthy();
  });
});
