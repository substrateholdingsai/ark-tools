/**
 * ARK LEDGER — Calculadora Nómina Rápida 2026
 * Cuotas IMSS patrón (empleador) 2026 — TODAS las ramas, sumadas por rama.
 *
 * Fuente: LSS Art. 25, 106, 107, 147, 168, 211, 73
 * Última actualización: Octubre 2026
 *
 * IMPORTANTE: Todas las tasas están en verificación contra DOF/IMSS oficial.
 * Ninguna tasa está hardcodeada: se importan de @/data/valores-vigentes/catalogo.
 *
 * RAMAS INCLUIDAS en totalIMSSPatronal (sin INFONAVIT):
 *  1. Enfermedades y Maternidad — Cuota Fija (Art. 106 I): 20.40% sobre UMA × días
 *  2. Enfermedades y Maternidad — Cuota Adicional (Art. 106 II): 1.10% sobre (SBC − 3 UMA) × días
 *  3. Enfermedades y Maternidad — Prestaciones en Dinero (Art. 107 I): 0.70% sobre SBC × días
 *  4. Gastos Médicos para Pensionados (Art. 25): 1.05% sobre SBC × días
 *  5. Invalidez y Vida (Art. 147): 1.75% sobre SBC × días
 *  6. Guarderías y Prestaciones Sociales (Art. 211): 1.00% sobre SBC × días
 *  7. Retiro (Art. 168): 2.00% sobre SBC × días
 *  8. Cesantía y Vejez (Art. 168, reforma 2020): tabla progresiva del año de la fecha del cálculo
 *     (Transitorio Segundo, DOF 16-dic-2020): 2026 y 2027 cargadas.
 *
 * RAMAS SEPARADAS (fuera de totalIMSSPatronal o con variable propia):
 *  - Riesgos de Trabajo (Art. 73): prima variable, línea aparte, se calcula con primaRiesgo
 *  - INFONAVIT: 5% sobre SBC × días, línea aparte, NO incluida en totalIMSSPatronal
 *
 * Bases:
 *  - sbc: porcentaje × SBC diario × días
 *  - uma: porcentaje × UMA diaria × días
 *  - sbc_excedente: porcentaje × max(0, SBC − 3 UMA) × días
 */

import type { CuotaIMSS, Periodo, ResultadoIMSS } from '../types';
import { CATALOGO_2026 } from '@/data/valores-vigentes/catalogo';
import { hoyMexico, valorVigenteEn } from '@/data/valores-vigentes/porFecha';
import { PERIODOS } from '../data/periodos';

const getValor = (id: string): number => {
  const item = CATALOGO_2026.find((v) => v.id === id);
  if (!item) throw new Error(`Valor no encontrado en catálogo: ${id}`);
  return item.valor as number;
};

/**
 * UMA diaria 2026 (catalogo centralizado).
 */
export const UMA_DIARIA_2026 = getValor('UMA_DIARIA_2026');

/**
 * 3 × UMA diaria (base para el excedente de Enfermedades y Maternidad).
 */
export const TRES_UMAS = UMA_DIARIA_2026 * 3;

export const SALARIO_MINIMO_GENERAL_2026 = 315.04;

/**
 * Tabla progresiva de la cuota PATRÓN de Cesantía en Edad Avanzada y Vejez por año
 * (LSS Art. 168 Fracc. II inciso a), + Transitorio Segundo del Decreto DOF 16-dic-2020,
 * código 5607729: https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020).
 *
 * Columnas, en orden: 1.00 SM; 1.01 SM a 1.50 UMA; 1.51 a 2.00; 2.01 a 2.50; 2.51 a 3.00;
 * 3.01 a 3.50; 3.51 a 4.00; 4.01 UMA en adelante. Cada año sube 1/4 de la distancia
 * entre 2026 y la tasa final de 2030 del Art. 168 (4.202 … 11.875), truncado a 3 decimales.
 * Solo se cargan años verificados; otro año lanza error en lugar de usar una tasa vencida.
 */
export const TABLA_CEAV_PATRONAL: Readonly<Record<number, readonly number[]>> = {
  2026: [3.15, 3.676, 4.851, 5.556, 6.026, 6.361, 6.613, 7.513],
  2027: [3.15, 3.807, 5.276, 6.157, 6.745, 7.164, 7.479, 8.603],
};

