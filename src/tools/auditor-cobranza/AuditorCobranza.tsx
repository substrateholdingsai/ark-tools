// src/tools/auditor-cobranza/AuditorCobranza.tsx

import { useState, useMemo, useCallback } from 'react';
import { Download, FileText, Copy, RotateCcw, ShieldCheck, Check } from 'lucide-react';
import { useAuth } from '@/hooks';
import { apiClient } from '@/lib/apiClient';
import { Button, Card, Chip } from '@/components/ds';
import { COMPARADORES_CONTRATO_CRM } from '@/data/comparadores-contrato-crm';
import { calcularDictamenCobranza } from './lib/calcularDictamen';
import { descargarCSV, descargarTXT, copiarTXT } from './lib/exportarDictamenCobranza';
import type { EstadoDictamen } from './types';
import {
  ResumenAuditoriaDome,
  ComparadorCard,
  SeccionConductasAccordion,
  ListaDetallesDictamen,
} from './components';

interface AuditorCobranzaProps {
  onBack?: () => void;
}

export default function AuditorCobranza({ onBack }: AuditorCobranzaProps) {
  // Estado de comparadores
  const [respuestasComparadores, setRespuestasComparadores] = useState<
    Record<string, EstadoDictamen>
  >({});
  const [notasComparadores, setNotasComparadores] = useState<Record<string, string>>({});

  // Estado de conductas
  const [conductasDetectadas, setConductasDetectadas] = useState<string[]>([]);

  // Datos del auditor
  const [cliente, setCliente] = useState('');
  const [revisor, setRevisor] = useState('');
  const [notasAuditor, setNotasAuditor] = useState('');
  const [copiado, setCopiado] = useState(false);

  // Contexto Multi-Tenant y Ledger
  const { tenantId, tenantName } = useAuth();
  const [guardandoLedger, setGuardandoLedger] = useState(false);
  const [hashGenerado, setHashGenerado] = useState<string | null>(null);
  const [errorLedger, setErrorLedger] = useState('');

  // Normalizar respuestas junto con notas para el dictamen
  const respuestasConNotas = useMemo(() => {
    const mapa: Record<string, { estado: EstadoDictamen; nota?: string }> = {};
    for (const [id, estado] of Object.entries(respuestasComparadores)) {
      mapa[id] = {
        estado,
        nota: notasComparadores[id],
      };
    }
    return mapa;
  }, [respuestasComparadores, notasComparadores]);

  // Calcular dictamen
  const dictamen = useMemo(() => {
    return calcularDictamenCobranza({
      cliente,
      revisor,
      fecha: new Date().toISOString(),
      respuestasComparadores: respuestasConNotas,
      conductasDetectadas,
      notas: notasAuditor,
      incluirComparadores: true,
      incluirConductas: conductasDetectadas.length > 0,
    });
  }, [cliente, revisor, respuestasConNotas, conductasDetectadas, notasAuditor]);

  // Handlers
  const handleEstadoComparador = useCallback((id: string, estado: EstadoDictamen) => {
    setRespuestasComparadores((prev) => ({ ...prev, [id]: estado }));
  }, []);

  const handleNotaComparador = useCallback((id: string, nota: string) => {
    setNotasComparadores((prev) => ({ ...prev, [id]: nota }));
  }, []);

  const handleToggleConducta = useCallback((id: string) => {
    setConductasDetectadas((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }, []);

  const handleReset = useCallback(() => {
    setRespuestasComparadores({});
    setNotasComparadores({});
    setConductasDetectadas([]);
    setCliente('');
    setRevisor('');
    setNotasAuditor('');
    setHashGenerado(null);
  }, []);

  const handleCopiar = useCallback(async () => {
    await copiarTXT(dictamen);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }, [dictamen]);

  const handleGuardarLedger = useCallback(async () => {
    if (!tenantId) {
      setErrorLedger('Inicia sesión y selecciona un despacho para guardar el dictamen.');
      return;
    }
    setGuardandoLedger(true);
    setErrorLedger('');
    try {
      const esBloqueado = dictamen.resumen.nivel === 'CRITICO' || dictamen.resumen.criticos > 0;
      const res = await apiClient.ledger.addEntry({
        tenant_id: tenantId,
        caso_id: cliente.trim() || 'Auditoria-General',
        conducta_id:
          conductasDetectadas.length > 0 ? conductasDetectadas.join(',') : 'CONTRATO-CRM',
        estado: esBloqueado ? 'BLOQUEADO' : 'PERMITIDO',
      });
      setHashGenerado(res.hash_sha256);
    } catch (err) {
      console.error('[Ledger] No se pudo sellar el dictamen en D1:', err);
      setErrorLedger(err instanceof Error ? err.message : 'No se pudo guardar el dictamen.');
    } finally {
      setGuardandoLedger(false);
    }
  }, [tenantId, cliente, conductasDetectadas, dictamen.resumen.nivel, dictamen.resumen.criticos]);

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      {onBack && <Button onClick={onBack}>← Volver al dashboard</Button>}

      <header className="space-y-3 border-b border-ds-hairline pb-6">
        <div className="flex flex-wrap gap-2">
          <Chip>Fase D • Compliance</Chip>
          <Chip>Auditoría de Cobranza</Chip>
          <Chip>12 Comparadores + 43 Conductas</Chip>
        </div>
        <h1 className="font-sans text-3xl font-bold text-ink md:text-5xl">
          Auditoría Legal de Cobranza
        </h1>
        <p className="max-w-[640px] text-sm leading-6 text-muted">
          Evalúe la consistencia entre contrato y CRM, detecte conductas de riesgo y genere un
          dictamen exportable con fundamento legal.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <Card>
            <h3 className="mb-4 font-sans text-base font-semibold text-ink">DATOS DEL AUDITOR</h3>
            <div className="space-y-3">
              <input
                type="text"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Cliente / Empresa auditada"
                className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm text-ink focus:border-ds-primary focus:outline-none"
              />
              <input
                type="text"
                value={revisor}
                onChange={(e) => setRevisor(e.target.value)}
                placeholder="Nombre del revisor"
                className="h-10 w-full rounded-md border border-ds-border-input bg-surface px-3 text-sm text-ink focus:border-ds-primary focus:outline-none"
              />
              <textarea
                value={notasAuditor}
                onChange={(e) => setNotasAuditor(e.target.value)}
                placeholder="Notas generales del auditor..."
                rows={3}
                className="w-full resize-none rounded-md border border-ds-border-input bg-surface px-3 py-2 text-sm text-ink focus:border-ds-primary focus:outline-none"
              />
            </div>
          </Card>

          <ResumenAuditoriaDome resumen={dictamen.resumen} cliente={cliente} revisor={revisor} />

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => descargarCSV(dictamen)} className="flex-1">
              <Download size={14} />
              CSV
            </Button>
            <Button onClick={() => descargarTXT(dictamen)} className="flex-1">
              <FileText size={14} />
              TXT
            </Button>
            <Button onClick={handleCopiar} className="flex-1">
              <Copy size={14} />
              {copiado ? 'Copiado' : 'Copiar'}
            </Button>
          </div>

          <Button
            variant="primary"
            onClick={handleGuardarLedger}
            disabled={guardandoLedger}
            fullWidth
          >
            <ShieldCheck size={14} />
            {guardandoLedger ? 'Registrando en D1...' : 'Registrar en Ledger (D1)'}
          </Button>

          {errorLedger && (
            <p
              role="alert"
              className="rounded-md border border-ds-error bg-surface p-3 text-xs text-ds-error"
            >
              {errorLedger}
            </p>
          )}

          {hashGenerado && (
            <Card className="animate-fadeIn border-ds-success font-mono text-xs">
              <div className="mb-2 flex items-center gap-2 font-sans text-sm font-semibold text-ink">
                <Check size={14} className="text-ds-success" />
                <span>Dictamen Registrado en Ledger ({tenantName})</span>
              </div>
              <div className="break-all rounded-md border border-ds-hairline bg-ds-canvas p-2 text-ds-success">
                SHA-256: {hashGenerado}
              </div>
            </Card>
          )}

          <Button onClick={handleReset} fullWidth>
            <RotateCcw size={14} />
            Reiniciar Evaluación
          </Button>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-sans text-lg font-semibold text-ink">Contrato vs CRM</h2>
                <p className="mt-1 text-xs text-muted">
                  12 comparadores • Sección VIII — Eje de Gravedad
                </p>
              </div>
              <Chip className="text-ds-error">CRÍTICO</Chip>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {COMPARADORES_CONTRATO_CRM.map((comp) => (
                <ComparadorCard
                  key={comp.id}
                  id={comp.id}
                  codigo={comp.codigo}
                  campo={comp.campo}
                  pregunta={comp.pregunta}
                  riesgo={comp.riesgo}
                  fundamento={comp.fundamento}
                  impactoContable={comp.impactoContable}
                  recomendacion={comp.recomendacion}
                  estado={respuestasComparadores[comp.id] ?? 'SIN_DATO'}
                  nota={notasComparadores[comp.id] ?? ''}
                  onEstadoChange={(estado) => handleEstadoComparador(comp.id, estado)}
                  onNotaChange={(nota) => handleNotaComparador(comp.id, nota)}
                />
              ))}
            </div>
          </Card>

          <SeccionConductasAccordion
            conductasDetectadas={conductasDetectadas}
            onToggleConducta={handleToggleConducta}
          />

          <ListaDetallesDictamen detalles={dictamen.detalles} />
        </div>
      </div>
    </main>
  );
}

export { AuditorCobranza };
