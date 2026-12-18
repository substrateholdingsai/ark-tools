# Diagnóstico del 1 de enero de 2027 (orden v104, C2)

Fecha del diagnóstico: 2026-12-17, sobre `main` = `d37cc05`. Solo hechos del código; sin valores 2027 ni recomendaciones legales. No se cambió ningún valor ni vigencia.

## Después de la Fase 0 (commit 8e75a53, 2026-12-17)

El diagnóstico de abajo describe `main` antes de la Fase 0. Con la Fase 0:

- `get_fiscal_values` ya no se bloquea el 1-ene: los valores 2026 con reemplazo 2027 pasan a "históricos". Devuelve un aviso por cada valor provisional.
- `pnpm verify:catalogo` sigue en verde el 1-ene (0 críticos vencidos) y lista los provisionales.
- La pantalla deja de alertar los valores que ya tienen reemplazo y muestra los provisionales como "PROVISIONAL: <qué falta publicar>".
- Las calculadoras siguen sin cambios: leen ids `_2026`. En particular, el simulador de Modalidad 40 sigue usando 14.438% aunque el catálogo ya tiene 15.528% para 2027; migrar los motores al selector por fecha es el paso 2 del plan.
- **Siguiente fecha límite:** la UMA y el tope SBC 2026 vencen el 2027-01-31. Sin la UMA 2027 (INEGI, enero) cargada, desde el 1-feb `get_fiscal_values` vuelve a bloquearse y `verify:catalogo` sale en rojo.

| Concepto 2027                                      | Valor              | Estado                 | Fuente                                                                                      |
| -------------------------------------------------- | ------------------ | ---------------------- | ------------------------------------------------------------------------------------------- |
| TASA_RECARGOS_MORA                                 | 2.07%              | oficial                | LIF 2027 art. 11 fr. I (prórroga 1.38%) + CFF 21, DOF 13/11/2026, código 5803757            |
| CUOTA_MODALIDAD_40                                 | 15.528%            | oficial, revisar       | LSS arts. 168 y 218, transitorio segundo, DOF 16/12/2020 (tope CEAV patrón 7.513% → 8.603%) |
| 8 cuotas IMSS/INFONAVIT patrón                     | sin cambio         | oficial (tasas de ley) | LSS 25, 106, 147, 168, 211; Ley INFONAVIT 29                                                |
| TARIFA_ISR_MENSUAL                                 | tarifa 2026        | **provisional**        | Anexo 8 RMF 2027 sin publicar                                                               |
| ISN Yucatán general, bruta micro/pequeña, gobierno | 3.75 / 3.75 / 4.75 | **provisional**        | LGHY art. 24, sin reforma 2027 publicada                                                    |
| ISN Yucatán estímulo y neta micro/pequeña          | 0.75 / 3.0         | **provisional**        | Decreto 147/2025 solo cubrió 2026; sin decreto 2027                                         |

## Resumen (antes de la Fase 0)

1. **Ningún motor de cálculo usa todavía la búsqueda por fecha** (`valorVigenteEn` / `entradaVigenteEn`). Por eso, el 2 de enero ninguna calculadora lanza `SinValorVigenteError`: todas siguen calculando **con los valores 2026 en silencio**, porque leen ids o constantes `_2026` fijos.
2. **La herramienta `get_fiscal_values` sí se va a bloquear.** `validateFiscalCatalog()` (`src/server/ai/mcpCatalogGuard.ts:5-27`) devuelve `CATALOG_EXPIRED` si cualquier valor de criticidad `ALTA` está vencido. Desde el 1-ene vencen `TARIFA_ISR_MENSUAL_2026`, `CUOTA_MODALIDAD_40_2026`, `TASA_RECARGOS_MORA_2026` y las 5 tasas ISN Yucatán 2026, todas `ALTA`. Se llama en `src/server/ai/tools.ts:893-897`, y `get_fiscal_values` está en la primera versión del MCP (`src/server/mcpFirstReleaseTools.ts:10`) y en Noah (`src/server/ai/agent.ts:45`). El resto de las herramientas MCP no pasa por esa guarda.
3. **`pnpm verify:catalogo` va a fallar** desde el 1-ene: cuenta como "crítico vencido" todo valor `ALTA` vencido (`scripts/verificar-catalogo.ts:28`) y sale con código 2 (`scripts/verificar-catalogo.ts:42-45`). Como es parte de la puerta de calidad, la puerta queda en rojo hasta cargar valores nuevos o ajustar vigencias.
4. **La pantalla muestra alertas**: `AlertasVigencia` (usada en `src/App.tsx:556`, `661`, `725`, `830`) evalúa cada valor con `evaluarVigencia` y marcará como vencidos los conceptos con fin `2026-12-31`.
5. SMG general y frontera 2026 tienen fin `null`: seguirán "vigentes" en 2027 sin aviso, aunque el SMG 2027 ya está anunciado.
6. UMA y tope SBC 2026 siguen vigentes hasta `2027-01-31`.

