import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuditorCFDIAtipico } from './AuditorCFDIAtipico';

const { EMPTY, LISTAR, OBTENER_CFDIS, OBTENER_METADATA, GUARDAR } = vi.hoisted(() => {
  const empty: never[] = [];
  return {
    EMPTY: empty,
    LISTAR: vi.fn().mockResolvedValue(empty),
    OBTENER_CFDIS: vi.fn().mockResolvedValue(empty),
    OBTENER_METADATA: vi.fn().mockResolvedValue(empty),
    GUARDAR: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock('./lib/indexedDbStorage', () => ({
  listarContribuyentes: LISTAR,
  obtenerCFDIs: OBTENER_CFDIS,
  obtenerMetadata: OBTENER_METADATA,
  guardarContribuyente: GUARDAR,
  guardarLoteCFDI: GUARDAR,
  guardarLoteMetadata: GUARDAR,
}));

afterEach(() => {
  vi.restoreAllMocks();
  expect(EMPTY).toEqual([]);
});

describe('AuditorCFDIAtipico cifras visibles', () => {
  it('fija el caso demo determinista y el detalle mensual', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    render(<AuditorCFDIAtipico />);

    fireEvent.click(screen.getByRole('button', { name: /Cargar Datos Demo SAT/i }));

    await waitFor(() => {
      expect(screen.getByText('$113,970')).toBeVisible();
      expect(screen.getByText('$14,427')).toBeVisible();
      expect(screen.getByText('/ 12 meses')).toBeVisible();
      expect(screen.getByText('1')).toBeVisible();
    });

    const meses = [
      [
        'Enero',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Febrero',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Marzo',
        [
          ['$109,620', 1],
          ['$17,980', 1],
          ['$91,640', 1],
        ],
      ],
      [
        'Abril',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Mayo',
        [
          ['$109,620', 1],
          ['$1,914', 1],
          ['$107,706', 1],
        ],
      ],
      [
        'Junio',
        [
          ['$109,620', 1],
          ['$139,200', 1],
          ['-$29,580', 1],
        ],
      ],
      [
        'Julio',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Agosto',
        [
          ['$161,820', 2],
          ['$0', 1],
        ],
      ],
      [
        'Septiembre',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Octubre',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Noviembre',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
      [
        'Diciembre',
        [
          ['$109,620', 2],
          ['$0', 1],
        ],
      ],
    ] as const;

    for (const [mes, valores] of meses) {
      const card = screen.getByText(mes, { exact: true }).closest('[class*="cursor-pointer"]');
      expect(card).not.toBeNull();
      for (const [valor, count] of valores) {
        expect(within(card as HTMLElement).getAllByText(valor)).toHaveLength(count);
      }
    }
    const febrero = screen
      .getByText('Febrero', { exact: true })
      .closest('[class*="cursor-pointer"]') as HTMLElement;
    expect(
      within(febrero).getByText(
        (_text, element) => element?.textContent?.replace(/\s+/g, ' ').trim() === '1 ($98,600)'
      )
    ).toBeVisible();

    fireEvent.click(screen.getByText('Agosto', { exact: true }));
    expect(
      await screen.findByText('Comprobantes de Agosto (TODOS) (6 comprobantes)')
    ).toBeVisible();
    expect(screen.getByText('Mostrando 6 de 6 registros')).toBeVisible();
    fireEvent.click(screen.getAllByRole('button', { name: 'Cerrar' })[0]!);

    fireEvent.click(screen.getByRole('button', { name: /Matriz de Riesgo 5×5 \(6\)/i }));
    expect(screen.getByText('Matriz de Calor de Riesgo Fiscal (5 × 5)')).toBeVisible();
    const matrizTitulo = screen.getByText('Matriz de Calor de Riesgo Fiscal (5 × 5)');
    const matriz = matrizTitulo.parentElement?.parentElement?.querySelector('.grid.grid-cols-6');
    expect(matriz).not.toBeNull();
    expect(within(matriz as HTMLElement).getAllByText('3')).toHaveLength(1);
    expect(within(matriz as HTMLElement).getAllByText('1')).toHaveLength(1);
    expect(within(matriz as HTMLElement).getAllByText('2')).toHaveLength(1);
    expect(within(matriz as HTMLElement).getAllByText('—')).toHaveLength(22);

    const criterios = [
      'Anomalía en Ley de Benford',
      'Efectivo Superior a $2,000 MXN (Art. 27 LISR)',
      'Sospecha de Fraccionamiento de Efectivo',
      'Timbrado Posterior al Plazo de 72 Horas (Art. 39 RCFF)',
      'CFDI Cancelado en SAT con Registro Local Activo',
      'Operaciones con Empresas Listadas en Art. 69-B (EFOS)',
    ];
    for (const criterio of criterios) {
      expect(screen.getByText(criterio)).toBeVisible();
    }

    fireEvent.click(screen.getByRole('button', { name: /Resumen Ejecutivo & Dictamen/i }));
    expect(screen.getByText('Resumen Ejecutivo & Dictamen Pericial')).toBeVisible();
    expect(screen.getByText('OBSERVACIONES CRÍTICAS DETECTADAS')).toBeVisible();
    expect(screen.getByText('5 hallazgo(s) prioritarios')).toBeVisible();
    expect(screen.getByText('$2,250,516.00')).toBeVisible();
    expect(screen.getAllByText('ATN180620AA1')).toHaveLength(2);
  });
});