/** Límites superiores (en UMA) de las columnas 2 a 7; la 8 es "en adelante". */
const LIMITES_CEAV_UMA = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0] as const;

/**
 * Tasa patrón de Cesantía y Vejez vigente en `fecha` (YYYY-MM-DD; sin fecha, hoy en
 * la Ciudad de México) para un SBC diario. La tasa depende del SBC expresado en UMA
 * (truncado a 2 decimales, como el SUA).
 */
export function tasaCesantiaVejezPatronal(
  sbcDiario: number,
  umaDiaria: number,
  fecha: string = hoyMexico()
): number {
  const anio = Number(fecha.slice(0, 4));
  const fila = TABLA_CEAV_PATRONAL[anio];
  if (!fila) {
    throw new RangeError(
      `Sin tabla de Cesantía y Vejez patrón para ${anio} (fecha ${fecha}); cárguela con su fuente DOF.`
    );
  }
  // Fila especial: SBC hasta 1 salario mínimo.
  if (sbcDiario <= SALARIO_MINIMO_GENERAL_2026) {
    return fila[0]!;
  }
  const ratio = Math.trunc((sbcDiario / umaDiaria) * 100) / 100;
  const i = LIMITES_CEAV_UMA.findIndex((limite) => ratio <= limite);
  return fila[i === -1 ? 7 : i + 1]!;
}

/** Tasa de la tabla 2026. Para calcular use `tasaCesantiaVejezPatronal(sbc, uma, fecha)`. */
export function tasaCesantiaVejez2026(sbcDiario: number, umaDiaria: number): number {
  return tasaCesantiaVejezPatronal(sbcDiario, umaDiaria, '2026-06-30');
}

/**
 * Cuotas IMSS obrero 2026 (lo que se retiene al trabajador).
 * Tasas fijas de la LSS (no cambian por ejercicio):
 *  - Prestaciones en dinero E y M: 0.25% (Art. 107 fracc. II, 25% de la cuota del 1%).
 *  - Excedente de 3 UMA E y M: 0.40% (Art. 106 fracc. II; el 1.10% es del patrón).
 *  - Gastos médicos de pensionados: 0.375% (Art. 25, cuota de 1.5%: patrón 1.05%,
 *    trabajador 0.375%, Estado 0.075%).
 *  - Invalidez y Vida: 0.625% (Art. 147). Cesantía y Vejez: 1.125% (Art. 168 fracc. II).
 */
export const CUOTAS_OBRERO: CuotaIMSS[] = [
  {
    ramo: 'Enfermedades y Maternidad — Prestaciones en dinero',
    fundamento: 'LSS Art. 107 Fracc. II',
    porcentaje: 0.25,
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Enfermedades y Maternidad — Excedente de 3 UMA',
    fundamento: 'LSS Art. 106 Fracc. II',
    porcentaje: 0.4,
    base: 'sbc_excedente',
    monto: 0,
  },
  {
    ramo: 'Enfermedades y Maternidad — Gastos médicos de pensionados',
    fundamento: 'LSS Art. 25',
    porcentaje: 0.375,
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Invalidez y Vida',
    fundamento: 'LSS Art. 147',
    porcentaje: 0.625,
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Cesantía en Edad Avanzada y Vejez',
    fundamento: 'LSS Art. 168 Fracc. II',
    porcentaje: 1.125,
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Guarderías y Prestaciones Sociales',
    fundamento: 'LSS Art. 211',
    porcentaje: 0.0,
    base: 'sbc',
    monto: 0,
  },
];

/**
 * Cuotas IMSS patrón 2026 — todas incluidas en el total patronal (sin INFONAVIT).
 * Las tasas se importan del catálogo canónico de valores vigentes.
 * Son las tasas de 2026 (fijas); para calcular use `cuotasPatronalesVigentes(fecha)`.
 */
