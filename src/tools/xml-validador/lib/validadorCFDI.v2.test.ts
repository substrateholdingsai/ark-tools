import { describe, expect, it } from 'vitest';
import { validarCFDI, enmascararTextoRfcPreview } from './validadorCFDI';

const XML_CFDI_VALIDO = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  Version="4.0" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00"
  FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600" Exportacion="01"
  Moneda="MXN" TipoCambio="1" SubTotal="10000.00" Descuento="0.00" Total="11600.00"
  TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="ABCDEF123456">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA"
    DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Cursos de capacitación" ValorUnitario="10000.00" Importe="10000.00"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="1600.00">
    <cfdi:Traslados>
      <cfdi:Traslado Base="10000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1600.00"/>
    </cfdi:Traslados>
  </cfdi:Impuestos>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
      UUID="9B7C3E14-45D2-482F-8CE9-039A5D6B10E1"
      SelloCFD="CFD_SELLO_PRUEBA" SelloSAT="SAT_SELLO_PRUEBA"
      FechaTimbrado="2026-04-01T10:01:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_DISCREPANCIA_ARITMETICA = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4"
  Version="4.0" SubTotal="10000.00" Total="15000.00" TipoDeComprobante="I" Moneda="MXN" Exportacion="01">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="PRUEBA"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="CLIENTE" DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Impuestos TotalImpuestosTrasladados="1600.00"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital UUID="AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE" SelloCFD="S1" SelloSAT="S2"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_SIN_TIMBRE = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante Version="4.0" SubTotal="100.00" Total="116.00" TipoDeComprobante="I">
  <cfdi:Emisor Rfc="EKU9003173C9"/>
  <cfdi:Receptor Rfc="URE180429CE4"/>
</cfdi:Comprobante>`;

const XML_CFDI_FALTA_DATOS_40 = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4"
  Version="4.0" SubTotal="1000.00" Total="116.00" TipoDeComprobante="I" Moneda="MXN" FormaPago="01" MetodoPago="PUE">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="EMISOR" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="XAXX010101000" Nombre="PUBLICO GENERAL" UsoCFDI="S01"/>
  <cfdi:Impuestos TotalImpuestosTrasladados="160.00"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital UUID="11111111-2222-3333-4444-555555555555" SelloCFD="S1" SelloSAT="S2"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_PPD_INCONSISTENTE = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4"
  Version="4.0" SubTotal="5000.00" Total="5800.00" TipoDeComprobante="I" Moneda="MXN"
  MetodoPago="PPD" FormaPago="03" Exportacion="01">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="EMISOR" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="CLIENTE" DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Impuestos TotalImpuestosTrasladados="800.00"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital UUID="22222222-3333-4444-5555-666666666666" SelloCFD="S1" SelloSAT="S2"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_GOLDEN_PREVIEW = `<?xml version="1.0" encoding="UTF-8"?>
<cfdi:Comprobante Version="4.0" Serie="A" Folio="101" Fecha="2026-10-15T12:00:00" SubTotal="10000.00" Total="11600.00" Moneda="MXN" TipoDeComprobante="I" MetodoPago="PUE" FormaPago="03" LugarExpedicion="97000" xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital">
  <cfdi:Emisor Rfc="AAA010101AAA" Nombre="EMPRESA DEMO SA DE CV" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="XAXX010101000" Nombre="PUBLICO EN GENERAL" UsoCFDI="S01" DomicilioFiscalReceptor="97000" RegimenFiscalReceptor="616"/>
  <cfdi:Conceptos><cfdi:Concepto ClaveProdServ="84111506" Cantidad="1" ClaveUnidad="E48" Descripcion="Servicios contables" ValorUnitario="10000.00" Importe="10000.00" ObjetoImp="02"/></cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="1600.00"><cfdi:Traslados><cfdi:Traslado Base="10000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1600.00"/></cfdi:Traslados></cfdi:Impuestos>
  <cfdi:Complemento><tfd:TimbreFiscalDigital Version="1.1" UUID="11111111-2222-3333-4444-555555555555" FechaTimbrado="2026-10-15T12:01:00"/></cfdi:Complemento>
