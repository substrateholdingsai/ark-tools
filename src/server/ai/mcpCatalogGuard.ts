import { CATALOGO_2026 } from '../../data/valores-vigentes/catalogo';
import { evaluarLote } from '../../data/valores-vigentes/vigencia';
import { makeMcpToolError, type McpToolError } from './mcpErrors';

export function validateFiscalCatalog(): McpToolError | null {
  if (!Array.isArray(CATALOGO_2026) || CATALOGO_2026.length === 0) {
    return makeMcpToolError(
      'CATALOG_MISSING',
      'Falta el catálogo de valores fiscales vigentes; no se puede calcular.',
      null
    );
  }
  // Bloquea solo si un valor vencido NO tiene reemplazo vigente y es crítico
  // (criticidad ALTA) o es del año en curso. Los valores provisionales no
  // bloquean: get_fiscal_values los devuelve con su aviso.
  const { vencidos } = evaluarLote(CATALOGO_2026);
  const currentYear = new Date().getFullYear();
  for (const item of vencidos) {
    const inicioYear = Number(String(item.vigencia.inicio).slice(0, 4));
    if (item.criticidad === 'ALTA' || inicioYear === currentYear) {
      return makeMcpToolError(
        'CATALOG_EXPIRED',
        `El valor fiscal "${item.id}" está vencido; no se puede calcular.`,
        null
      );
    }
  }
  return null;
}
