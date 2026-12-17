/**
 * CATÁLOGO CANÓNICO DE HERRAMIENTAS DE ARK LEDGER
 *
 * ÚNICA fuente de verdad del catálogo de la suite. Tanto el motor GEO
 * (`/llms.txt`) como el system prompt del asistente de IA (Noah) derivan de aquí el
 * conteo, los identificadores y las descripciones publicadas.
 *
 * REGLAS DE MANTENIMIENTO:
 * 1. Cada herramienta registrada aquí debe existir en el router de `src/App.tsx`
 *    con el mismo `id` (verificado por `catalogo-herramientas.test.ts`).
 * 2. Al agregar o retirar una herramienta, actualiza este archivo en el mismo
 *    commit. El conteo y los títulos publicados se derivan automáticamente.
 * 3. Las descripciones son texto público para agentes IA: sin datos de clientes
 *    ni referencias a credenciales o variables de entorno.
 */

import { CATALOGO_2026 } from './valores-vigentes/catalogo';
import { CODIGOS_REGLA_VALIDADOR } from '../tools/xml-validador/types';

export interface HerramientaSuite {
  /** Identificador de la herramienta; debe coincidir con el `ToolId` de `src/App.tsx`. */
  id: string;
  /** Nombre público de la herramienta. */
  nombre: string;
  /** Categoría bajo la que se agrupa en el catálogo publicado. */
  categoria: string;
  /** Descripción pública para agentes IA y motores de descubrimiento. */
  descripcion: string;
}

function obtenerValor(id: string, fallback: number): number {
  const item = CATALOGO_2026.find((v) => v.id === id);
  return typeof item?.valor === 'number' ? item.valor : fallback;
}

const SMG = obtenerValor('SALARIO_MINIMO_GENERAL_2026', 315.04);

