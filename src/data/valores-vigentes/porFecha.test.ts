import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { CATALOGO_2026 } from './catalogo';
import type { ValorFiscal } from './tipos';

// Commit A (test-first): porFecha.ts aún no existe. Toda esta suite falla
// en origin/main al intentar resolver "./porFecha".
import { SinValorVigenteError, ErrorCatalogoMalFormado, valorVigenteEn } from './porFecha';

describe('valorVigenteEn — selector por fecha', () => {
  const fechasPrueba = ['2026-03-15', '2026-06-30', '2026-12-31'] as const;

  const valoresEsperados: Record<string, unknown> = {
    UMA_DIARIA: 117.31,
    UMA_MENSUAL: 3566.22,
    SMG_GENERAL: 315.04,
    SMG_FRONTERA: 440.87,
    TOPE_SBC_25_UMA: 2932.75,
    TASA_RECARGOS_MORA: 2.07,
  };

  it.each(fechasPrueba)('para %s devuelve los valores oficiales 2026', (fecha) => {
    for (const [concepto, esperado] of Object.entries(valoresEsperados)) {
      expect(valorVigenteEn(concepto, fecha)).toBe(esperado);
    }
  });

  it('para cada otro concepto devuelve el valor de su entrada _2026', () => {
    for (const entrada of CATALOGO_2026) {
      if (!entrada.id.endsWith('_2026')) continue;
      if (typeof entrada.valor !== 'number') continue;
      const concepto = (entrada as ValorFiscal & { concepto: string }).concepto;
      for (const fecha of fechasPrueba) {
        expect(valorVigenteEn(concepto, fecha)).toBe(Number(entrada.valor));
      }
    }
  });

  it('UMA_DIARIA antes de 2026-02-01 lanza SinValorVigenteError con concepto y fecha', () => {
    expect(() => valorVigenteEn('UMA_DIARIA', '2026-01-15')).toThrow(SinValorVigenteError);
    try {
      valorVigenteEn('UMA_DIARIA', '2026-01-15');
    } catch (e) {
      expect(e).toBeInstanceOf(SinValorVigenteError);
      expect((e as SinValorVigenteError).concepto).toBe('UMA_DIARIA');
      expect((e as SinValorVigenteError).fecha).toBe('2026-01-15');
    }
  });

  it('SMG_GENERAL en 2027-03-01 devuelve 315.04 (vigencia.fin es null)', () => {
    // cambia cuando entre SMG 2027 (paso 3)
    expect(valorVigenteEn('SMG_GENERAL', '2027-03-01')).toBe(315.04);
  });

  it('TASA_RECARGOS_MORA en 2027-01-01 devuelve 2.07 (LIF 2027)', () => {
    expect(valorVigenteEn('TASA_RECARGOS_MORA', '2027-01-01')).toBe(2.07);
  });

  it('TASA_RECARGOS_MORA en 2028-01-01 lanza SinValorVigenteError (fin 2027-12-31)', () => {
    expect(() => valorVigenteEn('TASA_RECARGOS_MORA', '2028-01-01')).toThrow(SinValorVigenteError);
  });

  it('CUOTA_MODALIDAD_40 cambia de 14.438 a 15.528 el 2027-01-01', () => {
    expect(valorVigenteEn('CUOTA_MODALIDAD_40', '2026-12-31')).toBe(14.438);
    expect(valorVigenteEn('CUOTA_MODALIDAD_40', '2027-01-01')).toBe(15.528);
  });

  it('concepto inexistente lanza error', () => {
    expect(() => valorVigenteEn('NO_EXISTE_ESTE_CONCEPTO', '2026-06-15')).toThrow(
      SinValorVigenteError
    );
  });

  it('dos entradas del mismo concepto con vigencias traslapasadas lanzan ErrorCatalogoMalFormado', () => {
    const catalogoJuguete: ValorFiscal[] = [
      {
        id: 'JUGUETE_A',
        nombre: 'Juguete A',
        valor: 100,
        unidad: 'MXN',
        vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
        fuente: {
          organismo: 'SAT',
          publicacion: 'DOF 01/01/2026',
          urlDOF: 'https://dof.gob.mx/test',
          referencia: 'Art. 1',
        },
        esProyeccion: false,
        verificadoPor: 'Test — 2026-01-01',
        criticidad: 'ALTA',
        concepto: 'JUGUETE_CONCEPTO',
      },
      {
        id: 'JUGUETE_B',
        nombre: 'Juguete B',
        valor: 200,
        unidad: 'MXN',
        vigencia: { inicio: '2026-06-01', fin: '2026-12-31' },
        fuente: {
          organismo: 'SAT',
          publicacion: 'DOF 01/01/2026',
          urlDOF: 'https://dof.gob.mx/test',
          referencia: 'Art. 2',
        },
        esProyeccion: false,
        verificadoPor: 'Test — 2026-01-01',
        criticidad: 'ALTA',
        concepto: 'JUGUETE_CONCEPTO',
      },
    ];
    expect(() => valorVigenteEn('JUGUETE_CONCEPTO', '2026-07-01', catalogoJuguete)).toThrow(
      ErrorCatalogoMalFormado
    );
  });
});