export const CUOTAS_PATRONAL: CuotaIMSS[] = [
  {
    ramo: 'Enfermedades y Maternidad — Cuota Fija',
    fundamento: 'LSS Art. 106 Fracc. I',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA_2026'),
    base: 'uma',
    monto: 0,
  },
  {
    ramo: 'Enfermedades y Maternidad — Cuota Adicional',
    fundamento: 'LSS Art. 106 Fracc. II',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL_2026'),
    base: 'sbc_excedente',
    monto: 0,
  },
  {
    ramo: 'Enfermedades y Maternidad — Prestaciones en Dinero',
    fundamento: 'LSS Art. 107 Fracc. I',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO_2026'),
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Gastos Médicos para Pensionados',
    fundamento: 'LSS Art. 25',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS_2026'),
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Invalidez y Vida',
    fundamento: 'LSS Art. 147',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA_2026'),
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Guarderías y Prestaciones Sociales',
    fundamento: 'LSS Art. 211',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_GUARDERIAS_2026'),
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Retiro',
    fundamento: 'LSS Art. 168',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_RETIRO_2026'),
    base: 'sbc',
    monto: 0,
  },
  {
    ramo: 'Cesantía y Vejez (reforma 2020)',
    fundamento: 'LSS Art. 168 — tabla progresiva 2026',
    porcentaje: getValor('CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ_2026'),
    base: 'sbc',
    monto: 0,
  },
];

/** Concepto del catálogo de cada rama de CUOTAS_PATRONAL. */
const CONCEPTO_POR_RAMO: Readonly<Record<string, string>> = {
  'Enfermedades y Maternidad — Cuota Fija': 'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA',
  'Enfermedades y Maternidad — Cuota Adicional':
    'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL',
  'Enfermedades y Maternidad — Prestaciones en Dinero': 'CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO',
  'Gastos Médicos para Pensionados': 'CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS',
  'Invalidez y Vida': 'CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA',
  'Guarderías y Prestaciones Sociales': 'CUOTA_IMSS_PATRONAL_GUARDERIAS',
  Retiro: 'CUOTA_IMSS_PATRONAL_RETIRO',
  'Cesantía y Vejez (reforma 2020)': 'CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ',
};

/**
 * Tasa patronal (porcentaje) de un concepto del catálogo vigente en `fecha`
 * (YYYY-MM-DD; sin fecha, hoy en cada llamada). Lanza SinValorVigenteError si
 * el catálogo no tiene valor para esa fecha.
 */
export function tasaPatronalVigente(concepto: string, fecha?: string): number {
  const valor = valorVigenteEn(concepto, fecha);
  if (typeof valor !== 'number') {
    throw new TypeError(`${concepto} debe ser numérica en el catálogo`);
  }
  return valor;
}

/**
 * Ramas de CUOTAS_PATRONAL con la tasa del catálogo vigente en `fecha`
 * (sin fecha, hoy en cada llamada). La tasa de Cesantía y Vejez que se usa
 * en el cálculo es la de la tabla progresiva (`tasaCesantiaVejezPatronal`).
 */
export function cuotasPatronalesVigentes(fecha?: string): CuotaIMSS[] {
  return CUOTAS_PATRONAL.map((cuota) => {
    const concepto = CONCEPTO_POR_RAMO[cuota.ramo];
    if (!concepto) throw new Error(`Rama IMSS sin concepto de catálogo: ${cuota.ramo}`);
    return { ...cuota, porcentaje: tasaPatronalVigente(concepto, fecha) };
  });
}

/**
 * Calcula el monto de una cuota individual según su base.
 *
 * @param umaDiaria — requerido cuando base === 'uma' (Cuota Fija Art. 106 I)
 */
export function calcularCuota(
  cuota: CuotaIMSS,
  sbcDiario: number,
  dias: number,
  umaDiaria?: number
): number {
  const porcentajeDecimal = cuota.porcentaje / 100;

  switch (cuota.base) {
    case 'sbc': {
      return porcentajeDecimal * sbcDiario * dias;
    }

    case 'uma': {
      return porcentajeDecimal * (umaDiaria ?? sbcDiario) * dias;
    }

    case 'sbc_excedente': {
      const excedenteDiario = Math.max(0, sbcDiario - TRES_UMAS);
      return porcentajeDecimal * excedenteDiario * dias;
    }

    default:
      return 0;
  }
}

// ─────────────────────────────────────────────────────────────────────
// CÁLCULO COMPLETO DEL IMSS PATRÓN
// ─────────────────────────────────────────────────────────────────────

