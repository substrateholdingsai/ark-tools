/**
 * Prueba de caracterización del exportador a Excel (orden v104, B1).
 * Fija hojas, encabezados y algunas celdas para que un cambio de versión de
 * SheetJS (xlsx) no altere el libro sin que se note.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as XLSX from 'xlsx';
import { exportarAuditoriaExcel } from './exportarAuditoriaExcel';
import {
  calcularMallaMensual,
  conciliarConMetadata,
  evaluarCriteriosForense,
  CRITERIOS_DEFAULT,
} from './motorForense';
import { generarDatosDemostracion } from './generadorDemo';

const capturas = vi.hoisted(() => ({ libros: [] as unknown[], nombres: [] as string[] }));

vi.mock('xlsx', async (importOriginal) => {
  const real = await importOriginal<typeof import('xlsx')>();
  return {
    ...real,
    writeFile: (wb: unknown, nombre: string) => {
      capturas.libros.push(wb);
      capturas.nombres.push(nombre);
    },
  };
});

function encabezados(ws: XLSX.WorkSheet): string[] {
  const filas = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1 });
  return (filas[0] ?? []).map(String);
}

describe('exportarAuditoriaExcel (caracterización SheetJS)', () => {
  beforeEach(() => {
    capturas.libros.length = 0;
    capturas.nombres.length = 0;
  });

  it('arma 4 hojas con sus encabezados y celdas, y el libro sobrevive ida y vuelta', () => {
    const demo = generarDatosDemostracion(2026);
    const { malla } = calcularMallaMensual(demo.cfdis, 2026);
    const conciliacion = conciliarConMetadata(demo.cfdis, demo.metadata);
    const hallazgos = evaluarCriteriosForense(demo.cfdis, demo.metadata, CRITERIOS_DEFAULT, 2026);

    exportarAuditoriaExcel({
      contribuyente: demo.contribuyente,
      malla,
      hallazgos,
      conciliacion,
      cfdis: demo.cfdis,
      ejercicio: 2026,
    });

    expect(capturas.nombres).toEqual(['Auditoria_CFDI_Atipicos_ATN180620AA1_2026.xlsx']);

    // Ida y vuelta por el formato binario, como lo haría Excel.
    const bytes = XLSX.write(capturas.libros[0] as XLSX.WorkBook, {
      type: 'array',
      bookType: 'xlsx',
    }) as ArrayBuffer;
    const wb = XLSX.read(bytes, { type: 'array' });

    expect(wb.SheetNames).toEqual([
      'Malla Mensual',
      'Matriz de Riesgo',
      'Conciliación SAT',
      'Detalle CFDI',
    ]);

    const wsMalla = wb.Sheets['Malla Mensual']!;
    expect(encabezados(wsMalla)).toEqual([
      'Mes',
      'Emitidos (Comprobantes)',
      'Emitidos (Monto MXN)',
      'Emitidos Cancelados (SAT)',
      'Recibidos (Comprobantes)',
      'Recibidos (Monto MXN)',
      'Recibidos Cancelados (SAT)',
      'Flujo Neto (Emitido - Recibido)',
      'Puntaje Z (Volatilidad)',
      '¿Mes Atípico?',
    ]);
    const filasMalla = XLSX.utils.sheet_to_json<Record<string, unknown>>(wsMalla);
    expect(filasMalla).toHaveLength(12);
    expect(filasMalla[0]?.['Mes']).toBe(malla[0]?.nombreMes);
    expect(filasMalla[0]?.['Emitidos (Monto MXN)']).toBe(malla[0]?.emitidos.importe);

    const filasConcil = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets['Conciliación SAT']!
    );
    expect(filasConcil[0]).toEqual({
      Indicador: 'Total Comprobantes XML Cargados',
      Valor: conciliacion.totalXML,
    });

    const filasCfdi = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Detalle CFDI']!);
    expect(filasCfdi).toHaveLength(demo.cfdis.length);
    expect(filasCfdi[0]?.['UUID']).toBe(demo.cfdis[0]?.uuid);
    expect(filasCfdi[0]?.['Total MXN']).toBe(demo.cfdis[0]?.total);

    const filasHallazgos = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets['Matriz de Riesgo']!
    );
    expect(filasHallazgos).toHaveLength(hallazgos.length);
  });
});