## (a) Salida de `pnpm diag:vigencias 2027-01-02`

```text
Diagnóstico de vigencias para 2027-01-02

| id | concepto | valor | inicio | fin | resultado |
| --- | --- | --- | --- | --- | --- |
| UMA_DIARIA_2026 | UMA_DIARIA | 117.31 | 2026-02-01 | 2027-01-31 | ok (117.31) |
| UMA_MENSUAL_2026 | UMA_MENSUAL | 3566.22 | 2026-02-01 | 2027-01-31 | ok (3566.22) |
| SALARIO_MINIMO_GENERAL_2026 | SMG_GENERAL | 315.04 | 2026-01-01 | null | ok (315.04) |
| SALARIO_MINIMO_FRONTERA_2026 | SMG_FRONTERA | 440.87 | 2026-01-01 | null | ok (440.87) |
| TOPE_SBC_25_UMA_2026 | TOPE_SBC_25_UMA | 2932.75 | 2026-02-01 | 2027-01-31 | ok (2932.75) |
| TARIFA_ISR_MENSUAL_2026 | TARIFA_ISR_MENSUAL | tabla | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_MODALIDAD_40_2026 | CUOTA_MODALIDAD_40 | 14.438 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| TASA_RECARGOS_MORA_2026 | TASA_RECARGOS_MORA | 2.07 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA_2026 | CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_FIJA | 20.4 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL_2026 | CUOTA_IMSS_PATRONAL_ENFERMEDADES_MATERNIDAD_ADICIONAL | 1.1 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS_2026 | CUOTA_IMSS_PATRONAL_GASTOS_MEDICOS_PENSIONADOS | 1.05 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA_2026 | CUOTA_IMSS_PATRONAL_INVALIDEZ_VIDA | 1.75 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_GUARDERIAS_2026 | CUOTA_IMSS_PATRONAL_GUARDERIAS | 1 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_RETIRO_2026 | CUOTA_IMSS_PATRONAL_RETIRO | 2 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ_2026 | CUOTA_IMSS_PATRONAL_CESANTIA_VEJEZ | 3.15 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| CUOTA_IMSS_PATRONAL_INFONAVIT_2026 | CUOTA_IMSS_PATRONAL_INFONAVIT | 5 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| ISN_YUC_2025_GENERAL | ISN_YUC_GENERAL | 3 | 2025-01-01 | 2025-12-31 | SinValorVigenteError |
| ISN_YUC_2026_GENERAL | ISN_YUC_GENERAL | 3.75 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| ISN_YUC_2026_MICROPEQUENA_BRUTA | ISN_YUC_MICROPEQUENA_BRUTA | 3.75 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| ISN_YUC_2026_MICROPEQUENA_ESTIMULO | ISN_YUC_ESTIMULO | 0.75 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| ISN_YUC_2026_MICROPEQUENA_NETA | ISN_YUC_NETA | 3 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
| ISN_YUC_2026_GOBIERNO_ESTATAL | ISN_YUC_GOBIERNO_ESTATAL | 4.75 | 2026-01-01 | 2026-12-31 | SinValorVigenteError |
```

`SinValorVigenteError` aquí significa "si un motor pidiera este concepto por fecha el 2-ene, fallaría". Hoy ningún motor lo pide así (ver b).

## (b) Quién pide valores por fecha

Comando: `grep -rnE "valorVigenteEn|entradaVigenteEn" src --include=*.ts --include=*.tsx | grep -v "\.test\." | grep -v "valores-vigentes/porFecha.ts"`

Resultado: **ningún archivo**. Solo las pruebas usan el selector por fecha.