export const CATALOGO_HERRAMIENTAS: HerramientaSuite[] = [
  {
    id: 'cierre-nomina',
    nombre: 'Cierre de Nómina Masivo (Batch DOF)',
    categoria: 'Fiscal y Laboral (Expediente Único + cédula imprimible)',
    descripcion:
      'Ingesta de plantillas CSV/Excel y módulo de Cruce Laboral-Fiscal (CFDI Nómina vs. Reloj Checador Art. 132 LFT). Determina simultáneamente por colaborador ISR Art. 96, Subsidio al Empleo, factor de integración, cuotas IMSS obrero e ISN estatal de las 32 entidades. Audita discrepancias de jornada y horas extras, emitiendo Cédula Concentradora y Cédula de Cruce con Folio de Integridad (hash determinista en navegador, no sellado fiscal) + QR descargable en PDF y Layout de Dispersión Bancaria.',
  },
  {
    id: 'nomina',
    nombre: 'Calculadora de Nómina Rápida 2026',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Cálculo de sueldo bruto a neto (diario, semanal, quincenal, mensual) con ISR y cuotas obreras IMSS. Sin cédula, sin folio, sin exportación.',
  },
  {
    id: 'sbc',
    nombre: 'Calculadora SBC (Salario Base de Cotización IMSS)',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Factor de integración conforme a Arts. 27 y 28 LSS (tope 25 UMA, límite inferior por zona salarial: SMG general o ZLFN según área geográfica) y Vacaciones Dignas Art. 76 LFT. Herramienta de salario fijo + prestaciones; no calcula SBC variable/mixto ni exclusiones Art. 27/30.',
  },
  {
    id: 'isn',
    nombre: 'Calculadora ISN (Impuesto Sobre Nómina)',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Tasas nominales, sobretasas de fomento, deducciones y fundamentos legales para las 32 entidades federativas de México.',
  },
  {
    id: 'finiquitos',
    nombre: 'Calculadora de Finiquitos y Liquidaciones LFT',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion: `Determinación de partes proporcionales (aguinaldo, vacaciones, prima vacacional), prima de antigüedad topada a 2 veces el SMG ($${(SMG * 2).toFixed(2)} MXN) conforme al Art. 162 LFT, e indemnización constitucional (Arts. 48, 50 y 123 CPEUM).`,
  },
  {
    id: 'resico',
    nombre: 'Calculadora y Cédula RESICO 2026',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Determinador de pagos provisionales mensuales del Régimen Simplificado de Confianza: Persona Física (Arts. 113-E a 113-J LISR, tasas 1.0% a 2.5%, tope $3,500,000 MXN y retención 1.25% de personas morales) y Persona Moral (Arts. 206 a 215 LISR, flujo de efectivo al 30%). Liquida IVA neto con acreditamiento (Art. 5 LIVA) y emite Cédula Oficial Carta con Folio de Integridad Digital (token determinista, no constituye sellado fiscal) + QR verificable.',
  },
  {
    id: 'balance-general',
    nombre: 'Balance General Comparativo',
    categoria: 'Patrimonial y Análisis Financiero',
    descripcion:
      'Análisis comparativo de Balance General (Ejercicio Actual vs. Anterior) con Análisis Horizontal y Vertical, cuadre patrimonial A=P+C, ingesta CSV/Excel, exportación CSV con BOM UTF-8 y Papel de Trabajo con Folio de Integridad y QR de consulta interna.',
  },
  {
    id: 'xml-excel',
    nombre: 'Conversor XML a CSV para Excel (CFDI 4.0 / 3.3)',
    categoria: 'SAT y CFDI (extracción local)',
    descripcion:
      'Extracción local de hasta 200 XMLs (10 MB por archivo) a CSV con BOM UTF-8, una fila por CFDI, compatible con Excel. La carga desde la interfaz no envía archivos al servidor; el Preview del conector sí envía el XML al Worker y no persiste el contenido. No valida cumplimiento SAT.',
  },
  {
    id: 'validador',
    nombre: 'Validador y Auditor de XMLs',
    categoria: 'SAT y Auditoría CFDI 4.0 (validación local / Preview en Worker)',
    descripcion: `Revisión de XML bien formado para CFDI 4.0/3.3 con ${CODIGOS_REGLA_VALIDADOR.length} códigos de regla de formato y consistencia. Revisa RFC por formato y presencia de UUID, sellos y certificado; no consulta listas del SAT, no valida el XSD oficial ni verifica firmas criptográficas. Advierte pagos en efectivo mayores a $2,000 e IVA no trasladado por separado. La carga local en la UI no sube el XML; el Preview lo envía al Worker de Ark para validarlo y no persiste el contenido.`,
  },
  {
    id: 'timbrado',
    nombre: 'Timbrado de Facturas CFDI 4.0 vía Facturapi PAC',
    categoria: 'Cobros y Facturación Fiscal B2B',
    descripcion:
      'SOLO pre-validación y modo preview / Sandbox SAT (CSD EKU9003173C9). El timbrado en vivo está deshabilitado (preview_only) hasta que los precios de distribuidor ATEB/Facturapi se firmen por escrito y Pavel lo apruebe en chat. Noah NO timbra, NO cancela, NO llama a PAC externo. Encriptación AES-GCM en reposo de API keys por despacho y soporte multi-organización.',
  },
  {
    id: 'spei',
    nombre: 'Generador de Enlaces de Pago Clip / SPEI',
    categoria: 'Cobros y Facturación Fiscal B2B',
    descripcion:
      'Cálculo automático de comisiones (3.6% + IVA y sobretasas por Meses Sin Intereses) y generación de links de pago con compartición pre-redactada por WhatsApp.',
  },
  {
    id: 'leasing',
    nombre: 'Simulador Fiscal: Leasing vs Crédito vs Contado',
    categoria: 'Cobros y Facturación Fiscal B2B',
    descripcion:
      'Comparador financiero y fiscal (LISR Arts. 28 Fracc. XIII, 34 y 36 Fracc. II; CFF Art. 15) entre arrendamiento puro, crédito bancario y compra de contado con escudo ISR/PTU.',
  },
  {
    id: 'caja-codi',
    nombre: 'Cobro con CoDi — Ark Caja',
    categoria: 'Cobros y Facturación Fiscal B2B',
    descripcion:
      'Enlace externo a caja.arksystems.site. Cobra con CoDi sin terminal: QR en mostrador, $8,000 MXN por operación, SPEI arriba de eso. Motor Pey en Caja. No procesa tarjetas, Bitcoin ni efectivo desde este cuadrado — linka a Caja para detalles.',
  },
  {
    id: 'guia-sat-imss',
    nombre: 'Guía Interactiva SAT / IMSS',
    categoria: 'Compliance y Defensa Jurídica',
    descripcion:
      '8 pasos de atención y defensa contra actos de molestia, catálogo de 8 actos de fiscalización, plazos legales y generador de escritos de respuesta.',
  },
  {
    id: 'auditor-cobranza',
    nombre: 'Auditoría Legal de Cobranza',
    categoria: 'Compliance y Defensa Jurídica',
    descripcion:
      'Evaluación preventiva de 43 conductas tipificadas conforme a CONDUSEF, Código Penal Federal y Ley Fintech, con 12 comparadores de consistencia Contrato vs CRM.',
  },
  {
    id: 'mapa-activos',
    nombre: 'Mapa de Regulación de Activos Virtuales',
    categoria: 'Compliance y Defensa Jurídica',
    descripcion:
      'Matriz normativa conforme a LFPIORPI y Ley Fintech para contadores y asesores, con umbrales antilavado en UMAs (210 UMA para reporte, 4 UMA para comisiones).',
  },
  {
    id: 'anexo24',
    nombre: 'Motor de Conciliación Anexo 24',
    categoria: 'SAT y Auditoría CFDI 4.0 (100% Local en Navegador)',
    descripcion:
      'Generador automático de pólizas contables mediante cruce de CFDI vs Catálogo y Balanza del Anexo 24. Descarte obligatorio de facturas canceladas con Metadata del SAT, validación de cuadre Debe = Haber, exportación CSV con BOM UTF-8, layout Contpaqi/COI y Papel de Trabajo con Folio de Integridad (hash determinista) + QR de verificación de referencia.',
  },
  {
    id: 'monitor-lfpiorpi',
    nombre: 'Monitor de Actividades Vulnerables LFPIORPI',
    categoria: 'Compliance y Defensa Jurídica',
    descripcion:
      'Motor determinista antilavado. Ingesta local de sábanas de cobranza y evaluación continua contra umbrales oficiales en UMA 2026 con regla de acumulación de 6 meses (Art. 17 LFPIORPI). Semáforo de riesgo por cliente (Identificación y Aviso SAT/UIF) y Papel de Trabajo con Folio de Integridad (hash determinista).',
  },
  {
    id: 'recargos',
    nombre: 'Calculadora de Actualización y Recargos Fiscales (CFF)',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Determinación de actualización por inflación (Art. 17-A CFF) y recargos por mora (Art. 21 CFF y LIF; tasa vigente en el catálogo). Motor cloud-native conectado a la serie de INPC del DOF, factor truncado a 4 decimales, desglose analítico mes a mes y emisión de Papel de Trabajo Oficial con Folio de Integridad (CSV con BOM UTF-8 y resumen para WhatsApp).',
  },
  {
    id: 'modalidad40',
    nombre: 'Simulador de Modalidad 40 (Criterio DOF 2026)',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Proyección actuarial bajo el Régimen 1973 de la LSS. Para nuevas incorporaciones aplica la medida temporal del Punto Cuarto del Acuerdo ACDO.AS2.HCT.101026/302.P.DG (aprobado 10/10/2026, DOF 21/10/2026, vigente desde 22/10/2026): último SBC o hasta último SBC + 1 UMA, sujeto al mínimo SMG general; conserva condiciones previamente contratadas y excluye trabajadores independientes Art. 13-I. El alcance frente a los Arts. 218 LSS y 65–66 del Reglamento es materia de discusión jurídica. Calcula cuota estimada según la fecha (14.438% en 2026, 15.528% en 2027) y ROI. Emite una cédula imprimible; el Folio de Integridad es determinista, no constituye sello fiscal ni certificación IMSS. El QR solo referencia el sitio y no verifica previews no archivados. Fuente oficial: https://sidof.segob.gob.mx/notas/docFuente/5801708.',
  },
  {
    id: 'auditor-cfdi-atipico',
    nombre: 'Detector de Comportamientos Atípicos en CFDI',
    categoria: 'SAT y Auditoría CFDI 4.0 (100% Local en Navegador)',
    descripcion:
      'Auditor forense y preventivo de CFDI 4.0 y 3.3. Ingesta masiva ZIP/XML y cruce automático con Metadata del SAT. Algoritmos estadísticos de Ley de Benford, Z-Score mensual, detección de fraccionamiento de pagos en efectivo (Art. 27 LISR), cancelaciones extemporáneas (Art. 29-A CFF) y cruce con lista negra EFOS (Art. 69-B CFF). Malla mensual de calor, Matriz de Riesgo 5×5 y emisión de Dictamen Ejecutivo con exportación Excel multi-hoja.',
  },
  {
    id: 'retencion-clinicas',
    nombre: 'Retención 2% Clínicas y Hospitales (Yucatán)',
    categoria: 'Fiscal y Laboral (Expediente Único + Cédula Oficial PDF/QR)',
    descripcion:
      'Determinación exclusiva para Yucatán de la retención del 2% sobre honorarios médicos al momento del pago (Art. 20-Bis a 20-Quinquies LGHY, D.O. 26-dic-2025). Calcula retención 2%, neto a pagar, referencia del Impuesto sobre el Ejercicio Profesional (3% Arts. 16-20), plazos de entero día 10 (prórroga enero 2026 al 20-feb-2026, Acuerdo AAFY 12/2026 III.1.5) y emite formatos oficiales AAFY-30 (constancia), AAFY-31 (entero) y CSV de cotejo.',
  },
  {
    id: 'repse',
    nombre: 'Rastreador REPSE (Registro Prestadoras Servicios Especializados)',
    categoria: 'Compliance y Defensa Jurídica',
    descripcion:
      'Control de proveedores de servicios especializados con registro REPSE vigente (LFT Arts. 13, 15; Acuerdo DOF 24/05/2021 mod. 21/02/2024). Tabla con RFC, razón social, actividad, folio, vigencia, estatus y nivel de riesgo calculado (Crítico: suspendido/vencido; Alto: en renovación o ≤30 días; Medio: ≤90 días; Bajo: resto). Alertas de expiración a 30/60/90 días. Formulario de alta/edición con validación RFC y fecha. Exportación CSV/Excel. Fundamento: pagos a contratistas sin REPSE vigente ponen en riesgo la deducibilidad fiscal (LFT Art. 1004-C, CFF Art. 29, LISR Art. 27). No consulta el padrón STPS; registra última verificación del usuario.',
  },
];

/** Total de herramientas de la suite. Se deriva del catálogo: nunca se escribe a mano. */
export const TOTAL_HERRAMIENTAS = CATALOGO_HERRAMIENTAS.length;
