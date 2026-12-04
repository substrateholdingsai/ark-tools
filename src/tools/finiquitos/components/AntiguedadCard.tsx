import { Card, DataTile } from '@/components/ds';
import type { ResultadoFiniquito } from '../types';
import { SMG_VIGENTE, TOPE_PRIMA_ANTIGUEDAD } from '../lib/calcularFiniquito';

interface Props {
  resultado: ResultadoFiniquito;
}
export const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

export function AntiguedadCard({ resultado }: Props) {
  const {
    diasAntiguedad,
    aniosExactos,
    aniosCompletos,
    diasTrabajadosAnio,
    tablaVacaciones,
    salarioMensual,
    salarioTope,
  } = resultado;
  const partes = descomponerAntiguedad(diasAntiguedad);
  const estaTopado = salarioTope < salarioMensual / 30.4;
  const anioServicio = aniosCompletos + 1;
  return (
    <Card>
      <h2 className="font-sans text-xl font-semibold text-ink">Antigüedad</h2>
      <p className="mt-1 font-sans text-sm text-muted">
        Base para vacaciones (Art. 76), aguinaldo (Art. 87) y prima de antigüedad (Art. 162).
      </p>
      <span className="mt-2 inline-flex font-sans text-xs font-medium text-muted">
        Art. 162 LFT
      </span>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <DataTile label="Años" value={<span className="text-2xl font-bold">{partes.anios}</span>} />
        <DataTile
          label="Meses"
          value={<span className="text-2xl font-bold">{partes.meses}</span>}
        />
        <DataTile label="Días" value={<span className="text-2xl font-bold">{partes.dias}</span>} />
      </div>
      <div className="mt-4 flex flex-wrap justify-between gap-2 rounded-md bg-ds-canvas px-4 py-3 font-sans text-sm">
        <span className="font-medium text-muted">Días totales de servicio</span>
        <span className="font-semibold tabular-nums text-ink">
          {diasAntiguedad.toLocaleString('es-MX')} días{' '}
          <span className="font-normal text-muted">({aniosExactos.toFixed(2)} años exactos)</span>
        </span>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DataTile
          label="Año de Servicio en Curso"
          value={`${anioServicio} ${anioServicio === 1 ? 'año' : 'años'} · ${aniosCompletos === 0 ? 'Primer año de servicio.' : `${aniosCompletos} ${aniosCompletos === 1 ? 'aniversario cumplido' : 'aniversarios cumplidos'}.`} `}
        />
        <DataTile
          label="Días de Vacaciones por Ley"
          value={`${tablaVacaciones} días/año · Tabla vigente Vacaciones Dignas 2023. · Art. 76 LFT`}
        />
        <DataTile
          label="Días en Año de Servicio"
          value={`${diasTrabajadosAnio} días · Base para vacaciones y aguinaldo proporcional. · Arts. 79 y 87 LFT`}
        />
        <DataTile
          label="Salario Tope (Art. 486)"
          value={`$${salarioTope.toFixed(2)} /día · ${estaTopado ? 'El salario real excede el tope legal. Prima de antigüedad calculada sobre el tope.' : 'El salario real está por debajo del tope. Se usa el salario real.'}`}
        />
      </div>
      <div className="mt-4 rounded-md border border-ds-hairline bg-ds-canvas p-4 font-sans text-xs leading-normal text-muted">
        <strong className="text-ink">Nota sobre el tope (Art. 486 LFT):</strong> La prima de
        antigüedad se calcula sobre el salario diario topado a{' '}
        <strong className="tabular-nums text-ink">${TOPE_PRIMA_ANTIGUEDAD.toFixed(2)}</strong> (2×
        salario mínimo general de{' '}
        <strong className="tabular-nums text-ink">${SMG_VIGENTE.toFixed(2)}</strong>). Si el salario
        real es superior, el excedente no se considera para este concepto.
      </div>
    </Card>
  );
}

function descomponerAntiguedad(diasTotales: number) {
  if (diasTotales <= 0) return { anios: 0, meses: 0, dias: 0 };
  const anios = Math.floor(diasTotales / 365);
  const resto = diasTotales - anios * 365;
  const meses = Math.floor(resto / 30);
  return { anios, meses, dias: resto - meses * 30 };
}