/**
 * Calcula las cuotas IMSS patrón (empleador) para un período.
 * Suma TODAS las ramas de CUOTAS_PATRONAL (sin INFONAVIT).
 *
 * @param primaRiesgo — prima de Riesgos de Trabajo (Art. 73), variable por empresa.
 *   Si se pasa, se agrega como línea aparte incluida en el total.
 * @param fecha — YYYY-MM-DD del periodo; elige la tabla de Cesantía y Vejez del año.
 *   Sin fecha, hoy en la Ciudad de México.
 */
export function calcularIMSSPatronal(
  sbcDiario: number,
  periodo: Periodo,
  primaRiesgo?: number,
  fecha: string = hoyMexico()
): ResultadoIMSS {
  const dias = PERIODOS[periodo].dias;
  const umaDiaria = UMA_DIARIA_2026;
  const cuotasVigentes = cuotasPatronalesVigentes(fecha);

  // Prima de Riesgos de Trabajo: si no se conoce, se usa la prima mínima 0.5% (Clase I).
  const primaRiesgoEfectiva = primaRiesgo != null ? primaRiesgo : 0.5;

  if (sbcDiario <= 0) {
    const cuotasCeros = cuotasVigentes.map((c) => ({ ...c, monto: 0 }));
    cuotasCeros.push({
      ramo: `Riesgos de Trabajo (prima ${primaRiesgoEfectiva}%)`,
      fundamento: 'LSS Art. 73',
      porcentaje: primaRiesgoEfectiva,
      base: 'sbc',
      monto: 0,
    });
    return { cuotas: cuotasCeros, total: 0, sbc: 0, dias };
  }

  // Tasa progresiva Cesantía y Vejez del año de `fecha`, según SBC en UMA.
  const tasaCesantia = tasaCesantiaVejezPatronal(sbcDiario, umaDiaria, fecha);

  const cuotasCalculadas: CuotaIMSS[] = cuotasVigentes.map((cuota) => {
    if (cuota.ramo === 'Cesantía y Vejez (reforma 2020)') {
      const cuotaAjustada: CuotaIMSS = {
        ...cuota,
        fundamento: `LSS Art. 168 — tabla progresiva ${fecha.slice(0, 4)}`,
        porcentaje: tasaCesantia,
        monto: redondear2((tasaCesantia / 100) * sbcDiario * dias),
      };
      return cuotaAjustada;
    }
    return {
      ...cuota,
      monto: redondear2(calcularCuota(cuota, sbcDiario, dias, umaDiaria)),
    };
  });

  // Riesgos de Trabajo: prima variable, línea aparte incluida en el total
  cuotasCalculadas.push({
    ramo: `Riesgos de Trabajo (prima ${primaRiesgoEfectiva}%)`,
    fundamento: 'LSS Art. 73',
    porcentaje: primaRiesgoEfectiva,
    base: 'sbc',
    monto: redondear2((primaRiesgoEfectiva / 100) * sbcDiario * dias),
  });

  const total = redondear2(cuotasCalculadas.reduce((sum, c) => sum + c.monto, 0));

  return {
    cuotas: cuotasCalculadas,
    total,
    sbc: redondear2(sbcDiario),
    dias,
  };
}

/**
 * Calcula la cuota INFONAVIT patrón (5% sobre SBC × días).
 * Línea separada: NO incluida en totalIMSSPatronal.
 *
 * @param fecha — YYYY-MM-DD del periodo; elige la tasa del catálogo. Sin fecha, hoy.
 */
export function calcularInfONAVITPatronal(
  sbcDiario: number,
  dias: number,
  fecha?: string
): {
  monto: number;
  porcentaje: number;
} {
  const porcentaje = tasaPatronalVigente('CUOTA_IMSS_PATRONAL_INFONAVIT', fecha);
  const monto = redondear2((porcentaje / 100) * sbcDiario * dias);
  return { monto, porcentaje };
}

// ─────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────

function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/**
 * Genera una descripción legible de una base de cálculo.
 */
export function describirBase(base: CuotaIMSS['base']): string {
  switch (base) {
    case 'sbc':
      return 'SBC';
    case 'uma':
      return 'UMA';
    case 'sbc_excedente':
      return 'SBC − 3 UMA';
    default:
      return '';
  }
}
