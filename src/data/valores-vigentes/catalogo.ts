import type { ValorFiscal } from './tipos';

export const CUOTA_MODALIDAD_40_PCT_2026 = 14.438;

/**
 * CATÁLOGO CENTRAL DE VALORES FISCALES VIGENTES 2026
 *
 * REGLAS DE MANTENIMIENTO:
 * 1. Cada valor DEBE tener fuente oficial y URL DOF verificable.
 * 2. Al publicar un valor nuevo, agregar el nuevo y actualizar
 *    `vigencia.fin` del anterior (no borrar historial).
 * 3. Valores proyectados (aún no publicados en DOF) DEBEN llevar
 *    `esProyeccion: true` y criticidad mínima 'ALTA'.
 * 4. Ejecutar `pnpm test catalogo` tras cada actualización.
 */

const VALORES_2026: ValorFiscal[] = [
  {
    id: 'UMA_DIARIA_2026',
    nombre: 'UMA Diaria 2026',
    concepto: 'UMA_DIARIA',
    valor: 117.31,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2026-02-01', fin: '2027-01-31' },
    fuente: {
      organismo: 'INEGI',
      publicacion: 'DOF 09/01/2026 (INEGI, UMA 2026)',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026',
      referencia:
        'Artículo 26 Apartado B, penúltimo párrafo, CPEUM; INEGI publicación UMA 2026 codigo 5778072 (diaria $117.31, mensual $3,566.22, anual $42,794.64, vigente 1 Feb 2026)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'UMA_MENSUAL_2026',
    nombre: 'UMA Mensual 2026',
    concepto: 'UMA_MENSUAL',
    valor: 3566.22,
    unidad: 'MXN_MENSUAL',
    vigencia: { inicio: '2026-02-01', fin: '2027-01-31' },
    fuente: {
      organismo: 'INEGI',
      publicacion: 'DOF 09/01/2026 (INEGI, UMA 2026)',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026',
      referencia:
        'Artículo 26 Apartado B, penúltimo párrafo, CPEUM; INEGI publicación UMA 2026 codigo 5778072 (diaria $117.31, mensual $3,566.22, anual $42,794.64, vigente 1 Feb 2026)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'SALARIO_MINIMO_GENERAL_2026',
    nombre: 'Salario Mínimo General (ZSMG)',
    concepto: 'SMG_GENERAL',
    valor: 315.04,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2026-01-01', fin: null },
    fuente: {
      organismo: 'CONASAMI',
      publicacion: 'DOF 09/12/2025',
      urlDOF: 'https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025',
      referencia: 'Resolución del Consejo de Representantes de CONASAMI',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'SALARIO_MINIMO_FRONTERA_2026',
    nombre: 'Salario Mínimo Zona Libre Frontera Norte',
    concepto: 'SMG_FRONTERA',
    valor: 440.87,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2026-01-01', fin: null },
    fuente: {
      organismo: 'CONASAMI',
      publicacion: 'DOF 09/12/2025',
      urlDOF: 'https://dof.gob.mx/nota_detalle.php?codigo=5775534&fecha=09/12/2025',
      referencia: 'Resolución del Consejo de Representantes de CONASAMI',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'SALARIO_MINIMO_GENERAL_2025',
    nombre: 'Salario Mínimo General (ZSMG)',
    concepto: 'SMG_GENERAL',
    valor: 278.8,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2025-01-01', fin: '2025-12-31' },
    fuente: {
      organismo: 'CONASAMI',
      publicacion: 'DOF 19/12/2024',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5745678&fecha=19/12/2024',
      referencia:
        'Resolución del H. Consejo de Representantes de CONASAMI que fija los salarios mínimos generales y profesionales vigentes a partir del 1 de enero de 2025 (publicada en el DOF el 19/12/2024): Zona Salario Mínimo General $278.80, Zona Libre de la Frontera Norte $419.88.',
    },
    esProyeccion: false,
    verificadoPor: 'Pendiente de revisión de Pavel (v112)',
    criticidad: 'ALTA',
  },
  {
    id: 'SALARIO_MINIMO_FRONTERA_2025',
    nombre: 'Salario Mínimo Zona Libre Frontera Norte',
    concepto: 'SMG_FRONTERA',
    valor: 419.88,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2025-01-01', fin: '2025-12-31' },
    fuente: {
      organismo: 'CONASAMI',
      publicacion: 'DOF 19/12/2024',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5745678&fecha=19/12/2024',
      referencia:
        'Resolución del H. Consejo de Representantes de CONASAMI que fija los salarios mínimos generales y profesionales vigentes a partir del 1 de enero de 2025 (publicada en el DOF el 19/12/2024): Zona Salario Mínimo General $278.80, Zona Libre de la Frontera Norte $419.88.',
    },
    esProyeccion: false,
    verificadoPor: 'Pendiente de revisión de Pavel (v112)',
    criticidad: 'ALTA',
  },
  {
    id: 'TOPE_SBC_25_UMA_2026',
    nombre: 'Tope Máximo SBC (25 UMA)',
    concepto: 'TOPE_SBC_25_UMA',
    valor: 2932.75,
    unidad: 'MXN_DIARIO',
    vigencia: { inicio: '2026-02-01', fin: '2027-01-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 09/01/2026 (INEGI UMA 2026, codigo 5778072)',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5778072&fecha=09/01/2026',
      referencia:
        'LSS Art. 28 (límite superior 25× UMA) + INEGI UMA 2026 codigo 5778072 — 25 × $117.31 = $2,932.75',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'TARIFA_ISR_MENSUAL_2026',
    nombre: 'Tarifa ISR Mensual 2026',
    concepto: 'TARIFA_ISR_MENSUAL',
    valor: [
      { limiteInferior: 0.01, limiteSuperior: 844.59, cuotaFija: 0, tasa: 0.0192 },
      { limiteInferior: 844.6, limiteSuperior: 7168.51, cuotaFija: 16.22, tasa: 0.064 },
      { limiteInferior: 7168.52, limiteSuperior: 12598.02, cuotaFija: 420.95, tasa: 0.1088 },
      { limiteInferior: 12598.03, limiteSuperior: 14644.64, cuotaFija: 1011.68, tasa: 0.16 },
      { limiteInferior: 14644.65, limiteSuperior: 17533.64, cuotaFija: 1339.14, tasa: 0.1792 },
      { limiteInferior: 17533.65, limiteSuperior: 35362.83, cuotaFija: 1856.84, tasa: 0.2136 },
      { limiteInferior: 35362.84, limiteSuperior: 55736.68, cuotaFija: 5665.16, tasa: 0.2352 },
      { limiteInferior: 55736.69, limiteSuperior: 106410.5, cuotaFija: 10457.09, tasa: 0.3 },
      { limiteInferior: 106410.51, limiteSuperior: 141880.66, cuotaFija: 25659.23, tasa: 0.32 },
      { limiteInferior: 141880.67, limiteSuperior: 425641.99, cuotaFija: 37009.69, tasa: 0.34 },
      { limiteInferior: 425642.0, limiteSuperior: null, cuotaFija: 133488.54, tasa: 0.35 },
    ],
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'SAT',
      publicacion: 'DOF 28/12/2025 (Anexo 8 RMF 2026, codigo 5777219)',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5777219&fecha=28/12/2025',
      referencia: 'Artículos 96 y 152 LISR; Regla 3.12.2 RMF 2026',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'CUOTA_MODALIDAD_40_2026',
    nombre: 'Cuota de Continuación Voluntaria / Modalidad 40 (LSS 2026)',
    concepto: 'CUOTA_MODALIDAD_40',
    valor: CUOTA_MODALIDAD_40_PCT_2026,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 16/12/2020 (Reforma a la Ley del Seguro Social)',
      urlDOF: 'https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020',
      referencia: 'Artículos 168 y 218 LSS; Transitorio Segundo Decreto LSS',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-21',
    criticidad: 'ALTA',
  },
  {
    id: 'TASA_RECARGOS_MORA_2026',
    nombre: 'Tasa Mensual de Recargos por Mora (LIF 2026)',
    concepto: 'TASA_RECARGOS_MORA',
    valor: 2.07,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'SAT',
      publicacion: 'DOF 07/11/2025 (LIF 2026, edición vespertina, codigo 5772357)',
      urlDOF: 'https://www.dof.gob.mx/nota_detalle.php?codigo=5772357&fecha=07/11/2025',
      referencia:
        'Artículo 11, fracción I, LIF 2026 (tasa de prórroga 1.38%) + Art. 21 CFF (+50% = 2.07% mora)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-10-15',
    criticidad: 'ALTA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA_2026',
    nombre: 'Cuota IMSS Patrón — Enfermedades y Maternidad Cuota Fija (Art. 106 I) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA',
    valor: 20.4,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 21-12-1995 (LSS Art. 106 Fr. I + Transitorio Décimo Noveno)',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia:
        'LSS Art. 106 Fr. I + Transitorio Décimo Noveno — cuota fija patrón 20.40% sobre UMA diaria; base UMA per desindexación DOF 27-01-2016 Transitorio Tercero',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL_2026',
    nombre: 'Cuota IMSS Patrón — Enfermedades y Maternidad Cuota Adicional (Art. 106 II) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL',
    valor: 1.1,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 21-12-1995 (LSS Art. 106 Fr. II + Transitorio Décimo Noveno)',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia:
        'LSS Art. 106 Fr. II + Transitorio Décimo Noveno — cuota adicional patrón 1.10% sobre (SBC − 3 UMA); umbral 3 UMA per desindexación DOF 27-01-2016 Transitorio Tercero',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS_2026',
    nombre: 'Cuota IMSS Patrón — Gastos Médicos para Pensionados (Art. 25) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS',
    valor: 1.05,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'LSS Art. 25',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia:
        'LSS Art. 25 segundo párrafo — cuota patrón gastos médicos pensionados 1.05% sobre SBC (total 1.5%: patrón 1.05%, trabajador 0.375%, Estado 0.075%)',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA_2026',
    nombre: 'Cuota IMSS Patrón — Invalidez y Vida (Art. 147) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA',
    valor: 1.75,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'LSS Art. 147',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia: 'LSS Art. 147 — cuota patrón invalidez y vida 1.75% sobre SBC',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_GUARDERIAS_2026',
    nombre: 'Cuota IMSS Patrón — Guarderías y Prestaciones Sociales (Art. 211) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_GUARDERIAS',
    valor: 1.0,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'LSS Art. 211',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia: 'LSS Art. 211 — cuota patrón guarderías 1% sobre SBC',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_RETIRO_2026',
    nombre: 'Cuota IMSS Patrón — Retiro (Art. 168) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_RETIRO',
    valor: 2.0,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'LSS Art. 168 Fr. I',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia: 'LSS Art. 168 Fr. I — cuota patrón retiro 2% sobre SBC',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ_2026',
    nombre: 'Cuota IMSS Patrón — Cesantía y Vejez (Art. 168, reforma 2020) 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ',
    valor: 3.15,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 16-dic-2020 (Decreto, código 5607729), Transitorio Segundo, columna 2026',
      urlDOF: 'https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020',
      referencia:
        'LSS Art. 168 Fracc. II inciso a) + Segundo Transitorio Decreto DOF 16/12/2020 (código 5607729) — Cuota PATRÓN Cesantía y Vejez, tabla progresiva 3.150% a 7.513% según SBC en UMA; 3.15% es el tramo MÍNIMO (≤ 1 SM), truncado a 2 decimales. Implementación: src/tools/nomina/data/cuotasIMSS.ts (tasaCesantiaVejez2026).',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-27',
    criticidad: 'MEDIA',
  },
  {
    id: 'CUOTA_IMSS_PATRONAL_INFONAVIT_2026',
    nombre: 'Cuota INFONAVIT Patrón 2026',
    concepto: 'CUOTA_IMSS_PATRONAL_INFONAVIT',
    valor: 5.0,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'INFONAVIT',
      publicacion: 'Ley INFONAVIT Art. 29 Fr. II',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIFNVT.pdf',
      referencia: 'Ley INFONAVIT Art. 29 Fr. II — aportación patrón 5% sobre el salario',
    },
    esProyeccion: false,
    verificadoPor:
      'Verificado contra el texto vigente por agente de desarrollo; revisión humana pendiente',
    criticidad: 'MEDIA',
  },
  {
    // Cuota fija de ley (sin tabla anual): vigencia con fin abierto.
    id: 'CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO_2026',
    nombre: 'Cuota IMSS Patrón — Enfermedades y Maternidad Prestaciones en Dinero (Art. 107 I)',
    concepto: 'CUOTA_IMSS_PATRONAL_PRESTACIONES_DINERO',
    valor: 0.7,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: null },
    fuente: {
      organismo: 'IMSS',
      publicacion: 'LSS (DOF 21-12-1995), texto vigente con última reforma DOF 15-01-2026',
      urlDOF: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf',
      referencia:
        'LSS Art. 107 Fr. I — cuota del 1% sobre SBC para prestaciones en dinero; al patrón le corresponde el 70% (0.70% del SBC)',
    },
    esProyeccion: false,
    verificadoPor: 'Pendiente de revisión de Pavel (v109)',
    criticidad: 'MEDIA',
  },
  {
    id: 'ISN_YUC_2025_GENERAL',
    nombre: 'ISN Yucatán 2025 Tasa General',
    concepto: 'ISN_YUC_GENERAL',
    valor: 3.0,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2025-01-01', fin: '2025-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 26-dic-2025 (Decreto 138/2025)',
      urlDOF:
        'https://aafy.yucatan.gob.mx/legislaciones/Decreto.1382025.porelquesemodificalaLeyGeneral_deHacienda_delEstadodeYucatan.pdf',
      referencia: 'Art. 24 LGHY (Decreto 138/2025, reforma publicada D.O. 26-dic-2025)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'MEDIA',
  },
  {
    id: 'ISN_YUC_2026_GENERAL',
    nombre: 'ISN Yucatán 2026 Tasa General',
    concepto: 'ISN_YUC_GENERAL',
    valor: 3.75,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 26-dic-2025 (Decreto 138/2025)',
      urlDOF:
        'https://aafy.yucatan.gob.mx/legislaciones/Decreto.1382025.porelquesemodificalaLeyGeneral_deHacienda_delEstadodeYucatan.pdf',
      referencia: 'Art. 21 al 27 LGHY, Art. 24 (tasa 3.75%), Decreto 138/2025',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'ALTA',
  },
  {
    id: 'ISN_YUC_2026_MICROPEQUENA_BRUTA',
    nombre: 'ISN Yucatán 2026 Tasa Bruta Micro/Pequeña',
    concepto: 'ISN_YUC_MICROPEQUENA_BRUTA',
    valor: 3.75,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 26-dic-2025 (Decreto 138/2025)',
      urlDOF:
        'https://aafy.yucatan.gob.mx/legislaciones/Decreto.1382025.porelquesemodificalaLeyGeneral_deHacienda_delEstadodeYucatan.pdf',
      referencia: 'Art. 24 LGHY y Decreto 147/2025 (tasa bruta 3.75%, estímulo 0.75)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'ALTA',
  },
  {
    id: 'ISN_YUC_2026_MICROPEQUENA_ESTIMULO',
    nombre: 'ISN Yucatán 2026 Estímulo Micro/Pequeña',
    concepto: 'ISN_YUC_ESTIMULO',
    valor: 0.75,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 31-dic-2025 (Decreto 147/2025)',
      urlDOF: 'https://aafy.yucatan.gob.mx/legislaciones/Decreto_1472025.pdf',
      referencia: 'Decreto 147/2025, D.O. 31-dic-2025, Ene-Dic 2026, no acumulable con Art. 27-A',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'ALTA',
  },
  {
    id: 'ISN_YUC_2026_MICROPEQUENA_NETA',
    nombre: 'ISN Yucatán 2026 Tasa Neta Micro/Pequeña',
    concepto: 'ISN_YUC_NETA',
    valor: 3.0,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 26-dic-2025 (Decreto 138/2025)',
      urlDOF:
        'https://aafy.yucatan.gob.mx/legislaciones/Decreto.1382025.porelquesemodificalaLeyGeneral_deHacienda_delEstadodeYucatan.pdf',
      referencia: 'Decreto 147/2025 (3.75% bruta − 0.75% estímulo = 3.0% neto)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'ALTA',
  },
  {
    id: 'ISN_YUC_2026_GOBIERNO_ESTATAL',
    nombre: 'ISN Yucatán 2026 Tasa Gobierno Estatal',
    concepto: 'ISN_YUC_GOBIERNO_ESTATAL',
    valor: 4.75,
    unidad: 'PORCENTAJE',
    vigencia: { inicio: '2026-01-01', fin: '2026-12-31' },
    fuente: {
      organismo: 'CONGRESO_ESTATAL',
      publicacion: 'Periódico Oficial del Estado de Yucatán 26-dic-2025 (Decreto 138/2025)',
      urlDOF:
        'https://aafy.yucatan.gob.mx/legislaciones/Decreto.1382025.porelquesemodificalaLeyGeneral_deHacienda_delEstadodeYucatan.pdf',
      referencia: 'Art. 24 párrafo segundo LGHY (3.75% general + 1% adicional gobierno estatal)',
    },
    esProyeccion: false,
    verificadoPor: 'Pavel M. — 2026-11-18',
    criticidad: 'ALTA',
  },
];

// ─── Valores 2027 (Fase 0, preparados 2026-12-17) ───────────────────
// Reglas:
// - Solo se carga un valor nuevo cuando hay fuente oficial publicada.
// - Si el valor 2027 aún no se publica, se arrastra el 2026 con `provisional`
//   (texto de lo que falta). Nunca se inventa un número 2027.
// - SMG y UMA no se tocan aquí: SMG 2026 tiene fin null y UMA/tope SBC 2026
//   valen hasta 2027-01-31.
const REVISION_2027 = 'Claude (fuente revisada 2026-12-17); revisión humana pendiente';
const VIGENCIA_2027 = { inicio: '2027-01-01', fin: '2027-12-31' } as const;

function base2026(id: string): ValorFiscal {
  const v = VALORES_2026.find((x) => x.id === id);
  if (!v) throw new Error(`catalogo: falta ${id} para derivar el valor 2027`);
  return v;
}

/** Entrada 2027 a partir de la 2026: mismo concepto, unidad y criticidad. */
function entrada2027(
  id2026: string,
  cambios: Partial<Pick<ValorFiscal, 'valor' | 'fuente' | 'provisional'>> = {}
): ValorFiscal {
  const b = base2026(id2026);
  return {
    ...b,
    id: id2026.replace('_2026', '_2027'),
    nombre: b.nombre.replace('2026', '2027'),
    vigencia: VIGENCIA_2027,
    verificadoPor: REVISION_2027,
    ...cambios,
  };
}

const ISR_PENDIENTE =
  'Anexo 8 de la RMF 2027 aún no publicado en el DOF: se arrastra la tarifa 2026.';
const ISN_YUC_PENDIENTE =
  'No hay reforma 2027 a la LGHY publicada en el Diario Oficial del Estado: se arrastra la tasa 2026 (Art. 24 LGHY).';
const ISN_YUC_ESTIMULO_PENDIENTE =
  'El Decreto 147/2025 cubrió solo 2026 y no hay decreto de estímulo 2027 publicado: se arrastra el valor 2026; puede no aplicar en 2027.';

const VALORES_2027: ValorFiscal[] = [
  entrada2027('TARIFA_ISR_MENSUAL_2026', { provisional: ISR_PENDIENTE }),
  entrada2027('CUOTA_MODALIDAD_40_2026', {
    valor: 15.528,
    fuente: {
      organismo: 'IMSS',
      publicacion: 'DOF 16/12/2020 (Reforma a la Ley del Seguro Social)',
      urlDOF: 'https://dof.gob.mx/nota_detalle.php?codigo=5607729&fecha=16/12/2020',
      referencia:
        'Arts. 168 y 218 LSS; Transitorio Segundo: tope CEAV patrón 7.513% (2026) a 8.603% (2027), 14.438% + 1.090 = 15.528%',
    },
  }),
  entrada2027('TASA_RECARGOS_MORA_2026', {
    fuente: {
      organismo: 'SAT',
      publicacion: 'DOF 13/11/2026 (LIF 2027, codigo 5803757)',
      urlDOF: 'https://dof.gob.mx/nota_detalle_popup.php?codigo=5803757',
      referencia:
        'Artículo 11, fracción I, LIF 2027 (tasa de prórroga 1.38%) + Art. 21 CFF (+50% = 2.07% mora)',
    },
  }),
  // Cuotas IMSS e INFONAVIT: tasas fijadas en ley, no cambian por año.
  // CEAV: el tramo mínimo (hasta 1 SM) es 3.150% en todos los años de la tabla transitoria.
  entrada2027('CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_GUARDERIAS_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_RETIRO_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ_2026'),
  entrada2027('CUOTA_IMSS_PATRONAL_INFONAVIT_2026'),
  entrada2027('ISN_YUC_2026_GENERAL', { provisional: ISN_YUC_PENDIENTE }),
  entrada2027('ISN_YUC_2026_MICROPEQUENA_BRUTA', { provisional: ISN_YUC_PENDIENTE }),
  entrada2027('ISN_YUC_2026_MICROPEQUENA_ESTIMULO', { provisional: ISN_YUC_ESTIMULO_PENDIENTE }),
  entrada2027('ISN_YUC_2026_MICROPEQUENA_NETA', { provisional: ISN_YUC_ESTIMULO_PENDIENTE }),
  entrada2027('ISN_YUC_2026_GOBIERNO_ESTATAL', { provisional: ISN_YUC_PENDIENTE }),
];

/**
 * Catálogo completo (2026 + 2027). Se conserva el nombre `CATALOGO_2026` por
 * compatibilidad: los motores buscan por id (`*_2026`) y no cambian.
 */
export const CATALOGO_2026: ValorFiscal[] = [...VALORES_2026, ...VALORES_2027];

// ─── TASA DE RECARGOS VIGENTE (LIF Art. 8 / CFF Art. 21) ───────────
export const TASA_RECARGOS_MORA_MENSUAL = 2.07;

// ─── TOPES Y TASAS DE DEDUCCIÓN DE INVERSIONES Y ARRENDAMIENTO (LISR Art. 28, 34 y 36) ─
/** Tope MOI deducible para automóviles de combustión interna (LISR Art. 36 Fracc. II) */
export const TOPE_MOI_AUTO_COMBUSTION = 175_000;
/** Tope MOI deducible para automóviles híbridos o eléctricos (LISR Art. 36 Fracc. II) */
export const TOPE_MOI_AUTO_HIBRIDO = 250_000;
/** Renta diaria máxima deducible en arrendamiento puro de autos de combustión (LISR Art. 28 Fracc. XIII) */
export const TOPE_RENTA_DIARIA_AUTO_COMBUSTION = 200;
/** Renta diaria máxima deducible en arrendamiento puro de autos híbridos/eléctricos (LISR Art. 28 Fracc. XIII) */
export const TOPE_RENTA_DIARIA_AUTO_HIBRIDO = 285;
/** Tasa máxima de depreciación anual para automóviles (LISR Art. 34 Fracc. VI) */
export const TASA_DEPRECIACION_ANUAL_AUTO = 0.25;
/** Tasa máxima de depreciación anual para equipo de cómputo (LISR Art. 34 Fracc. VII) */
export const TASA_DEPRECIACION_ANUAL_COMPUTO = 0.3;
/** Tasa máxima de depreciación anual para maquinaria y equipo general (LISR Art. 34 Fracc. VIII / Art. 35) */
export const TASA_DEPRECIACION_ANUAL_MAQUINARIA = 0.1;
/** Tasa general de ISR Personas Morales (LISR Art. 9) */
export const TASA_ISR_PERSONA_MORAL = 0.3;
/** Tasa de Participación de los Trabajadores en las Utilidades (LFT Art. 117 / CPEUM Art. 123) */
export const TASA_PTU_GENERAL = 0.1;
/** Tasa general de IVA (LIVA Art. 1) */
export const TASA_IVA_GENERAL = 0.16;

// ─── ÍNDICE NACIONAL DE PRECIOS AL CONSUMIDOR (INPC - INEGI) ────────
export interface InpcMensual {
  anio: number;
  mes: number; // 1 = Enero, 12 = Diciembre
  inpc: number;
  fechaPublicacionDOF?: string;
}

/**
 * SERIE HISTÓRICA OFICIAL DE INPC (Base 2da quincena de julio 2018 = 100)
 * Fuente: INEGI / Publicaciones oficiales en el Diario Oficial de la Federación (DOF).
 * Corregida el 2026-12-18: desde 2025 la tabla traía valores proyectados (+0.3% y +0.4%
 * mensual) y de 2021 a 2024 había cifras que no coincidían con INEGI. Cotejo:
 * dic-2024 = 137.949 (boletín INEGI); ago-2026 = 145.462 y sep-2026 = 146.075 (DOF, nota
 * 5800864); oct-2026 = 147.026 (DOF, nota 5803352); nov-2026 = 148.176 (Banxico SIE CP154);
 * el resto, dos tablas públicas que coinciden entre sí al milésimo.
 * Se actualiza los primeros 10 días de cada mes conforme al Art. 20-Bis CFF.
 */
export const TABLA_INPC: InpcMensual[] = [
  // 2021
  { anio: 2021, mes: 1, inpc: 110.21, fechaPublicacionDOF: '2021-02-10' },
  { anio: 2021, mes: 2, inpc: 110.907, fechaPublicacionDOF: '2021-03-10' },
  { anio: 2021, mes: 3, inpc: 111.824, fechaPublicacionDOF: '2021-04-09' },
  { anio: 2021, mes: 4, inpc: 112.19, fechaPublicacionDOF: '2021-05-10' },
  { anio: 2021, mes: 5, inpc: 112.419, fechaPublicacionDOF: '2021-06-10' },
  { anio: 2021, mes: 6, inpc: 113.018, fechaPublicacionDOF: '2021-07-09' },
  { anio: 2021, mes: 7, inpc: 113.682, fechaPublicacionDOF: '2021-08-10' },
  { anio: 2021, mes: 8, inpc: 113.899, fechaPublicacionDOF: '2021-09-10' },
  { anio: 2021, mes: 9, inpc: 114.601, fechaPublicacionDOF: '2021-10-08' },
  { anio: 2021, mes: 10, inpc: 115.561, fechaPublicacionDOF: '2021-11-10' },
  { anio: 2021, mes: 11, inpc: 116.884, fechaPublicacionDOF: '2021-12-10' },
  { anio: 2021, mes: 12, inpc: 117.308, fechaPublicacionDOF: '2022-01-10' },
  // 2022
  { anio: 2022, mes: 1, inpc: 118.002, fechaPublicacionDOF: '2022-02-10' },
  { anio: 2022, mes: 2, inpc: 118.981, fechaPublicacionDOF: '2022-03-10' },
  { anio: 2022, mes: 3, inpc: 120.159, fechaPublicacionDOF: '2022-04-08' },
  { anio: 2022, mes: 4, inpc: 120.809, fechaPublicacionDOF: '2022-05-10' },
  { anio: 2022, mes: 5, inpc: 121.022, fechaPublicacionDOF: '2022-06-10' },
  { anio: 2022, mes: 6, inpc: 122.044, fechaPublicacionDOF: '2022-07-08' },
  { anio: 2022, mes: 7, inpc: 122.948, fechaPublicacionDOF: '2022-08-10' },
  { anio: 2022, mes: 8, inpc: 123.803, fechaPublicacionDOF: '2022-09-09' },
  { anio: 2022, mes: 9, inpc: 124.571, fechaPublicacionDOF: '2022-10-10' },
  { anio: 2022, mes: 10, inpc: 125.276, fechaPublicacionDOF: '2022-11-10' },
  { anio: 2022, mes: 11, inpc: 125.997, fechaPublicacionDOF: '2022-12-09' },
  { anio: 2022, mes: 12, inpc: 126.478, fechaPublicacionDOF: '2023-01-10' },
  // 2023
  { anio: 2023, mes: 1, inpc: 127.336, fechaPublicacionDOF: '2023-02-10' },
  { anio: 2023, mes: 2, inpc: 128.046, fechaPublicacionDOF: '2023-03-10' },
  { anio: 2023, mes: 3, inpc: 128.389, fechaPublicacionDOF: '2023-04-10' },
  { anio: 2023, mes: 4, inpc: 128.363, fechaPublicacionDOF: '2023-05-10' },
  { anio: 2023, mes: 5, inpc: 128.084, fechaPublicacionDOF: '2023-06-09' },
  { anio: 2023, mes: 6, inpc: 128.214, fechaPublicacionDOF: '2023-07-10' },
  { anio: 2023, mes: 7, inpc: 128.832, fechaPublicacionDOF: '2023-08-10' },
  { anio: 2023, mes: 8, inpc: 129.545, fechaPublicacionDOF: '2023-09-08' },
  { anio: 2023, mes: 9, inpc: 130.12, fechaPublicacionDOF: '2023-10-10' },
  { anio: 2023, mes: 10, inpc: 130.609, fechaPublicacionDOF: '2023-11-10' },
  { anio: 2023, mes: 11, inpc: 131.445, fechaPublicacionDOF: '2023-12-08' },
  { anio: 2023, mes: 12, inpc: 132.373, fechaPublicacionDOF: '2024-01-10' },
  // 2024
  { anio: 2024, mes: 1, inpc: 133.555, fechaPublicacionDOF: '2024-02-09' },
  { anio: 2024, mes: 2, inpc: 133.681, fechaPublicacionDOF: '2024-03-08' },
  { anio: 2024, mes: 3, inpc: 134.065, fechaPublicacionDOF: '2024-04-10' },
  { anio: 2024, mes: 4, inpc: 134.336, fechaPublicacionDOF: '2024-05-10' },
  { anio: 2024, mes: 5, inpc: 134.087, fechaPublicacionDOF: '2024-06-10' },
  { anio: 2024, mes: 6, inpc: 134.594, fechaPublicacionDOF: '2024-07-10' },
  { anio: 2024, mes: 7, inpc: 136.003, fechaPublicacionDOF: '2024-08-09' },
  { anio: 2024, mes: 8, inpc: 136.013, fechaPublicacionDOF: '2024-09-10' },
  { anio: 2024, mes: 9, inpc: 136.08, fechaPublicacionDOF: '2024-10-10' },
  { anio: 2024, mes: 10, inpc: 136.828, fechaPublicacionDOF: '2024-11-08' },
  { anio: 2024, mes: 11, inpc: 137.424, fechaPublicacionDOF: '2024-12-10' },
  { anio: 2024, mes: 12, inpc: 137.949, fechaPublicacionDOF: '2025-01-10' },
  // 2025
  { anio: 2025, mes: 1, inpc: 138.343, fechaPublicacionDOF: '2025-02-10' },
  { anio: 2025, mes: 2, inpc: 138.726, fechaPublicacionDOF: '2025-03-10' },
  { anio: 2025, mes: 3, inpc: 139.161, fechaPublicacionDOF: '2025-04-10' },
  { anio: 2025, mes: 4, inpc: 139.62, fechaPublicacionDOF: '2025-05-09' },
  { anio: 2025, mes: 5, inpc: 140.012, fechaPublicacionDOF: '2025-06-10' },
  { anio: 2025, mes: 6, inpc: 140.405, fechaPublicacionDOF: '2025-07-10' },
  { anio: 2025, mes: 7, inpc: 140.78, fechaPublicacionDOF: '2025-08-08' },
  { anio: 2025, mes: 8, inpc: 140.867, fechaPublicacionDOF: '2025-09-10' },
  { anio: 2025, mes: 9, inpc: 141.197, fechaPublicacionDOF: '2025-10-10' },
  { anio: 2025, mes: 10, inpc: 141.708, fechaPublicacionDOF: '2025-11-10' },
  { anio: 2025, mes: 11, inpc: 142.645, fechaPublicacionDOF: '2025-12-10' },
  { anio: 2025, mes: 12, inpc: 143.042, fechaPublicacionDOF: '2026-01-09' },
  // 2026
  { anio: 2026, mes: 1, inpc: 143.588, fechaPublicacionDOF: '2026-02-10' },
  { anio: 2026, mes: 2, inpc: 144.307, fechaPublicacionDOF: '2026-03-10' },
  { anio: 2026, mes: 3, inpc: 145.544, fechaPublicacionDOF: '2026-04-10' },
  { anio: 2026, mes: 4, inpc: 145.831, fechaPublicacionDOF: '2026-05-08' },
  { anio: 2026, mes: 5, inpc: 145.527, fechaPublicacionDOF: '2026-06-10' },
  { anio: 2026, mes: 6, inpc: 145.131, fechaPublicacionDOF: '2026-07-10' },
  { anio: 2026, mes: 7, inpc: 145.169, fechaPublicacionDOF: '2026-08-10' },
  { anio: 2026, mes: 8, inpc: 145.462, fechaPublicacionDOF: '2026-09-10' },
  { anio: 2026, mes: 9, inpc: 146.075, fechaPublicacionDOF: '2026-10-09' },
  { anio: 2026, mes: 10, inpc: 147.026, fechaPublicacionDOF: '2026-11-10' },
  { anio: 2026, mes: 11, inpc: 148.176, fechaPublicacionDOF: '2026-12-10' },
];

/** Índice O(1) de INPC por clave YYYY-MM */
export const INPC_POR_PERIODO: ReadonlyMap<string, number> = new Map(
  TABLA_INPC.map((item) => [`${item.anio}-${String(item.mes).padStart(2, '0')}`, item.inpc])
);

/**
 * Obtiene el INPC para un mes y año específicos.
 */
export function obtenerInpc(anio: number, mes: number): number | undefined {
  const clave = `${anio}-${String(mes).padStart(2, '0')}`;
  return INPC_POR_PERIODO.get(clave);
}

/**
 * Retorna el último INPC oficial publicado disponible.
 */
export function obtenerUltimoInpc(): InpcMensual {
  return TABLA_INPC[TABLA_INPC.length - 1]!;
}

// ─── Índice por ID para búsquedas O(1) ───────────────────────────
export const VALORES_POR_ID: ReadonlyMap<string, ValorFiscal> = new Map(
  CATALOGO_2026.map((v) => [v.id, v])
);

/** Alias de compatibilidad hacia atrás */
export const CATALOGO_VALORES = CATALOGO_2026;
