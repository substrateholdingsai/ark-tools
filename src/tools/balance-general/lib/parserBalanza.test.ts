import { describe, expect, it } from 'vitest';
import { parseBalanzaFilas } from './parserBalanza';

describe('parseBalanzaFilas - clasificación de rubros', () => {
  it('clasifica correctamente los rubros', () => {
    const casos: Array<[string, string]> = [
      ['Activo Corriente', 'activo_corriente'],
      ['Activo Circulante', 'activo_corriente'],
      ['Activo No Corriente', 'activo_no_corriente'],
      ['Activo No Circulante', 'activo_no_corriente'],
      ['Pasivo Corriente', 'pasivo_corriente'],
      ['Pasivo Circulante', 'pasivo_corriente'],
      ['Pasivo No Corriente', 'pasivo_no_corriente'],
      ['Pasivo a Largo Plazo', 'pasivo_no_corriente'],
      ['Patrimonio', 'patrimonio'],
      ['Capital Contable', 'patrimonio'],
      ['Ingresos', 'otro'],
    ];
    const filas = casos.map(([rubro], i) => ({
      codigo: `R${i + 1}`,
      nombre: rubro,
      rubro,
      montoActual: 100,
    }));
    const { cuentasPlanas } = parseBalanzaFilas(filas);
    expect(cuentasPlanas.map((c) => c.tipo)).toEqual(casos.map((c) => c[1]));
  });
});
