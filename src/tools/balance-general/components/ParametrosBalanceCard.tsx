import { useState } from 'react';
import { Upload } from 'lucide-react';

interface Props {
  onFile: (file: File) => void;
  ejercicioActual: string;
  ejercicioAnterior: string;
  onChange: (ea: string, ean: string) => void;
}

export function ParametrosBalanceCard({
  onFile,
  ejercicioActual,
  ejercicioAnterior,
  onChange,
}: Props) {
  const [drag, setDrag] = useState(false);

  return (
    <div className="rounded-lg border border-line bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-sans text-sm font-bold text-ds-primary">Parámetros</h3>
          <p className="mt-1 font-sans text-sm text-muted">
            Carga balanza CSV/Excel (XLSX/XLS/CSV) o captura manual posterior.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={ejercicioActual}
            onChange={(e) => onChange(e.target.value, ejercicioAnterior)}
            placeholder="Ejercicio Actual (ej. 2026)"
            className="h-10 rounded-md border border-line bg-surface px-3 font-sans text-sm text-ink outline-none focus:border-ds-primary"
          />
          <input
            value={ejercicioAnterior}
            onChange={(e) => onChange(ejercicioActual, e.target.value)}
            placeholder="Ejercicio Anterior (ej. 2025)"
            className="h-10 rounded-md border border-line bg-surface px-3 font-sans text-sm text-ink outline-none focus:border-ds-primary"
          />
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onFile(f);
        }}
        className={`relative mt-4 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 transition-colors ${
          drag ? 'border-ds-primary bg-ds-primary-tint' : 'border-line'
        }`}
      >
        <input
          type="file"
          accept=".csv,.xlsx,.xls"
          className="absolute inset-0 opacity-0"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
        <Upload className="text-ds-primary" size={28} />
        <p className="font-sans text-sm text-ink">
          Arrastra tu archivo o selecciona desde tu equipo
        </p>
        <label className="cursor-pointer rounded-full bg-ds-primary px-4 py-2 font-sans text-xs font-bold text-white transition-colors hover:bg-ds-primary-hover">
          Seleccionar archivo
        </label>
        <p className="font-sans text-xs text-muted">Formatos: CSV, XLSX, XLS</p>
      </div>
    </div>
  );
}