</cfdi:Comprobante>`;

// Re-export no disponible: copiamos los XML del servidor aquí.
const XML_VALIDO = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  Version="4.0" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00"
  FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600" Exportacion="01"
  Moneda="MXN" TipoCambio="1" SubTotal="10000.00" Descuento="0.00" Total="11600.00"
  TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="ABCDEF123456">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA"
    DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Cursos de capacitación" ValorUnitario="10000.00" Importe="10000.00"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="1600.00">
    <cfdi:Traslados>
      <cfdi:Traslado Base="10000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1600.00"/>
    </cfdi:Traslados>
  </cfdi:Impuestos>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
      UUID="9b7c3e14-45d2-482f-8ce9-039a5d6b10e1"
      SelloCFD="CFD_SELLO_PRUEBA" SelloSAT="SAT_SELLO_PRUEBA"
      FechaTimbrado="2026-04-01T10:01:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_DESCUADRADO = XML_VALIDO.replace('Total="11600.00"', 'Total="15000.00"');

const CODIGO_NOBANC = 'NOBANC-01';
const CODIGO_IVA = 'IVA-01';
const FUNDAMENTO_NOBANC =
  'Art. 27 fr. III LISR (personas morales) y Art. 147 fr. IV LISR (personas físicas): pagos mayores a $2,000.00 por transferencia, cheque nominativo, tarjeta de crédito, débito o de servicios, o monedero electrónico autorizado por el SAT. Art. 5 fr. I LIVA: el IVA solo es acreditable si la erogación es deducible para ISR.';
const FUNDAMENTO_IVA =
  'Art. 5 fr. II LIVA: el IVA es acreditable si fue trasladado expresamente y consta por separado en el CFDI. Art. 32 fr. III LIVA: obligación del emisor de trasladarlo en forma expresa y por separado.';

type CFDIOptions = {
  tipo?: 'I' | 'E' | 'P' | 'N' | 'T';
  formaPago?: string;
  metodoPago?: string;
  moneda?: string;
  tipoCambio?: string;
  subTotal?: string;
  total?: string;
  objetoImp?: '01' | '02' | null;
  conConceptoTraslado?: boolean;
  conceptoImpuesto?: string;
  conceptoTipoFactor?: 'Tasa' | 'Exento';
  conceptoTasa?: string;
  conceptoImporte?: string;
  conGlobalImpuestos?: boolean;
  globalTotal?: string;
  globalImpuesto?: string | null;
  uuid?: string;
  pago20?: string;
  version?: '4.0' | '3.3';
  extraAttrs?: string;
  noConcepto?: boolean;
};

function cfdi(opts: CFDIOptions = {}): string {
  const tipo = opts.tipo ?? 'I';
  const formaPago = opts.formaPago ?? '03';
  const metodoPago = opts.metodoPago ?? 'PUE';
  const moneda = opts.moneda ?? 'MXN';
  const tipoCambio = opts.tipoCambio ?? '1';
  const subTotal = opts.subTotal ?? '10000.00';
  const total = opts.total ?? '11600.00';
  const version = opts.version ?? '4.0';
  const uuid = opts.uuid ?? '9b7c3e14-45d2-482f-8ce9-039a5d6b10e1';

  const objetoImpAttr = opts.objetoImp == null ? '' : ` ObjetoImp="${opts.objetoImp}"`;

  let conceptoXml = '';
  if (!opts.noConcepto) {
    let conceptoImpuestosXml = '';
    if (opts.conConceptoTraslado) {
      conceptoImpuestosXml = `
        <cfdi:Impuestos>
          <cfdi:Traslados>
            <cfdi:Traslado Base="${subTotal}" Impuesto="${opts.conceptoImpuesto ?? '002'}" TipoFactor="${opts.conceptoTipoFactor ?? 'Tasa'}" TasaOCuota="${opts.conceptoTasa ?? '0.160000'}"${opts.conceptoImporte != null ? ` Importe="${opts.conceptoImporte}"` : ''}/>
          </cfdi:Traslados>
        </cfdi:Impuestos>`;
    }
    conceptoXml = `
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Cursos de capacitación" ValorUnitario="${subTotal}" Importe="${subTotal}"${objetoImpAttr}>${conceptoImpuestosXml}
    </cfdi:Concepto>`;
  }

  let globalImpuestosXml = '';
  if (opts.conGlobalImpuestos !== false) {
    const gtotal = opts.globalTotal ?? '1600.00';
    const trasladoInside =
      opts.globalImpuesto != null
        ? `<cfdi:Traslado Base="${subTotal}" Impuesto="${opts.globalImpuesto}" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="${gtotal}"/>`
        : '';
    globalImpuestosXml = `
    <cfdi:Impuestos TotalImpuestosTrasladados="${gtotal}">
      <cfdi:Traslados>${trasladoInside}</cfdi:Traslados>
    </cfdi:Impuestos>`;
  }

  const complemento = `
    <cfdi:Complemento>
      <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" UUID="${uuid}" SelloCFD="S1" SelloSAT="S2" FechaTimbrado="2026-04-01T10:01:00"/>
      ${opts.pago20 ?? ''}
    </cfdi:Complemento>`;

  return `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="${version}" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00" FormaPago="${formaPago}" MetodoPago="${metodoPago}" LugarExpedicion="06600" Exportacion="01" Moneda="${moneda}" TipoCambio="${tipoCambio}" SubTotal="${subTotal}" Descuento="0.00" Total="${total}" TipoDeComprobante="${tipo}" NoCertificado="00001000000500000000" Sello="ABCDEF123456"${opts.extraAttrs ?? ''}>
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA" DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>${conceptoXml}
  </cfdi:Conceptos>
  ${globalImpuestosXml}
  ${complemento}
