import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ activeClient: null as any }));

const createClient = vi.fn();
const updateClient = vi.fn();

vi.mock('@/context/ExpedienteContext', () => ({
  useExpediente: () => ({
    activeClient: state.activeClient,
    clients: [],
    expedientes: [],
    isLoadingClients: false,
    isLoadingExpedientes: false,
    setActiveClient: vi.fn(),
    createClient,
    updateClient,
    loadDemoData: vi.fn(),
    clearDemoData: vi.fn(),
  }),
}));

vi.mock('@/context/AuthContext', () => ({
  useOptionalAuth: () => ({ tenantName: 'Despacho' }),
}));

import { ExpedienteSelector } from './ExpedienteSelector';

describe('ExpedienteSelector — Giro', () => {
  beforeEach(() => {
    createClient.mockReset();
    updateClient.mockReset();
    createClient.mockResolvedValue({ id: 'new', metadata: {} });
    updateClient.mockResolvedValue({ id: 'c1', metadata: {} });
  });

  it('alta empresa muestra Giro y Entidad; trabajador no', async () => {
    render(<ExpedienteSelector />);
    fireEvent.click(screen.getByText('Nuevo Cliente'));
    // default trabajador -> no Giro
    expect(screen.queryByLabelText('Giro')).toBeNull();
    fireEvent.click(screen.getByText('Empresa'));
    expect(screen.getByLabelText('Giro')).toBeTruthy();
    expect(screen.getByLabelText('Entidad federativa')).toBeTruthy();
    fireEvent.click(screen.getByText('Trabajador'));
    expect(screen.queryByLabelText('Giro')).toBeNull();
  });

  it('alta empresa medicina + Yucatan envia metadata', async () => {
    render(<ExpedienteSelector />);
    fireEvent.click(screen.getByText('Nuevo Cliente'));
    fireEvent.click(screen.getByText('Empresa'));
    fireEvent.change(screen.getByPlaceholderText('Ej. Soluciones Fiscales SA de CV'), {
      target: { value: 'Clinica X' },
    });
    fireEvent.change(screen.getByLabelText('Giro'), { target: { value: 'medicina' } });
    fireEvent.change(screen.getByLabelText('Entidad federativa'), { target: { value: 'YUC' } });
    fireEvent.click(screen.getByText('Crear y Activar Expediente'));
    await vi.waitFor(() => expect(createClient).toHaveBeenCalled());
    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { sector: 'medicina', entidad: 'YUC' } })
    );
  });

  it('alta empresa general + Yucatan envia solo entidad', async () => {
    render(<ExpedienteSelector />);
    fireEvent.click(screen.getByText('Nuevo Cliente'));
    fireEvent.click(screen.getByText('Empresa'));
    fireEvent.change(screen.getByPlaceholderText('Ej. Soluciones Fiscales SA de CV'), {
      target: { value: 'Empresa Y' },
    });
    fireEvent.change(screen.getByLabelText('Entidad federativa'), { target: { value: 'YUC' } });
    fireEvent.click(screen.getByText('Crear y Activar Expediente'));
    await vi.waitFor(() => expect(createClient).toHaveBeenCalled());
    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({ metadata: { entidad: 'YUC' } })
    );
  });

  it('alta empresa general sin entidad no envia metadata', async () => {
    render(<ExpedienteSelector />);
    fireEvent.click(screen.getByText('Nuevo Cliente'));
    fireEvent.click(screen.getByText('Empresa'));
    fireEvent.change(screen.getByPlaceholderText('Ej. Soluciones Fiscales SA de CV'), {
      target: { value: 'Empresa Z' },
    });
    fireEvent.click(screen.getByText('Crear y Activar Expediente'));
    await vi.waitFor(() => expect(createClient).toHaveBeenCalled());
    const arg = createClient.mock.calls[0]![0];
    expect(arg.metadata).toBeUndefined();
  });

  it('cliente activo: cambiar Giro fusiona metadata', async () => {
    state.activeClient = {
      id: 'c1',
      tipo: 'empresa',
      nombre: 'Cliente X',
      rfc: null,
      curp: null,
      nss: null,
      salario_diario: 0,
      salario_diario_integrado: 0,
      fecha_ingreso: null,
      factor_integracion: 1,
      estado: 'activo',
      metadata: { puesto: 'Contador Jr' },
      tenant_id: 'ark',
      user_id: null,
      parent_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    render(<ExpedienteSelector />);
    const select = screen.getByLabelText('Giro');
    fireEvent.change(select, { target: { value: 'medicina' } });
    await vi.waitFor(() => expect(updateClient).toHaveBeenCalled());
    expect(updateClient).toHaveBeenCalledWith('c1', {
      metadata: { puesto: 'Contador Jr', sector: 'medicina' },
    });
    state.activeClient = null;
  });

  it('cliente activo trabajador no muestra Giro', async () => {
    state.activeClient = {
      id: 'c2',
      tipo: 'trabajador',
      nombre: 'Trabajador X',
      rfc: null,
      curp: null,
      nss: null,
      salario_diario: 0,
      salario_diario_integrado: 0,
      fecha_ingreso: null,
      factor_integracion: 1,
      estado: 'activo',
      metadata: null,
      tenant_id: 'ark',
      user_id: null,
      parent_id: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    render(<ExpedienteSelector />);
    expect(screen.queryByLabelText('Giro')).toBeNull();
    state.activeClient = null;
  });
});
