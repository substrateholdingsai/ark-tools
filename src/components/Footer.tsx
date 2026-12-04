/**
 * Footer
 *
 * Footer institucional optimizado para ARK LEDGER.
 * Incluye propuesta de valor fiscal/financiera, soporte empresarial directo,
 * garantías de privacidad de datos, directorio de herramientas y descargo legal.
 */

import { useState } from 'react';
import { Mail, MessageSquare, ShieldCheck, Lock, ExternalLink, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { BrandLogo } from './brand';
import { currentBrand } from '@/config/brand';
import type { BrandConfig } from '@/config/brand/types';
import type { LegalDocId } from '@/data/compliance-legal';
import { LegalComplianceModal } from './LegalComplianceModal';
import { Card, Chip } from './ds';

interface FooterProps {
  className?: string;
  onSelectTool?: (toolId: any) => void;
  brand?: BrandConfig;
}

export function Footer({ className, onSelectTool, brand = currentBrand }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocId | null>(null);

  return (
    <footer className={cn('border-t border-ds-hairline bg-surface text-ink', className)}>
      {/* ─────────────────────────────────────────────────────────────
          BLOQUE SUPERIOR: CONFIANZA & PRIVACIDAD
      ───────────────────────────────────────────────────────────── */}
      <div className="border-b border-ds-hairline bg-ds-canvas">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 py-6 text-center md:flex-row md:px-10 md:text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-ds-hairline bg-surface text-ds-primary">
              <Lock size={20} />
            </div>
            <div>
              <div className="font-sans text-sm font-semibold text-ink">
                Privacidad & Confidencialidad Fiscal Garantizada
              </div>
              <p className="font-sans text-xs text-muted">{currentBrand.footer.confidenceNotice}</p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
            <Chip className="text-ds-success">
              <CheckCircle2 size={13} />
              {currentBrand.footer.complianceBadge}
            </Chip>
            <Chip>
              <ShieldCheck size={13} />
              Cotejo Art. 69-B CFF
            </Chip>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          BLOQUE PRINCIPAL: COLUMNAS DE INFORMACIÓN Y NAVEGACIÓN
      ───────────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-[1280px] px-6 py-12 md:px-10 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5 lg:gap-8">
          {/* Columna 1 & 2: Identidad y Contacto Directo */}
          <div className="space-y-5 lg:col-span-2">
            <div className="flex items-center gap-3">
              <BrandLogo size={42} />
              <div>
                <div className="font-sans text-base font-semibold text-ink">
                  {currentBrand.brandName}
                </div>
                <div className="mt-0.5 font-sans text-xs font-medium text-muted">
                  {currentBrand.tagline}
                </div>
              </div>
            </div>

            <p className="max-w-[380px] font-sans text-sm leading-normal text-muted">
              {currentBrand.description}
            </p>

            {/* Tarjeta de Soporte y Contacto Directo */}
            <div className="pt-2">
              <div className="mb-3 font-sans text-xs font-semibold text-ink">
                Mesa de Ayuda & Atención Institucional
              </div>
              <div className="space-y-2.5">
                <a
                  href={`mailto:${currentBrand.supportEmail}`}
                  className="group flex min-h-10 items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3 font-sans text-sm font-medium text-ink transition hover:border-ds-primary"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-ds-primary">
                    <Mail size={15} />
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-medium text-muted">Correo de Soporte</div>
                    <div className="truncate font-semibold text-ink">
                      {currentBrand.supportEmail}
                    </div>
                  </div>
                </a>

                <a
                  href={currentBrand.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-10 items-center gap-3 rounded-md border border-ds-hairline bg-ds-canvas p-3 font-sans text-sm font-medium text-ink transition hover:border-ds-primary"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface text-ds-success">
                    <MessageSquare size={15} />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-muted">WhatsApp Directo</div>
                    <div className="flex items-center gap-1 font-semibold text-ds-success">
                      {currentBrand.supportPhone}
                      <ExternalLink size={11} className="opacity-70" />
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Columna 3: Herramientas Fiscales & Nómina */}
          <div className="space-y-4">
            <h4 className="border-b border-ds-hairline pb-2 font-sans text-sm font-semibold text-ink">
              Fiscal & Nómina
            </h4>
            <ul className="space-y-2.5 font-sans text-sm text-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('isn')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Calculadora ISN 2026 (32 Estados)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('sbc')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Salario Base de Cotización (SBC)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('nomina')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Nómina, ISR y Cuotas IMSS
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('finiquitos')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Finiquitos y Liquidaciones LFT
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('resico')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Calculadora y Cédula RESICO 2026
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('guia-sat-imss')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Guía y Normativa SAT / IMSS
                </button>
              </li>
            </ul>
          </div>

          {/* Columna 4: SAT, CFDI & Auditoría */}
          <div className="space-y-4">
            <h4 className="border-b border-ds-hairline pb-2 font-sans text-sm font-semibold text-ink">
              SAT & Auditoría
            </h4>
            <ul className="space-y-2.5 font-sans text-sm text-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('xml-excel')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Conversor XML → CSV para Excel
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('validador')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Validador CFDI & Listas EFOS (69-B)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('auditor-cobranza')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Auditor de Cobranza & CRM
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('mapa-activos')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Mapa Legal de Activos Virtuales
                </button>
              </li>
            </ul>
          </div>

          {/* Columna 5: Finanzas & Infraestructura */}
          <div className="space-y-4">
            <h4 className="border-b border-ds-hairline pb-2 font-sans text-sm font-semibold text-ink">
              Finanzas & Cloud
            </h4>
            <ul className="space-y-2.5 font-sans text-sm text-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('leasing')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Simulador Leasing vs Financiero
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('spei')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Generador Cobros SPEI / Clip
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectTool?.('timbrado')}
                  className="min-h-10 text-left transition hover:text-ds-primary"
                >
                  Timbrado Facturas CFDI 4.0 (Facturapi v2 · Sandbox SAT)
                </button>
              </li>
              <li className="pt-2">
                <Card className="p-3 font-sans text-xs leading-normal text-muted">
                  <span className="mb-1 block font-sans font-semibold text-ink">
                    CLOUD MULTI-TENANT
                  </span>
                  Gestión independiente de expedientes y RFCs por cada cliente o razón social.
                </Card>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          BLOQUE INFERIOR: DESCARGO LEGAL & COPYRIGHT
      ───────────────────────────────────────────────────────────── */}
      <div className="border-t border-ds-hairline bg-ds-canvas">
        <div className="mx-auto max-w-[1280px] space-y-4 px-6 py-6 md:px-10">
          <p className="text-justify font-sans text-xs leading-normal text-muted md:text-left">
            <strong className="font-semibold text-ink">Descargo de Responsabilidad Legal:</strong>{' '}
            {currentBrand.footer.disclaimer}
          </p>

          {/* Banner B2B / Product-Led Growth para CANACO */}
          {currentBrand.id === 'canaco_merida' && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-md border border-ds-hairline bg-surface p-3.5 text-center text-xs sm:flex-row sm:text-left">
              <div>
                <span className="font-bold text-henequen-anil">
                  Desarrollado con tecnología de Ark Systems
                </span>
                <span className="mx-2 hidden text-muted sm:inline">·</span>
                <span className="text-muted">
                  ¿Quieres tener un portal similar para los socios o afiliados de tu organización?
                </span>
              </div>
              <a
                href="mailto:pavel@arksystems.site?subject=Portal%20para%20Socios%20u%20Organizaci%C3%B3n%20-%20Informes"
                className="shrink-0 font-semibold text-henequen-terra hover:underline"
              >
                Escríbenos a pavel@arksystems.site →
              </a>
            </div>
          )}

          <div className="flex flex-col items-center justify-between gap-4 border-t border-ds-hairline pt-2 text-xs text-muted sm:flex-row">
            <div className="flex items-center gap-2">
              <span className="font-sans font-semibold text-ink">{currentBrand.brandName}</span>
              <span>
                · {currentBrand.legalEntity} © {currentYear}. Todos los derechos reservados.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-medium">
              <button
                type="button"
                onClick={() => setActiveLegalDoc('privacidad')}
                className="cursor-pointer transition hover:text-navy focus:underline focus:outline-none"
              >
                Aviso de Privacidad
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('terminos')}
                className="cursor-pointer transition hover:text-navy focus:underline focus:outline-none"
              >
                Términos de Servicio
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => setActiveLegalDoc('seguridad')}
                className="cursor-pointer transition hover:text-navy focus:underline focus:outline-none"
              >
                Seguridad de Datos
              </button>
              <span>·</span>
              <a
                href={currentBrand.id === 'canaco_merida' ? '?brand=ark' : '?brand=canaco'}
                className="font-sans text-xs text-muted hover:text-ds-primary hover:underline"
                title="Conmutar vista de marca para demostración"
              >
                {currentBrand.id === 'canaco_merida' ? 'Vista: ARK LEDGER' : 'Vista: CANACO MÉRIDA'}
              </a>
            </div>
          </div>
        </div>
      </div>

      <LegalComplianceModal
        isOpen={activeLegalDoc !== null}
        initialTab={activeLegalDoc ?? 'privacidad'}
        onClose={() => setActiveLegalDoc(null)}
        brand={brand}
      />
    </footer>
  );
}

export default Footer;