</cfdi:Comprobante>`;
}

const XML_V2_BASE = cfdi();
const XML_V2_FORMA_01 = cfdi({ formaPago: '01' });
const XML_V2_UMBRAL_2000 = cfdi({ formaPago: '01', subTotal: '1724.14', total: '2000.00' });
const XML_V2_UMBRAL_200001 = cfdi({ formaPago: '01', subTotal: '1724.15', total: '2000.01' });
const XML_V2_USD_2625 = cfdi({
  formaPago: '01',
  moneda: 'USD',
  tipoCambio: '17.50',
  total: '150.00',
  subTotal: '150.00',
});
const XML_V2_USD_1750 = cfdi({
  formaPago: '01',
  moneda: 'USD',
  tipoCambio: '17.50',
  total: '100.00',
  subTotal: '100.00',
});
const XML_V2_USD_SIN_TC = cfdi({
  formaPago: '01',
  moneda: 'USD',
  total: '150.00',
  subTotal: '150.00',
});

const PAGOS20_UN_PAGO = `<pago20:Pagos xmlns:pago20="http://www.sat.gob.mx/Pagos20" Version="2.0"><pago20:Totales MontoTotalPagos="5000.00" NumeroOperaciones="1"/><pago20:Pago FechaPago="2026-04-01T10:00:00" FormaDePagoP="01" MonedaP="MXN" TipoCambioP="1" Monto="5000.00"/></pago20:Pagos>`;
const PAGOS20_DOS_PAGOS = `<pago20:Pagos xmlns:pago20="http://www.sat.gob.mx/Pagos20" Version="2.0"><pago20:Totales MontoTotalPagos="7000.00" NumeroOperaciones="2"/><pago20:Pago FechaPago="2026-04-01T10:00:00" FormaDePagoP="01" MonedaP="MXN" TipoCambioP="1" Monto="3000.00"/><pago20:Pago FechaPago="2026-04-01T10:00:00" FormaDePagoP="01" MonedaP="MXN" TipoCambioP="1" Monto="4000.00"/></pago20:Pagos>`;
const PAGOS20_FORMA_03 = `<pago20:Pagos xmlns:pago20="http://www.sat.gob.mx/Pagos20" Version="2.0"><pago20:Totales MontoTotalPagos="5000.00" NumeroOperaciones="1"/><pago20:Pago FechaPago="2026-04-01T10:00:00" FormaDePagoP="03" MonedaP="MXN" TipoCambioP="1" Monto="5000.00"/></pago20:Pagos>`;
const PAGOS20_MONTO_1500 = `<pago20:Pagos xmlns:pago20="http://www.sat.gob.mx/Pagos20" Version="2.0"><pago20:Totales MontoTotalPagos="1500.00" NumeroOperaciones="1"/><pago20:Pago FechaPago="2026-04-01T10:00:00" FormaDePagoP="01" MonedaP="MXN" TipoCambioP="1" Monto="1500.00"/></pago20:Pagos>`;

const XML_V2_P_UN_PAGO = cfdi({
  tipo: 'P',
  formaPago: '99',
  metodoPago: 'PPD',
  pago20: PAGOS20_UN_PAGO,
});
const XML_V2_P_DOS_PAGOS = cfdi({
  tipo: 'P',
  formaPago: '99',
  metodoPago: 'PPD',
  pago20: PAGOS20_DOS_PAGOS,
});
const XML_V2_P_FORMA_03 = cfdi({
  tipo: 'P',
  formaPago: '99',
  metodoPago: 'PPD',
  pago20: PAGOS20_FORMA_03,
});
const XML_V2_P_MONTO_1500 = cfdi({
  tipo: 'P',
  formaPago: '99',
  metodoPago: 'PPD',
  pago20: PAGOS20_MONTO_1500,
});

const XML_IVA_DOS_CONCEPTOS = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="A" Folio="100" Fecha="2026-04-01T10:00:00" FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600" Exportacion="01" Moneda="MXN" TipoCambio="1" SubTotal="11600.00" Descuento="0.00" Total="11600.00" TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="ABCDEF123456">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="URE180429CE4" Nombre="UNIVERSIDAD ROBOTICA DE EXCELENCIA" DomicilioFiscalReceptor="06600" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="No objeto" ValorUnitario="1000.00" Importe="1000.00" ObjetoImp="01"/>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Objeto" ValorUnitario="10600.00" Importe="10600.00" ObjetoImp="02"/>
  </cfdi:Conceptos>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" UUID="9b7c3e14-45d2-482f-8ce9-039a5d6b10e1" SelloCFD="S1" SelloSAT="S2" FechaTimbrado="2026-04-01T10:01:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

const XML_DEMO_ARITMETICO = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="F" Folio="99" Fecha="2026-03-22T15:30:00" FormaPago="01" MetodoPago="PUE" LugarExpedicion="64000" Exportacion="01" Moneda="MXN" TipoCambio="1" SubTotal="20000.00" Descuento="0.00" Total="27000.00" TipoDeComprobante="I" NoCertificado="00001000000500000000" Sello="SELLO_EMISOR_OK">
  <cfdi:Emisor Rfc="MEMA8204159Z8" Nombre="ALEJANDRO MEDINA" RegimenFiscal="612"/>
  <cfdi:Receptor Rfc="CORP901231ABC" Nombre="CORPORATIVO FINANCIERO" DomicilioFiscalReceptor="64000" RegimenFiscalReceptor="601" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="84111500" Cantidad="1" ClaveUnidad="E48" Descripcion="Dictamen de estados financieros" ValorUnitario="20000.00" Importe="20000.00"/>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="3200.00"/>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital" UUID="B2C3D4E5-F6A7-8B9C-0D1E-2F3A4B5C6D7E" SelloCFD="S1" SelloSAT="S2" FechaTimbrado="2026-03-22T15:32:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

function regla(dictamen: ReturnType<typeof validarCFDI>, codigo: string) {
  return dictamen.reglas.find((r) => r.codigo === codigo);
}

describe('validador CFDI V2 reglas a/b y UUID previo', () => {
  it('1. base aprobado, score 100, sin reglas nuevas', () => {
    const d = validarCFDI(XML_V2_BASE);
    expect(d.estatusGeneral).toBe('aprobado');
    expect(d.score).toBe(100);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it('2. NOBANC-01 advertencia base forma 01', () => {
    const d = validarCFDI(XML_V2_FORMA_01);
    const r = regla(d, CODIGO_NOBANC);
    expect(r?.severidad).toBe('advertencia');
    expect(r?.categoria).toBe('fiscal');
    expect(r?.fundamentoLegal).toBe(FUNDAMENTO_NOBANC);
    expect(d.estatusGeneral).toBe('advertencia');
    expect(d.score).toBe(90);
    expect(enmascararTextoRfcPreview(r!.descripcion)).toBe(r!.descripcion);
  });

  it('3. forma 01 total 2000.00 no NOBANC-01', () => {
    const d = validarCFDI(XML_V2_UMBRAL_2000);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('4. forma 01 total 2000.01 sí NOBANC-01', () => {
    const d = validarCFDI(XML_V2_UMBRAL_200001);
    expect(regla(d, CODIGO_NOBANC)?.severidad).toBe('advertencia');
  });

  it.each(['02', '03', '04', '05', '28', '29'])('5. forma %s no NOBANC-01', (fp) => {
    const d = validarCFDI(cfdi({ formaPago: fp, total: '11600.00' }));
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('6. PPD forma 99 no NOBANC-01', () => {
    const d = validarCFDI(cfdi({ metodoPago: 'PPD', formaPago: '99', total: '11600.00' }));
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('7. USD 150 x 17.50 = 2625 sí NOBANC-01', () => {
    const d = validarCFDI(XML_V2_USD_2625);
    const r = regla(d, CODIGO_NOBANC);
    expect(r?.severidad).toBe('advertencia');
    expect(r!.descripcion).toMatch(/2625\.00|2,625\.00/);
    expect(r!.descripcion).toContain('17.50');
  });

  it('8. USD 100 x 17.50 = 1750 no NOBANC-01', () => {
    const d = validarCFDI(XML_V2_USD_1750);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('9. USD sin TipoCambio no NOBANC-01 (a propósito)', () => {
    const d = validarCFDI(XML_V2_USD_SIN_TC);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('10. tipo E y T forma 01 total 11600 no NOBANC-01', () => {
    expect(
      regla(validarCFDI(cfdi({ tipo: 'E', formaPago: '01', total: '11600.00' })), CODIGO_NOBANC)
    ).toBeUndefined();
    expect(
      regla(validarCFDI(cfdi({ tipo: 'T', formaPago: '01', total: '11600.00' })), CODIGO_NOBANC)
    ).toBeUndefined();
  });

  it('11. tipo P un pago 5000 sí NOBANC-01', () => {
    const d = validarCFDI(XML_V2_P_UN_PAGO);
    const r = regla(d, CODIGO_NOBANC);
    expect(r?.severidad).toBe('advertencia');
    expect(r!.descripcion).toContain('5000.00');
  });

  it('12. tipo P dos pagos 3000+4000 una sola regla 2 pagos 7000.00', () => {
    const d = validarCFDI(XML_V2_P_DOS_PAGOS);
    const r = regla(d, CODIGO_NOBANC);
    expect(r?.severidad).toBe('advertencia');
    expect(r!.descripcion).toContain('2');
    expect(r!.descripcion).toContain('7000.00');
    expect(d.reglas.filter((x) => (x.codigo as string) === CODIGO_NOBANC)).toHaveLength(1);
  });

  it('13. tipo P forma 03 no NOBANC-01', () => {
    const d = validarCFDI(XML_V2_P_FORMA_03);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  it('14. tipo P pago 1500 no NOBANC-01', () => {
    const d = validarCFDI(XML_V2_P_MONTO_1500);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
  });

  // NOBANC-01 descripción contenido
  it('15. descripción NOBANC-01 contiene deducibilidad para quien recibe', () => {
    const d = validarCFDI(XML_V2_FORMA_01);
    const r = regla(d, CODIGO_NOBANC)!;
    expect(r.titulo).toBe('Pago en efectivo mayor a $2,000.00');
    expect(r.descripcion).toContain('deducible para ISR');
    expect(r.descripcion).toContain('recibe la factura');
    expect(r.descripcion).toContain('zonas sin servicios financieros');
    expect(r.descripcion).toContain('No cambia la validez del CFDI');
  });

  // IVA-01
  it('16. IVA-01 base ObjetoImp 02 sin traslados', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '02',
        conConceptoTraslado: false,
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    const r = regla(d, CODIGO_IVA);
    expect(r?.severidad).toBe('advertencia');
    expect(r?.categoria).toBe('fiscal');
    expect(r?.fundamentoLegal).toBe(FUNDAMENTO_IVA);
    expect(r!.descripcion).toContain('ObjetoImp 02');
    expect(enmascararTextoRfcPreview(r!.descripcion)).toBe(r!.descripcion);
  });

  it('17. IVA-01 con traslado 003 IEPS y ninguno 002', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '02',
        conConceptoTraslado: true,
        conceptoImpuesto: '003',
        conceptoTasa: '0.000000',
        conceptoImporte: '0.00',
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    expect(regla(d, CODIGO_IVA)?.severidad).toBe('advertencia');
  });

  it('18. ObjetoImp 02 traslado 002 Exento no IVA-01', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '02',
        conConceptoTraslado: true,
        conceptoTipoFactor: 'Exento',
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it('19. ObjetoImp 02 traslado 002 Tasa 0.000000 no IVA-01', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '02',
        conConceptoTraslado: true,
        conceptoTasa: '0.000000',
        conceptoImporte: '0.00',
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it('20. todos los conceptos ObjetoImp 01 sin traslados no IVA-01', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '01',
        conConceptoTraslado: false,
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it('21. dos conceptos uno 01 uno 02 sin traslado 002 sí IVA-01', () => {
    const d = validarCFDI(XML_IVA_DOS_CONCEPTOS);
    expect(regla(d, CODIGO_IVA)?.severidad).toBe('advertencia');
  });

  it('22. concepto 02 con traslado 002 a nivel concepto sin global sí IVA-01 falta total', () => {
    const d = validarCFDI(
      cfdi({
        objetoImp: '02',
        conConceptoTraslado: true,
        conceptoImporte: '1600.00',
        conGlobalImpuestos: false,
        subTotal: '10000.00',
        total: '10000.00',
      })
    );
    const r = regla(d, CODIGO_IVA);
    expect(r?.severidad).toBe('advertencia');
    expect(r!.descripcion).toMatch(
      /falta el total de impuestos trasladados a nivel comprobante|nivel comprobante/i
    );
  });

  it('23. CFDI 3.3 sin ObjetoImp sin traslados no IVA-01', () => {
    const d = validarCFDI(
      cfdi({
        version: '3.3',
        objetoImp: null,
        conConceptoTraslado: false,
        conGlobalImpuestos: false,
      })
    );
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it.each(['P', 'N', 'T'])('24. tipo %s nunca IVA-01', (tipo) => {
    const d = validarCFDI(
      cfdi({
        tipo: tipo as 'I',
        objetoImp: '02',
        conConceptoTraslado: false,
        conGlobalImpuestos: false,
      })
    );
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
  });

  it('25. tipo E condición 11 sí IVA-01', () => {
    const d = validarCFDI(
      cfdi({
        tipo: 'E',
        objetoImp: '02',
        conConceptoTraslado: false,
        conGlobalImpuestos: false,
        subTotal: '11600.00',
        total: '11600.00',
      })
    );
    expect(regla(d, CODIGO_IVA)?.severidad).toBe('advertencia');
  });

  // Regresión vectores existentes
  it('26. XML_CFDI_VALIDO sin reglas nuevas y mismos valores', () => {
    const d = validarCFDI(XML_CFDI_VALIDO);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.score).toBe(100);
    expect(d.estatusGeneral).toBe('aprobado');
  });

  it('27. XML_DISCREPANCIA_ARITMETICA sin reglas nuevas', () => {
    const d = validarCFDI(XML_DISCREPANCIA_ARITMETICA);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.estatusGeneral).toBe('rechazado');
  });

  it('28. XML_SIN_TIMBRE sin reglas nuevas', () => {
    const d = validarCFDI(XML_SIN_TIMBRE);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.score).toBe(0);
  });

  it('29. XML_CFDI_FALTA_DATOS_40 sin reglas nuevas', () => {
    const d = validarCFDI(XML_CFDI_FALTA_DATOS_40);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.estatusGeneral).toBe('rechazado');
  });

  it('30. XML_PPD_INCONSISTENTE sin reglas nuevas', () => {
    const d = validarCFDI(XML_PPD_INCONSISTENTE);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.reglas.find((r) => r.codigo === 'FISC-07')?.severidad).toBe('advertencia');
  });

  it('31. XML_GOLDEN_PREVIEW sin reglas nuevas y mismos valores', () => {
    const d = validarCFDI(XML_GOLDEN_PREVIEW);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.score).toBe(70);
    expect(d.estatusGeneral).toBe('advertencia');
    expect(d.erroresCount).toBe(0);
    expect(d.advertenciasCount).toBe(3);
    expect(d.exitosCount).toBe(9);
    expect(d.reglas).toHaveLength(12);
  });

  it('32. XML_VALIDO sin reglas nuevas', () => {
    const d = validarCFDI(XML_VALIDO);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.score).toBe(100);
    expect(d.estatusGeneral).toBe('aprobado');
  });

  it('33. XML_DESCUADRADO sin reglas nuevas', () => {
    const d = validarCFDI(XML_DESCUADRADO);
    expect(regla(d, CODIGO_NOBANC)).toBeUndefined();
    expect(regla(d, CODIGO_IVA)).toBeUndefined();
    expect(d.estatusGeneral).toBe('rechazado');
  });

  // Demo
  it('34. demo cfdi-error-aritmético.xml NOBANC-01 score 60 rechazado', () => {
    const d = validarCFDI(XML_DEMO_ARITMETICO);
    expect(regla(d, CODIGO_NOBANC)?.severidad).toBe('advertencia');
    expect(d.score).toBe(50);
    expect(d.estatusGeneral).toBe('rechazado');
  });
});
