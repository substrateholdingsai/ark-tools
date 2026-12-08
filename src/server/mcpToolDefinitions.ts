/**
 * Definiciones de todas las herramientas que el endpoint MCP puede exponer:
 * las de AI_TOOLS_CATALOG (compartidas con Noah) más las que son solo de MCP.
 * Qué se expone de verdad lo decide MCP_FIRST_RELEASE_TOOL_NAMES.
 */
import { AI_TOOLS_CATALOG } from './ai/tools';
import type { AiToolFunction } from './ai/types';
import { VALIDAR_CFDI_TOOL } from './cfdiValidacion';

/** Herramientas que solo existen en MCP (Noah no las recibe). */
export const MCP_ONLY_TOOLS: AiToolFunction[] = [VALIDAR_CFDI_TOOL];

export const MCP_TOOL_DEFINITIONS: AiToolFunction[] = [...AI_TOOLS_CATALOG, ...MCP_ONLY_TOOLS];
