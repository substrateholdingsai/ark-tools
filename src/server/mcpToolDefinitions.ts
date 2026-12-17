/**
 * Definiciones de todas las herramientas que el endpoint MCP puede exponer:
 * las de AI_TOOLS_CATALOG (compartidas con Noah) más las que son solo de MCP.
 * Qué se expone de verdad lo decide MCP_FIRST_RELEASE_TOOL_NAMES.
 */
import { AI_TOOLS_CATALOG } from './ai/tools';
import type { AiToolFunction } from './ai/types';
import { VALIDAR_CFDI_TOOL } from './cfdiValidacion';
import {
  CALC_COMISION_CLIP_TOOL,
  CONSULTAR_GUIA_SAT_IMSS_TOOL,
  CONSULTAR_MAPA_ACTIVOS_TOOL,
} from './mcpHerramientasSeguras';

/** Herramientas que solo existen en MCP (Noah no las recibe). */
export const MCP_ONLY_TOOLS: AiToolFunction[] = [
  VALIDAR_CFDI_TOOL,
  CALC_COMISION_CLIP_TOOL,
  CONSULTAR_GUIA_SAT_IMSS_TOOL,
  CONSULTAR_MAPA_ACTIVOS_TOOL,
];

export const MCP_TOOL_DEFINITIONS: AiToolFunction[] = [...AI_TOOLS_CATALOG, ...MCP_ONLY_TOOLS];
