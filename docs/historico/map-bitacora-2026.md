# Bitácora histórica de docs/map.md (2026)

Movido desde `docs/map.md` el 2026-12-17 (orden v104). Histórico; no describe el estado actual.

### ⚠️ Aviso crítico para el walkthrough CANACO (lun 2026-11-16 10:00)

- El timbrado está en **`preview_only`**: la pre-validación matemática y fiscal funciona (`ok: true`), pero el **timbrado en vivo ante el SAT está deshabilitado** hasta que los precios de distribuidor ATEB / Facturapi se firmen por escrito.
- **No claimar** que el timbrado live está habilitado. El diagnóstico `ok` valida el motor de pre-validación, no el envío al PAC.

## 8. Bitácora de Sprints (histórico)

El detalle cronológico de **Sprints 1-34** (incluyendo el evolución de conteos de herramientas 13→14→15→18→19→20, conteos de pruebas, correcciones de formato, catálogo sincronizado, etc.) se encuentra en `docs/changelog.md`. Este mapa (`map.md`) se mantiene como **estado actual** únicamente; `docs/changelog.md` conserva el historial completo para referencia y auditoría.

### Fases fiscales 2026 — 18 de noviembre de 2026

- **Fase 1 — Hardcodes eliminados:** StayPuft consume ISN Yucatán desde `estados.ts` con fail-closed; retención clínicas usa constantes citadas; cierre-nómina, RESICO y SPEI eliminan defaults fiscales duplicados.
- **Fase 2 — ISN Yucatán al catálogo:** seis valores 2025/2026 migrados a `catalogo.ts`; `estados.ts` consume `getValor`; vigencia y escáner validados.
- **Fase 3 — Selector Federal/Estatal:** recargos admite `federal` y `estatal_yucatan`; Yucatán usa 2.07% según Art. 56, Decreto 140/2025; CANACO prioriza Yucatán y ARK conserva federal.

---

**Nota de verificación para el walkthrough CANACO (lun 2026-11-16 10:00, actualizada 18-nov-2026):** 23 herramientas (13 esenciales PyME/CANACO + 10 corporativo/forense/Yucatán), timbrado `preview_only` (Facturapi Sandbox SAT `EKU9003173C9`), ISN Yucatán 3.75% bruto / 3.0% neto MIPyME 2026 + Cédula Oficial AAFY, recargos estatales Yucatán 2.07% (Art. 56, Decreto 140/2025), Cierre de Nómina + Layout IDSE/DISPMAG (175 chars, longitud Ledger no confirmada por manual oficial IMSS), Ventanilla Tripartita CANACO (NRP + REC + distintivo AAFY-IMSS), WhatsApp Studio, formato Prettier verificado (100%), typecheck 0, lint 0/0, catálogo 22/22, pruebas 110 suites / 984 tests (100%).
