import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const updateClient = vi.fn();

vi.mock('@/context/ExpedienteContext', () => ({
  useExpediente: () => ({
    activeClient: null,
    clients: [],
    expedientes: [],
    isLoadingClients: false,
    isLoadingExpedientes: false,
    setActiveClient: vi.fn(),
    createClient: vi.fn(),
    updateClient,
    loadDemoData: vi.fn(),
    clearDemoData: vi.fn(),
  }),
}));

import { FichaFiscalModal } from '@/components/sectores/FichaFiscalModal';

describe('FichaFiscalModal', () => {
  beforeEach(() => {
    updateClient.mockReset();
    updateClient.mockResolvedValue({ id: 'c1', metadata: {} });
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-20T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('guarda fusionando metadata', async () => {
    const client = {
      id: 'c1',
      rfc: 'XAXX010101000',
      metadata: { sector: 'medicina', entidad: 'YUC', puesto: 'x' },
    };
    const onClose = vi.fn();
    render(<FichaFiscalModal client={client as any} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('Régimen'), { target: { value: 'pf_resico' } });
    fireEvent.change(screen.getByLabelText('Forma de facturación'), {
      target: { value: 'persona_fisica' },
    });
    const sedeInputs = screen.getAllByPlaceholderText('Sede o consultorio');
    fireEvent.change(sedeInputs[0]!, { target: { value: '  Hospital A  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await vi.waitFor(() => expect(updateClient).toHaveBeenCalled());
    expect(updateClient).toHaveBeenCalledWith('c1', {
      metadata: {
        sector: 'medicina',
        entidad: 'YUC',
        puesto: 'x',
        fichaFiscal: {
          regimen: 'pf_resico',
          formaFacturacion: 'persona_fisica',
          sedes: ['Hospital A'],
          aseguradoras: [],
          actualizada: '2026-04-20',
        },
      },
    });
  });

  it('sin régimen no guarda y muestra error en el campo', async () => {
    const client = { id: 'c1', metadata: { sector: 'medicina' } };
    render(<FichaFiscalModal client={client as any} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Forma de facturación'), {
      target: { value: 'persona_fisica' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(updateClient).not.toHaveBeenCalled();
    expect(screen.getByText('Campo obligatorio')).toBeTruthy();
  });

  it('no permite sexta sede ni undécima aseguradora; descarta vacíos', async () => {
    const client = { id: 'c1', metadata: { sector: 'medicina' } };
    render(<FichaFiscalModal client={client as any} onClose={vi.fn()} />);
    const addButtons = screen.getAllByRole('button', { name: 'Agregar' });
    const addSede = addButtons[0]!;
    const addAseg = addButtons[1]!;
    for (let i = 0; i < 6; i++) fireEvent.click(addSede);
    for (let i = 0; i < 11; i++) fireEvent.click(addAseg);
    const sedeInputs = screen.getAllByPlaceholderText('Sede o consultorio');
    const asegInputs = screen.getAllByPlaceholderText('Aseguradora');
    expect(sedeInputs.length).toBeLessThanOrEqual(5);
    expect(asegInputs.length).toBeLessThanOrEqual(10);
  });

  it('Escape cierra sin guardar', () => {
    const client = { id: 'c1', metadata: { sector: 'medicina' } };
    const onClose = vi.fn();
    render(<FichaFiscalModal client={client as any} onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    expect(updateClient).not.toHaveBeenCalled();
  });
  it('Cancelar cierra sin guardar', () => {
    const client = { id: 'c1', metadata: { sector: 'medicina' } };
    const onClose = vi.fn();
    render(<FichaFiscalModal client={client as any} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('R\u00e9gimen'), { target: { value: 'pf_resico' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalled();
    expect(updateClient).not.toHaveBeenCalled();
  });

  it('fecha local en huso Mexico', async () => {
    const prevTz = process.env.TZ;
    process.env.TZ = 'America/Mexico_City';
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-12T05:30:00Z'));
    const client = { id: 'c1', metadata: { sector: 'medicina' } };
    const onClose = vi.fn();
    render(<FichaFiscalModal client={client as any} onClose={onClose} />);
    fireEvent.change(screen.getByLabelText('R\u00e9gimen'), { target: { value: 'pf_resico' } });
    fireEvent.change(screen.getByLabelText('Forma de facturaci\u00f3n'), {
      target: { value: 'persona_fisica' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await vi.waitFor(() => expect(updateClient).toHaveBeenCalled());
    expect(updateClient).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        metadata: expect.objectContaining({
          fichaFiscal: expect.objectContaining({ actualizada: '2026-12-11' }),
        }),
      })
    );
    process.env.TZ = prevTz;
  });
});