## (c) Archivos que leen ids o constantes `_2026` fijos

Comando: `grep -rlE "_2026\b" src --include=*.ts --include=*.tsx | grep -v "\.test\."` y `grep -cE "_2026\b"` por archivo. **23 archivos.**

| Archivo                                                             | Coincidencias |
| ------------------------------------------------------------------- | ------------- |
| `src/components/RegulatoryTicker.tsx`                               | 12            |
| `src/data/catalogo-herramientas.ts`                                 | 3             |
| `src/data/demo-onboarding.ts`                                       | 1             |
| `src/data/valores-vigentes/catalogo.ts`                             | 21            |
| `src/data/valores-vigentes/hooks.ts`                                | 2             |
| `src/data/valores-vigentes/porFecha.ts`                             | 3             |
| `src/server/ai/agent.ts`                                            | 9             |
| `src/server/ai/mcpCalculationEnvelope.ts`                           | 32            |
| `src/server/ai/mcpCatalogGuard.ts`                                  | 3             |
| `src/server/llmsTxt.ts`                                             | 8             |
| `src/server/staypuft/staypuftConnector.ts`                          | 16            |
| `src/tools/cierre-nomina/lib/parserPlantilla.ts`                    | 4             |
| `src/tools/finiquitos/lib/calcularFiniquito.ts`                     | 3             |
| `src/tools/isn/data/estados.ts`                                     | 6             |
| `src/tools/modalidad40/lib/calcularModalidad40.ts`                  | 7             |
| `src/tools/monitor-lfpiorpi/lib/evaluadorActividadesVulnerables.ts` | 1             |
| `src/tools/nomina/data/cuotasIMSS.ts`                               | 14            |
| `src/tools/nomina/data/defaults.ts`                                 | 5             |
| `src/tools/nomina/data/tablasISR.ts`                                | 4             |
| `src/tools/recargos/components/ParametrosRecargosCard.tsx`          | 4             |
| `src/tools/recargos/data/constantes.ts`                             | 3             |
| `src/tools/recargos/lib/calcularRecargos.ts`                        | 2             |
| `src/tools/sbc/data/uma.ts`                                         | 6             |

## (d) Qué pasa el 2 de enero, por superficie

| Superficie                                                                                | Qué pasa                                      | Dónde                                                                      |
| ----------------------------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| Calculadoras web (nómina, SBC, ISN, RESICO, recargos, Modalidad 40, finiquitos, LFPIORPI) | Siguen calculando con valores 2026, sin error | ids/constantes `_2026` de la tabla (c)                                     |
| MCP y Noah: herramientas de cálculo                                                       | Igual que la web: valores 2026, sin error     | `src/server/ai/tools.ts`, `src/server/ai/mcpCalculationEnvelope.ts`        |
| MCP y Noah: `get_fiscal_values`                                                           | Error `CATALOG_EXPIRED`                       | `src/server/ai/mcpCatalogGuard.ts:13-24`, `src/server/ai/tools.ts:893-897` |
| Pantalla principal                                                                        | Alertas de valores vencidos                   | `AlertasVigencia` en `src/App.tsx`                                         |
| Puerta de calidad                                                                         | `pnpm verify:catalogo` sale con código 2      | `scripts/verificar-catalogo.ts:42-45`                                      |

## Detalle visto de paso

- `src/server/ai/mcpCatalogGuard.ts:9` tiene la palabra "catálogo" con la codificación rota (`cat�logo`) en el mensaje de error `CATALOG_MISSING`.

## Pendientes

- **INPC (v109, punto 4, detenido):** `TABLA_INPC` en `catalogo.ts` trae septiembre 2026 = 148.529, pero la nota del INPC de octubre (DOF 10/11/2026, https://dof.gob.mx/nota_detalle.php?codigo=5803352&fecha=10%2F11%2F2026) dice que septiembre 2026 fue 146.075 y octubre 147.026. De feb-2025 a sep-2026 la tabla crece exactamente 0.300% y 0.400% mensual: esos valores parecen proyectados. Falta revisar cada mes contra su nota del DOF y corregir la serie; después, cargar octubre (147.026, DOF 10/11/2026) y noviembre 2026 (nota del DOF del ~10/12/2026, no localizada en dof.gob.mx). No se cargó nada.
