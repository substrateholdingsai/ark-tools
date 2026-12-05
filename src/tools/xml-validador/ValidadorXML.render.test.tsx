import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ValidadorXML } from './ValidadorXML';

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

describe('ValidadorXML cifras visibles', () => {
  it('muestra el dictamen del XML cargado', async () => {
    const user = userEvent.setup();
    const { container } = render(<ValidadorXML />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    await user.upload(input!, new File([XML_CFDI_VALIDO], 'validador.xml', { type: 'text/xml' }));

    expect(await screen.findByText('Resumen de revisión interna')).toBeVisible();
    expect(screen.getByText('1 XML REVISADOS')).toBeVisible();
    expect(screen.getByText('100 / 100')).toBeVisible();
    expect(screen.getByText('1 Aprobados')).toBeVisible();
    expect(screen.getAllByText('100%').length).toBeGreaterThan(0);
    expect(screen.getByText('Archivos revisados').parentElement).toHaveTextContent(
      'Archivos revisados1'
    );
    expect(screen.getByText('Errores de validación').parentElement).toHaveTextContent(
      'Errores de validación0'
    );
    expect(screen.getByText('Advertencias del motor').parentElement).toHaveTextContent(
      'Advertencias del motor0'
    );
    expect(screen.getByText('Sin errores detectados')).toBeVisible();
    expect(screen.getByText('$11,600.00')).toBeVisible();
    expect(screen.getByText('Mostrando', { exact: false })).toHaveTextContent(
      'Mostrando 1 de 1 comprobantes auditados'
    );
  });
});
