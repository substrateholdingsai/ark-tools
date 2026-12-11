export type ModuloId =
  'nomina-laboral' | 'impuestos' | 'cfdi-sat' | 'finanzas-cobros' | 'compliance';

export interface Modulo {
  id: ModuloId;
  etiqueta: string;
  titulo: string;
  descripcion: string;
}

export const MODULOS: Modulo[] = [
  {
    id: 'nomina-laboral',
    etiqueta: 'Nómina y laboral',
    titulo: 'Nómina y laboral',
    descripcion:
      'Nómina, cuotas IMSS, ISN estatal y finiquitos con fundamento en LISR, LSS, LFT y leyes de hacienda estatales.',
  },
  {
    id: 'impuestos',
    etiqueta: 'Impuestos',
    titulo: 'Impuestos',
    descripcion: 'Pagos provisionales, actualización y recargos, y retenciones estatales.',
  },
  {
    id: 'cfdi-sat',
    etiqueta: 'CFDI y SAT',
    titulo: 'CFDI y SAT',
    descripcion:
      'Conversión, validación, conciliación y auditoría de comprobantes fiscales, y timbrado en preview.',
  },
  {
    id: 'finanzas-cobros',
    etiqueta: 'Finanzas y cobros',
    titulo: 'Finanzas y cobros',
    descripcion: 'Links de pago, cobro con CoDi, leasing y balance comparativo.',
  },
  {
    id: 'compliance',
    etiqueta: 'Compliance y defensa',
    titulo: 'Compliance y defensa',
    descripcion: 'Defensa ante SAT e IMSS, auditoría legal, REPSE y prevención de lavado.',
  },
];
