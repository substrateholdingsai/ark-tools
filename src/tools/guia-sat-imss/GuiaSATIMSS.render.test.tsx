import { fireEvent, render, screen, within } from '@testing-library/react';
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

const TITULOS_PASOS = [
  'Recibes la notificación',
  'Revisa su validez',
  'Clasifica el acto',
  'Analiza y concilia información',
  'Define estrategia',
  'Contesta en tiempo y forma',
  'Da seguimiento',
  'Si no estás de acuerdo',
];

function cajaDeEtiqueta(etiqueta: string): HTMLElement {
  const caja = screen.getByText(etiqueta).closest('div');
  if (!caja) throw new Error(`No se encontró la caja de "${etiqueta}"`);
  return caja as HTMLElement;
}

function contenedorProgresoPorFase(): HTMLElement {
  let elemento: HTMLElement | null = screen.getByText('Progreso por fase');
  while (elemento && !elemento.textContent?.includes('Marcar todo')) {
    elemento = elemento.parentElement;
  }
  if (!elemento) throw new Error('No se encontró el contenedor de "Progreso por fase"');
  return elemento;
}

async function renderGuia() {
  render(<GuiaSATIMSS />);
  await screen.findByText('Despacho: Despacho Prueba');
}

function contarTarjetasDeActos(): number {
  const seccion = screen
    .getByRole('heading', { name: 'Tipos de actos más comunes' })
    .closest('section');
  if (!seccion) throw new Error('No se encontró la sección de tipos de actos');
  return within(seccion as HTMLElement).getAllByRole('article').length;
}

describe('GuiaSATIMSS — render (textos y cifras fijas antes del rediseño)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProgress.mockResolvedValue([]);
    saveStep.mockResolvedValue({});
    localStorage.clear();
  });

  it('render inicial: h1 exacto, 8 botones de paso, contadores 0 / 8 / 0% y textos de los bloques', async () => {
    await renderGuia();

    expect(
      screen.getByRole('heading', { level: 1, name: /Guía interactiva.*SAT \/ IMSS/ })
    ).toBeInTheDocument();

    const botonesDePaso = screen
      .getAllByRole('button')
      .filter((boton) => TITULOS_PASOS.some((titulo) => boton.textContent?.includes(titulo)));
    expect(botonesDePaso).toHaveLength(8);

    TITULOS_PASOS.forEach((titulo) => {
      expect(screen.getByRole('button', { name: new RegExp(titulo) })).toBeInTheDocument();
    });

    expect(within(cajaDeEtiqueta('Tareas')).getByText('0')).toBeInTheDocument();
    expect(within(cajaDeEtiqueta('Pasos')).getByText('8')).toBeInTheDocument();
    expect(within(cajaDeEtiqueta('Avance')).getByText('0%')).toBeInTheDocument();

    expect(screen.getByText('Regla de oro ARK')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Nunca contestes sin clasificar. Contesta exacto, prueba pertinente y conserva acuse.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Plazos clave • no negociables')).toBeInTheDocument();
    expect(screen.getByText('Regla de oro ARK Systems')).toBeInTheDocument();

    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
  });

  it('marcar la primera casilla del paso 1 lleva el avance a 3% y su fase a 25%; Marcar todo a 100% y Reiniciar a 0%', async () => {
    await renderGuia();

    fireEvent.click(screen.getByRole('checkbox', { name: /Captura fecha y hora de notificación/ }));

    expect(within(cajaDeEtiqueta('Tareas')).getByText('1')).toBeInTheDocument();
    expect(within(cajaDeEtiqueta('Avance')).getByText('3%')).toBeInTheDocument();
    expect(within(contenedorProgresoPorFase()).getByText('25%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Marcar todo$/ }));

    expect(within(cajaDeEtiqueta('Tareas')).getByText('40')).toBeInTheDocument();
    expect(within(cajaDeEtiqueta('Avance')).getByText('100%')).toBeInTheDocument();
    expect(within(contenedorProgresoPorFase()).getAllByText('100%')).toHaveLength(8);

    fireEvent.click(screen.getByRole('button', { name: /^Reiniciar$/ }));

    expect(within(cajaDeEtiqueta('Tareas')).getByText('0')).toBeInTheDocument();
    expect(within(cajaDeEtiqueta('Avance')).getByText('0%')).toBeInTheDocument();
    expect(within(contenedorProgresoPorFase()).getAllByText('0%')).toHaveLength(8);
  });

  it('navegación: "Siguiente paso" muestra el paso 2 y el paso 8 de la lista muestra su título', async () => {
    await renderGuia();

    expect(
      screen.getByRole('heading', { level: 2, name: 'Recibes la notificación' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Siguiente paso$/ }));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Revisa su validez' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Si no estás de acuerdo/ }));
    expect(
      screen.getByRole('heading', { level: 2, name: 'Si no estás de acuerdo' })
    ).toBeInTheDocument();
  });

  it('filtros SAT / IMSS / Todos y búsqueda por fundamento muestran el número exacto de tarjetas', async () => {
    await renderGuia();

    expect(contarTarjetasDeActos()).toBe(8);

    fireEvent.click(screen.getByRole('button', { name: /^SAT$/i }));
    expect(contarTarjetasDeActos()).toBe(4);

    fireEvent.click(screen.getByRole('button', { name: /^IMSS$/i }));
    expect(contarTarjetasDeActos()).toBe(4);

    fireEvent.click(screen.getByRole('button', { name: /^todos$/i }));
    expect(contarTarjetasDeActos()).toBe(8);

    fireEvent.change(screen.getByPlaceholderText('Busca paso, fundamento, tipo de acto...'), {
      target: { value: 'CFF Art. 33' },
    });
    expect(contarTarjetasDeActos()).toBe(1);
  });

  it('generador: el select tiene 8 opciones; la segunda abre el dialog con el título del acto y Cerrar borrador lo cierra', async () => {
    await renderGuia();

    const combobox = screen.getByRole('combobox');
    expect(combobox.querySelectorAll('option')).toHaveLength(8);

    fireEvent.change(combobox, { target: { value: 'SAT-RO-02' } });

    const botonesGenerar = screen.getAllByRole('button', { name: /Generar borrador/ });
    expect(botonesGenerar).toHaveLength(2);
    fireEvent.click(botonesGenerar[1]!);

    const dialog = screen.getByRole('dialog', { name: /Borrador de respuesta/ });
    expect(
      within(dialog).getByText(
        'Basado en Paso 1: Recibes la notificación • Req. Obligaciones Omitidas • Progreso 0%'
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar borrador/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
