/**
 * ARK LEDGER — Herramientas MCP seguras (cálculo puro o consulta de catálogo estático).
 *
 * Estas herramientas NO reciben env, tenantId ni base de datos. No llaman a fetch ni
 * escriben nada. Son funciones puras sobre sus argumentos.
 */

import type { AiToolFunction } from './ai/types';
import { calcularComisionClip } from '../tools/spei/lib/clipClient';
import type { ComisionClip } from '../tools/spei/types';
import {
  wrapCalcComisionClip,
  wrapConsultaGuiaSatImss,
  wrapConsultaMapaActivos,
} from './ai/mcpCalculationEnvelope';
import { GUIA_PASOS, ACTOS_SAT, ACTOS_IMSS, PLAZOS_CLAVE, NOTAS_PLAZOS } from '../data/actos';
import {
  CONDUCTAS_AV,
  AUTORIDADES_AV,
  TIMELINE_REGULATORIO_AV,
  UMBRALES_REPORTE_AV,
  FRONTERA_LEGAL_AV,
  AVISO_LEGAL_AV,
  FUENTES_AV,
  FILOSOFIA_AV,
  MARCOS_LEGALES_AV,
  GRAVEDADES_AV,
} from '../data/conductas';

const SEGURAS_ANNOTATIONS = {
  readOnly: true,
  idempotent: true,
  destructive: false,
  openWorld: false,
};

const CODIGOS_ACTO = [...ACTOS_SAT, ...ACTOS_IMSS].map((a) => a.codigo);
const IDS_PASO = GUIA_PASOS.map((p) => p.id);

/**
 * calc_comision_clip — solo el cálculo de comisión de Clip Checkout.
 * No genera ligas, no contacta a Clip, no mueve dinero.
 */
export const CALC_COMISION_CLIP_TOOL: AiToolFunction = {
  name: 'calc_comision_clip',
  description:
    'Calcula la comisión de Clip Checkout (tarifa base 3.6% más sobretasa por meses sin intereses, más IVA 16% sobre la comisión) y el neto a recibir. Úsalo para estimar cuánto recibe el despacho o su cliente de un cobro con tarjeta vía Clip. No lo uses para generar ligas de pago ni para cobrar: esta herramienta no genera ligas, no contacta a Clip y no mueve dinero. Montos en MXN. La tarifa es comercial de Clip, no un valor fiscal; IVA según Ley del Impuesto al Valor Agregado. El resultado es una referencia de cálculo, NO es un dictamen; la decisión final corresponde al profesional.',
  parameters: {
    type: 'object',
    properties: {
      monto: {
        type: 'number',
        minimum: 1,
        maximum: 500000,
        description: 'Monto a cobrar en MXN, IVA incluido si aplica',
      },
      msiMeses: {
        type: 'number',
        enum: [0, 3, 6, 9, 12],
        default: 0,
        description: 'Meses sin intereses: 0, 3, 6, 9 o 12.',
      },
    },
    required: ['monto'],
    additionalProperties: false,
  },
  annotations: SEGURAS_ANNOTATIONS,
};

export function ejecutarCalcComisionClip(args: Record<string, unknown>): {
  success: true;
  data: unknown;
} {
  const monto = Number(args.monto);
  const msiMeses = Number(args.msiMeses ?? 0);
  const result: ComisionClip = calcularComisionClip(monto, msiMeses);
  const envelope = wrapCalcComisionClip(args, result);
  return { success: true, data: envelope };
}

/**
 * consultar_guia_sat_imss — consulta del catálogo estático de la guía SAT/IMSS.
 * Sin borrador de escrito, sin progreso guardado en D1.
 */
export const CONSULTAR_GUIA_SAT_IMSS_TOOL: AiToolFunction = {
  name: 'consultar_guia_sat_imss',
  description:
    'Consulta la guía de atención a actos de fiscalización SAT/IMSS (pasos, catálogo de actos, plazos clave con su fundamento CFF/LSS). Úsalo para orientar al contador sobre qué paso sigue y qué plazo de referencia aplica. No lo uses para calcular la fecha límite de un caso concreto ni para redactar el escrito de respuesta: no calcula días hábiles ni genera borradores. No maneja montos en MXN. NO es un dictamen ni asesoría legal; el plazo exacto depende del acto notificado y lo confirma el profesional.',
  parameters: {
    type: 'object',
    properties: {
      autoridad: {
        type: 'string',
        enum: ['SAT', 'IMSS'],
        description: 'Filtra actos y plazos por autoridad (SAT o IMSS).',
      },
      codigoActo: {
        type: 'string',
        enum: CODIGOS_ACTO,
        description: 'Devuelve un solo acto del catálogo por su código.',
      },
      pasoId: {
        type: 'number',
        enum: IDS_PASO,
        description: 'Devuelve un solo paso de la guía por su id.',
      },
    },
    required: [],
    additionalProperties: false,
  },
  annotations: SEGURAS_ANNOTATIONS,
};

