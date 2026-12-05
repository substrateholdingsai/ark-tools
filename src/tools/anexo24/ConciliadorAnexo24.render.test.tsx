import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ConciliadorAnexo24 } from './ConciliadorAnexo24';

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

const XML_CATALOGO = `<?xml version="1.0" encoding="UTF-8"?>
<catalogocuentas:Catalogo xmlns:catalogocuentas="http://www.sat.gob.mx/esquemas/ContabilidadE/1_3/CatalogoCuentas"
  Version="1.3" RFC="ABC120315XYZ" Mes="03" Anio="2026">
  <catalogocuentas:Ctas CodAgrup="105.01" NumCta="1105-01-001" Desc="Clientes Locales Monterrey" SubCtaDe="1105" Nivel="2" Naturaleza="D"/>
  <catalogocuentas:Ctas CodAgrup="401.01" NumCta="4101-01-001" Desc="Ventas Servicios Cloud 16%" SubCtaDe="4101" Nivel="2" Naturaleza="A"/>
  <catalogocuentas:Ctas CodAgrup="208.01" NumCta="2108-01-001" Desc="IVA Trasladado Efectivamente Cobrado" SubCtaDe="2108" Nivel="2" Naturaleza="A"/>
</catalogocuentas:Catalogo>`;

const METADATA = `Uuid~RfcEmisor~NombreEmisor~RfcReceptor~NombreReceptor~RfcPac~FechaEmision~FechaCertificacionSat~Monto~EfectoComprobante~Estatus~FechaCancelacion
9B7C3E14-45D2-482F-8CE9-039A5D6B10E1~DES850101XYZ~DESARROLLO SA~CORP901231ABC~CORP DEL NORTE~PAC01~2026-03-10~2026-03-10~49880.00~I~1~
5E2B910A-33C1-4D90-BA12-70FD18CE5821~MEMA8204159Z8~ALEJANDRO MEDINA~CORP901231ABC~CORP DEL NORTE~PAC01~2026-03-12~2026-03-12~29493.34~I~Vigente~
C3A1098F-E24D-4A8E-9543-0BC837482DA9~DES850101XYZ~DESARROLLO SA~CORP901231ABC~CORP DEL NORTE~PAC01~2026-03-14~2026-03-14~5800.00~E~0~2026-03-15T10:00:00
`;

function archivo(contenido: string, nombre: string, tipo: string) {
  const file = new File([contenido], nombre, { type: tipo });
  Object.defineProperty(file, 'text', { value: async () => contenido });
  return file;
}

describe('ConciliadorAnexo24 cifras visibles', () => {
  it('muestra el cuadre de las fuentes cargadas', async () => {
    const user = userEvent.setup();
    const { container } = render(<ConciliadorAnexo24 />);
    const inputs = container.querySelectorAll<HTMLInputElement>('input[type="file"]');
    expect(inputs).toHaveLength(3);
    await user.upload(inputs[0]!, archivo(XML_CFDI_VALIDO, 'validador.xml', 'text/xml'));
    expect(await screen.findByText('1 XMLs')).toBeVisible();
    await user.upload(inputs[1]!, archivo(METADATA, 'metadata-sat.txt', 'text/plain'));
    expect(await screen.findByText('3 Folios')).toBeVisible();
    await user.upload(inputs[2]!, archivo(XML_CATALOGO, 'catalogo-anexo24.xml', 'text/xml'));
    expect(await screen.findByText('22 Cuentas')).toBeVisible();

    expect(screen.getByText('CUADRADO (Debe = Haber)')).toBeVisible();
    expect(screen.getByText('Conciliación Cuadrada al Centavo')).toBeVisible();
    expect(screen.getByText('$0.00 MXN')).toBeVisible();
    expect(screen.getByText('1 vigentes a contabilizar')).toBeVisible();
    expect(
      screen.getByText((_text, element) => element?.textContent?.trim() === '0 / 1')
    ).toBeVisible();
    expect(screen.getAllByText('$11,600.00').length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText('Pólizas Sugeridas (1)')).toBeVisible();
    expect(screen.getByText('Matriz Anexo 24 (3)')).toBeVisible();
    expect(screen.getByText('Canceladas SAT (0)')).toBeVisible();
    const table = screen.getByRole('table');
    expect(within(table).getByText('$10,000.00')).toBeVisible();
    expect(within(table).getByText('$1,600.00')).toBeVisible();
  });
});
