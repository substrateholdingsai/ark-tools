import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ConversorXML } from './ConversorXML';

const XML_CFDI_INGRESO_40 = `<?xml version="1.0" encoding="utf-8"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  Version="4.0" Serie="F" Folio="1042" Fecha="2026-03-15T10:30:00"
  FormaPago="03" MetodoPago="PUE" LugarExpedicion="06600"
  Moneda="MXN" TipoCambio="1" SubTotal="10000.00" Descuento="500.00" Total="11020.00"
  TipoDeComprobante="I">
  <cfdi:Emisor Rfc="EKU9003173C9" Nombre="ESCUELA KEMPER URGATE" RegimenFiscal="601"/>
  <cfdi:Receptor Rfc="XAXX010101000" Nombre="PUBLICO EN GENERAL &amp; ASOCIADOS" RegimenFiscalReceptor="616" UsoCFDI="G03"/>
  <cfdi:Conceptos>
    <cfdi:Concepto ClaveProdServ="80141600" Cantidad="1" ClaveUnidad="E48" Descripcion="Servicios de consultoría contable" ValorUnitario="10000.00" Importe="10000.00" Descuento="500.00">
      <cfdi:Impuestos>
        <cfdi:Traslados>
          <cfdi:Traslado Base="9500.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1520.00"/>
        </cfdi:Traslados>
      </cfdi:Impuestos>
    </cfdi:Concepto>
  </cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="1520.00">
    <cfdi:Traslados>
      <cfdi:Traslado Base="9500.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="1520.00"/>
    </cfdi:Traslados>
  </cfdi:Impuestos>
  <cfdi:Complemento>
    <tfd:TimbreFiscalDigital xmlns:tfd="http://www.sat.gob.mx/TimbreFiscalDigital"
      UUID="4D4A47E8-5EE5-4D5C-B28F-09D8369C95BA"
      FechaTimbrado="2026-03-15T10:32:00"/>
  </cfdi:Complemento>
</cfdi:Comprobante>`;

describe('ConversorXML cifras visibles', () => {
  it('muestra el consolidado del XML cargado', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConversorXML />);
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();
    await user.upload(
      input!,
      new File([XML_CFDI_INGRESO_40], 'conversor.xml', { type: 'text/xml' })
    );

    expect(await screen.findByText('Consolidado del Lote')).toBeVisible();
    expect(screen.getByText('1 / 1 CFDI')).toBeVisible();
    expect(screen.getByText('1 Ingreso')).toBeVisible();
    expect(screen.getAllByText('$11,020.00').length).toBeGreaterThan(0);
    expect(screen.getAllByText('$10,000.00').length).toBeGreaterThan(0);
    expect(screen.getByText('$500.00')).toBeVisible();
    expect(screen.getAllByText('$1,520.00').length).toBeGreaterThan(0);
    expect(screen.getByText('$0.00')).toBeVisible();
    expect(screen.getByText('Mostrando', { exact: false })).toHaveTextContent(
      'Mostrando 1 de 1 comprobantes cargados'
    );
  });
});
