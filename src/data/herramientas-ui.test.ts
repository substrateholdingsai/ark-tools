import { describe, it, expect } from 'vitest';
import { HERRAMIENTAS_UI } from './herramientas-ui';
import { CATALOGO_HERRAMIENTAS } from './catalogo-herramientas';
import { MODULOS } from './modulos';

describe('HERRAMIENTAS_UI', () => {
  it('tiene exactamente las llaves del catálogo (23)', () => {
    const idsCatalogo = CATALOGO_HERRAMIENTAS.map((h) => h.id).sort();
    const idsUI = Object.keys(HERRAMIENTAS_UI).sort();
    expect(idsUI).toEqual(idsCatalogo);
    expect(Object.keys(HERRAMIENTAS_UI)).toHaveLength(23);
  });

  it('cada entrada tiene seccion, titulo, descripcion, icono y migas no vacíos', () => {
    for (const ui of Object.values(HERRAMIENTAS_UI)) {
      expect(['fiscal', 'sat', 'cobros', 'compliance']).toContain(ui.seccion);
      expect(ui.titulo).toBeTruthy();
      expect(ui.descripcion).toBeTruthy();
      expect(ui.icono).toBeTruthy();
      expect(ui.migas).toBeTruthy();
    }
  });

  it('fija los textos actuales de las 22 herramientas con tarjeta', () => {
    const esperado: Record<
      string,
      { seccion: string; titulo: string; descripcion: string; badge?: string; migas: string }
    > = {
      isn: {
        seccion: 'fiscal',
        titulo: 'Calculadora ISN 2026',
        descripcion: 'Impuesto Sobre Nómina en los 32 estados. Tasas oficiales y base gravable.',
        migas: 'Calculadora ISN',
      },
      'retencion-clinicas': {
        seccion: 'fiscal',
        titulo: 'Retención 2% Clínicas (YUC)',
        descripcion: 'Art. 20-Bis LGHY Yucatán. Retención 2% al pago y formatos AAFY-30 / AAFY-31.',
        badge: 'YUCATÁN',
        migas: 'Retención 2% Clínicas (Yucatán)',
      },
      sbc: {
        seccion: 'fiscal',
        titulo: 'Calculadora SBC 2026',
        descripcion: 'Salario Base de Cotización con factor de integración y tope de 25 UMAs.',
        migas: 'Calculadora SBC',
      },
      nomina: {
        seccion: 'fiscal',
        titulo: 'Nómina Rápida 2026',
        descripcion: 'ISR + IMSS obrero. Tarifas progresivas, subsidio al empleo y neto a pagar.',
        migas: 'Nómina Rápida',
      },
      finiquitos: {
        seccion: 'fiscal',
        titulo: 'Finiquitos y Liquidaciones',
        descripcion: 'Cálculo LFT con Vacaciones Dignas 2023, aguinaldo y prima de antigüedad.',
        migas: 'Finiquitos y Liquidaciones',
      },
      resico: {
        seccion: 'fiscal',
        titulo: 'Calculadora RESICO 2026',
        descripcion: 'ISR e IVA para Personas Físicas (1%-2.5%) y Morales (flujo).',
        migas: 'Calculadora RESICO',
      },
      'cierre-nomina': {
        seccion: 'fiscal',
        titulo: 'Cierre de Nómina Masivo',
        descripcion:
          'Procesamiento en lote por período. Retenciones SAT, cuotas IMSS, ISN estatal.',
        migas: 'Cierre de Nómina Masivo',
      },
      modalidad40: {
        seccion: 'fiscal',
        titulo: 'Simulador Modalidad 40',
        descripcion: 'Proyección de pensión Ley 73 con el Acuerdo DOF 21/10/2026.',
        migas: 'Simulador Modalidad 40 (DOF 2026)',
      },
      recargos: {
        seccion: 'fiscal',
        titulo: 'Actualización y Recargos CFF',
        descripcion: 'Art. 17-A CFF. Factor INPC y tasa de mora vigente.',
        migas: 'Actualización y Recargos CFF',
      },
      'xml-excel': {
        seccion: 'sat',
        titulo: 'Conversor XML a CSV/Excel',
        descripcion: 'Extrae CFDI 3.3 y 4.0 a CSV. Hasta 200 archivos.',
        migas: 'Conversor XML a CSV para Excel',
      },
      validador: {
        seccion: 'sat',
        titulo: 'Validador de XMLs',
        descripcion: 'Verificación de sellos digitales y cotejo preventivo 69-B.',
        migas: 'Validador de XMLs',
      },
      anexo24: {
        seccion: 'sat',
        titulo: 'Conciliación Anexo 24',
        descripcion: 'Cruce CFDI vs Catálogo y Balanza Anexo 24.',
        migas: 'Motor de Conciliación Anexo 24',
      },
      spei: {
        seccion: 'cobros',
        titulo: 'Generador Links de Pago SPEI',
        descripcion: 'Links de cobro instantáneos vía SPEI / Clip Checkout.',
        migas: 'Generador de Links de Pago',
      },
      timbrado: {
        seccion: 'cobros',
        titulo: 'Timbrado de Facturas CFDI 4.0',
        descripcion: 'Pre-validación y timbrado con Facturapi v2 (preview).',
        migas: 'Timbrado de Facturas CFDI 4.0',
      },
      leasing: {
        seccion: 'cobros',
        titulo: 'Calculadora Leasing',
        descripcion: 'Simulador financiero y fiscal de arrendamiento.',
        migas: 'Calculadora Leasing',
      },
      'guia-sat-imss': {
        seccion: 'compliance',
        titulo: 'Guía Requerimientos SAT / IMSS',
        descripcion: 'Metodología en 8 pasos para responder auditorías.',
        migas: 'Guía SAT/IMSS',
      },
      'auditor-cobranza': {
        seccion: 'compliance',
        titulo: 'Auditoría Legal de Cobranza',
        descripcion: 'Compara contratos vs bitácoras CRM, detecta conductas ilícitas.',
        migas: 'Auditoría Legal de Cobranza',
      },
      'mapa-activos': {
        seccion: 'compliance',
        titulo: 'Mapa de Activos Virtuales',
        descripcion: 'Matriz legal sobre 12 conductas con criptoactivos.',
        migas: 'Mapa de Activos Virtuales',
      },
      'balance-general': {
        seccion: 'compliance',
        titulo: 'Balance General Comparativo',
        descripcion: 'Análisis Horizontal y Vertical, validación A=P+C.',
        migas: 'Balance General Comparativo',
      },
      'monitor-lfpiorpi': {
        seccion: 'compliance',
        titulo: 'Monitor LFPIORPI',
        descripcion: 'Evaluación determinista Art. 17 LFPIORPI, semáforo por cliente.',
        migas: 'Monitor LFPIORPI',
      },
      'auditor-cfdi-atipico': {
        seccion: 'compliance',
        titulo: 'Auditor CFDI Atípico',
        descripcion: 'Detector de atípicos y matriz de riesgo 5x5.',
        migas: 'Detector de Atípicos CFDI',
      },
      repse: {
        seccion: 'compliance',
        titulo: 'Rastreador REPSE',
        descripcion:
          'Control de proveedores servicios especializados con REPSE vigente. Alertas de expiración y riesgo deducibilidad.',
        migas: 'Rastreador REPSE',
      },
    };

    for (const [id, exp] of Object.entries(esperado)) {
      const ui = HERRAMIENTAS_UI[id]!;
      expect(ui.seccion).toBe(exp.seccion);
      expect(ui.titulo).toBe(exp.titulo);
      expect(ui.descripcion).toBe(exp.descripcion);
      expect(ui.badge).toBe(exp.badge);
      expect(ui.migas).toBe(exp.migas);
    }
  });
});

describe('HERRAMIENTAS_UI modulos', () => {
  it('fija HERRAMIENTAS_UI[id].modulo para las 23 segun la tabla', () => {
    const esperado: Record<string, string> = { isn: 'nomina-laboral' };
    for (const [id, mod] of Object.entries(esperado)) {
      expect((HERRAMIENTAS_UI as any)[id].modulo).toBe(mod);
    }
    for (const id of Object.keys(HERRAMIENTAS_UI)) {
      expect(MODULOS.map((m: any) => m.id)).toContain((HERRAMIENTAS_UI as any)[id].modulo);
    }
  });
});