describe('SinValorVigenteError', () => {
  it('tiene propiedades concepto y fecha', () => {
    const error = new SinValorVigenteError('TEST_CONCEPTO', '2026-01-01');
    expect(error.concepto).toBe('TEST_CONCEPTO');
    expect(error.fecha).toBe('2026-01-01');
    expect(error.message).toContain('TEST_CONCEPTO');
    expect(error.message).toContain('2026-01-01');
  });
});

describe('Guardia de literales — los 4 valores hardcodeados solo están en archivos permitidos', () => {
  const LITERALES = ['315.04', '440.87', '117.31', '2932.75'] as const;

  const ARCHIVOS_PERMITIDOS = new Set([
    'src/App.tsx',
    'src/server/d1Api.expediente.ts',
    'src/server/llmsTxt.ts',
    'src/server/ai/mcpCalculationEnvelope.ts',
    'src/data/catalogo-herramientas.ts',
    'src/data/valores-vigentes/catalogo.ts',
    'src/server/staypuft/staypuftConnector.ts',
    'src/data/demo-onboarding.ts',
    'src/tools/nomina/data/cuotasIMSS.ts',
    'src/tools/cierre-nomina/lib/calcularCierreNomina.ts',
    'src/tools/sbc/CalculadoraSBC.tsx',
    'src/tools/modalidad40/Modalidad40.tsx',
    'src/tools/modalidad40/mensajes.ts',
    'src/tools/modalidad40/components/ComparativaLimitesCard.tsx',
    'src/tools/modalidad40/components/ParametrosModalidad40Card.tsx',
    'src/tools/modalidad40/lib/calcularModalidad40.ts',
    'src/tools/monitor-lfpiorpi/lib/evaluadorActividadesVulnerables.ts',
  ]);

  function walk(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? walk(join(dir, e.name))
        : e.name.endsWith('.ts') || e.name.endsWith('.tsx')
          ? [join(dir, e.name)]
          : []
    );
  }

  it('ningún archivo fuera de la lista permitida contiene los literales', () => {
    const archivosConLiterales = new Set<string>();
    for (const file of walk('src')) {
      const base = basename(file);
      if (/\.test\.(ts|tsx)$/.test(base)) continue;
      const contenido = readFileSync(file, 'utf8');
      if (LITERALES.some((lit) => contenido.includes(lit))) {
        archivosConLiterales.add(file.replace(/\\/g, '/'));
      }
    }

    for (const file of archivosConLiterales) {
      expect(
        ARCHIVOS_PERMITIDOS.has(file),
        `Archivo no permitido contiene literal hardcodeado: ${file}`
      ).toBe(true);
    }
  });
});
