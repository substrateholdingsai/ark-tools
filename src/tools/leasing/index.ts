export { CalculadoraLeasing } from './CalculadoraLeasing';
export type {
  TipoActivoFiscal,
  OpcionTerminalCFF,
  MetodoAdquisicionId,
  ParametrosComparativaFiscal,
  DetalleMetodoAdquisicion,
  FlujoAnualComparativo,
  ResultadoComparativaFiscal,
  PresetActivoFiscal,
} from './types';
export {
  PARAMETROS_FISCAL_DEFAULT,
  PRESETS_ACTIVOS_FISCALES,
  obtenerReglasFiscalesActivo,
  compararLeasingFiscal,
  estimarRentaLeasingSugerida,
  formatearMXN,
} from './lib/calcularLeasing';
export {
  generarCSVComparativaFiscal,
  descargarCSVComparativaFiscal,
} from './lib/exportarProyeccion';