export function ejecutarConsultaGuiaSatImss(args: Record<string, unknown>): {
  success: true;
  data: unknown;
} {
  const autoridad = args.autoridad;
  const codigoActo = args.codigoActo;
  const pasoId = args.pasoId;

  let actos = [...ACTOS_SAT, ...ACTOS_IMSS];
  if (autoridad) {
    actos = actos.filter((a) => a.autoridad === autoridad);
  }
  if (codigoActo !== undefined) {
    actos = actos.filter((a) => a.codigo === codigoActo);
  }

  let pasos = GUIA_PASOS;
  if (pasoId !== undefined) {
    pasos = pasos.filter((p) => p.id === pasoId);
  }

  const plazos = autoridad ? PLAZOS_CLAVE.filter((p) => p.autoridad === autoridad) : PLAZOS_CLAVE;

  const data = {
    pasos,
    actos,
    plazos,
    notas: NOTAS_PLAZOS,
  };
  const envelope = wrapConsultaGuiaSatImss(args, data);
  return { success: true, data: envelope };
}

/**
 * consultar_mapa_activos_virtuales — consulta del catálogo estático del mapa de
 * activos virtuales. Sin conversión a MXN.
 */
export const CONSULTAR_MAPA_ACTIVOS_TOOL: AiToolFunction = {
  name: 'consultar_mapa_activos_virtuales',
  description:
    'Consulta el mapa regulatorio de activos virtuales en México (conductas sancionadas, autoridades, calendario regulatorio, umbrales de aviso en UMA, frontera legal/ilegal) según LFPIORPI, Ley Fintech, Código Penal Federal y CFF. Úsalo para ubicar qué marco y qué sanción de referencia aplican a una conducta. No lo uses para decidir si un cliente debe presentar un aviso ni para convertir umbrales a pesos: no hace cálculos ni recibe datos del cliente; los umbrales vienen en UMA, no en MXN. NO es un dictamen ni asesoría legal.',
  parameters: {
    type: 'object',
    properties: {
      seccion: {
        type: 'string',
        enum: ['todo', 'conductas', 'autoridades', 'hitos', 'umbrales', 'frontera'],
        default: 'todo',
        description: 'Sección del mapa a devolver. "todo" devuelve todas las secciones.',
      },
      marcoLegal: {
        type: 'string',
        enum: MARCOS_LEGALES_AV,
        description: 'Filtra conductas por marco legal.',
      },
      gravedad: {
        type: 'string',
        enum: GRAVEDADES_AV,
        description: 'Filtra conductas por gravedad.',
      },
      soloContador: {
        type: 'boolean',
        description: 'Solo conductas relevantes para el contador.',
      },
    },
    required: [],
    additionalProperties: false,
  },
  annotations: SEGURAS_ANNOTATIONS,
};

export function ejecutarConsultaMapaActivos(args: Record<string, unknown>): {
  success: true;
  data: unknown;
} {
  const seccion = args.seccion ?? 'todo';
  const marcoLegal = args.marcoLegal;
  const gravedad = args.gravedad;
  const soloContador = args.soloContador;

  let conductas = CONDUCTAS_AV;
  if (marcoLegal) {
    conductas = conductas.filter((c) => c.marcoLegal === marcoLegal);
  }
  if (gravedad) {
    conductas = conductas.filter((c) => c.gravedad === gravedad);
  }
  if (soloContador === true) {
    conductas = conductas.filter((c) => c.relevanteParaContador === true);
  }

  const secciones: Record<string, unknown> = {};
  if (seccion === 'todo' || seccion === 'conductas') secciones.conductas = conductas;
  if (seccion === 'todo' || seccion === 'autoridades') secciones.autoridades = AUTORIDADES_AV;
  if (seccion === 'todo' || seccion === 'hitos') secciones.hitos = TIMELINE_REGULATORIO_AV;
  if (seccion === 'todo' || seccion === 'umbrales') secciones.umbrales = UMBRALES_REPORTE_AV;
  if (seccion === 'todo' || seccion === 'frontera') secciones.frontera = FRONTERA_LEGAL_AV;

  const data = {
    ...secciones,
    aviso_legal: AVISO_LEGAL_AV,
    fuentes: FUENTES_AV,
    filosofia: FILOSOFIA_AV,
  };
  const envelope = wrapConsultaMapaActivos(args, data);
  return { success: true, data: envelope };
}

/**
 * Registro de herramientas seguras. Aquí se agregan las tres de D3 a medida que
 * se implementan.
 */
export const MCP_HERRAMIENTAS_SEGURAS: Record<
  string,
  (args: Record<string, unknown>) => { success: true; data: unknown }
> = {
  calc_comision_clip: ejecutarCalcComisionClip,
  consultar_guia_sat_imss: ejecutarConsultaGuiaSatImss,
  consultar_mapa_activos_virtuales: ejecutarConsultaMapaActivos,
};
