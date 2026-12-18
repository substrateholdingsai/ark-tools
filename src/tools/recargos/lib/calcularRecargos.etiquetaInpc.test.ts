/**
 * Prueba del conector MCP (2026-12-11): con pago en enero 2027 el INPC de
 * diciembre 2026 aún no está publicado; el motor usa el último publicado (Art. 17-A
 * CFF penúltimo párrafo) pero etiquetaba ese valor como "Noviembre 2026".
 * La etiqueta y la clave del numerador deben ser las del índice realmente usado.
 */
import { describe, expect, it } from 'vitest';
import { obtenerFactorActualizacion } from './calcularRecargos';
import { obtenerUltimoInpc } from '@/data/valores-vigentes/catalogo';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

describe('etiqueta del INPC numerador cuando el mes aún no se publica', () => {
  it('periodo y clave corresponden al último INPC publicado, no al mes faltante', () => {
    const ultimo = obtenerUltimoInpc();
    const res = obtenerFactorActualizacion('2026-03-17', '2027-01-15');
    expect(res.notaPublicacion).toBeDefined();
    expect(res.inpcReciente).toBe(ultimo.inpc);
    expect(res.periodoInpcReciente).toBe(`${MESES[ultimo.mes - 1]} ${ultimo.anio}`);
    expect(res.claveInpcReciente).toBe(`${ultimo.anio}-${String(ultimo.mes).padStart(2, '0')}`);
    // La nota sigue diciendo qué mes faltaba.
    expect(res.notaPublicacion).toContain('Diciembre 2026');
  });
});
