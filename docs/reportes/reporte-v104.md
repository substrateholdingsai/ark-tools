# Reporte v104

## 1. Paso 0

### Comandos ejecutados

```text
git fetch origin
git rev-parse origin/main
git status --short
pnpm install --frozen-lockfile
pnpm test 2>&1 | tail -15
```

### Salida literal

```text
--- origin/main ---
d37cc05e9c6795fcaec30fab0af49e2f8a645e4c
--- status ---
?? ark-tools-v82/
?? ark-tools-v94/
?? tmp_d.py
?? tmp_d1.py
?? tmp_d2.py
--- install ---
Lockfile is up to date, resolution step is skipped
Already up to date

   ╭───────────────────────────────────────────────────────────────────╮
   │                                                                   │
   │                Update available! 9.7.0 → 12.29.0.                 │
   │                                                                   │
   │   Changelog: https://github.com/pnpm/pnpm/releases/tag/v12.29.0   │
   │   Run "pnpm add -g pnpm" to update                    │
   │   https://x.com/pnpmjs                                                   │
   ╰───────────────────────────────────────────────────────────────────╯


dependencies:
+ clsx 2.1.1
+ hono 4.13.14
+ jszip 3.10.2
+ lucide-react 0.400.0
+ qrcode 1.5.4
+ react 18.3.1
+ react-dom 18.3.1
+ saxes 6.0.0
+ tailwind-merge 2.6.1
+ xlsx 0.18.5

devDependencies:
+ @cloudflare/workers-types 4.20260702.1
+ @testing-library/jest-dom 7.0.1
+ @testing-library/react 16.3.3
+ @testing-library/user-event 14.6.8
+ @testing-library/user-event 14.6.8
+ @types/jszip 3.4.1
+ @types/qrcode 1.5.6
+ @types/react 18.3.31
+ @types/react-dom 18.3.7
+ @typescript-eslint/eslint-plugin 7.18.0
+ @typescript-eslint/parser 7.18.0
+ @vitejs/plugin-react 4.7.0
+ @vitest/coverage-v8 2.1.9
+ autoprefixer 10.6.1
+ eslint 8.57.1
+ eslint-config-prettier 9.1.2
+ eslint-plugin-react 7.37.5
+ eslint-plugin-react-hooks 4.6.2
+ husky 9.1.7
+ jsdom 30.1.2
+ lint-staged 15.5.2
+ postcss 8.5.30
+ prettier 3.9.10
+ prettier-plugin-tailwindcss 0.6.14
+ tailwindcss 3.4.19
+ tsx 4.23.15
+ typescript 5.9.3
+ vite 5.4.21
+ vitest 2.1.9
+ wrangler 4.169.1


> ark-tools@1.0.0 prepare C:\Users\PAV\Desktop\e-commerce\ark-ledger
> husky install

husky - install command is DEPRECATED
Done in 10.9s
--- baseline test tail ---
```

La primera ejecución de `pnpm test 2>&1 | tail -15` no produjo las 15
líneas finales ni devolvió control después de más de nueve minutos. Se
detuvo el proceso para evitar dejarlo bloqueado.

Para distinguir una demora de un bloqueo, se ejecutó además:

```text
pnpm exec vitest run --reporter=dot
```

La salida en vivo mostró pruebas aprobadas, pero después de más de trece
minutos acumulados tampoco produjo el resumen final ni devolvió control. Se
detuvo manualmente el proceso. Sus últimas líneas fueron:

```text
 âœ“ CalculadoraISN cifras visibles > muestra el ISN neto de Guanajuato con la misma base 486ms
 âœ“ src/config/sectores/sectores.test.ts (5 tests) 24ms
 âœ“ src/lib/apiClient.test.ts (2 tests) 44ms
 âœ“ src/tools/recargos/lib/calcularRecargos.etiquetaInpc.test.ts (1 test) 13ms
 âœ“ src/data/actos.test.ts (9 tests) 27ms
 âœ“ src/lib/parseBoolean.test.ts (4 tests) 12ms
 âœ“ src/tools/resico/CalculadoraResico.render.test.tsx (2 tests) 2031ms
   âœ“ CalculadoraResico cifras visibles > muestra las cifras del caso por defecto 714ms
   âœ“ CalculadoraResico cifras visibles > conserva las cifras al cargar el caso demo 1308ms
 âœ“ src/tools/isn/lib/opcionesYucSeguridad.test.ts (31 tests) 36ms
 âœ“ src/tools/balance-general/lib/parserBalanza.test.ts (1 test) 15ms
 âœ“ src/server/staypuft/staypuftConnector.isnFuente.test.ts (1 test) 11ms
 âœ“ src/components/SimmpleReferralButton.test.tsx (2 tests) 761ms
   âœ“ SimmpleReferralButton > renderiza el enlace con el cÃ³digo de referido oficial 695ms
 âœ“ src/lib/numeroALetras.test.ts (3 tests) 14ms
```

El hash base coincide con el exigido. Sin embargo, la suite no quedó verde,
porque no llegó al resumen final después de dos ejecuciones y más de trece
minutos en la segunda. Por la condición de parada del Paso 0, no se ejecutó
ningún trabajo de A–D.

## 2. Estado por rama

### Rama A — `docs/orden-2026-12`

- Estado: saltada.
- Hash final remoto: no existe por orden de parada del Paso 0.
- Commits: ninguno.
- Puerta: no ejecutada.
- Build: no ejecutado.

### Rama B — `chore/xlsx-seguridad`

- Estado: saltada.
- Hash final remoto: no existe por orden de parada del Paso 0.
- Commits: ninguno.
- Puerta: no ejecutada.
- Build: no ejecutado.

### Rama C — `diag/vigencias-1-enero-2027`

- Estado: saltada.
- Hash final remoto: no existe por orden de parada del Paso 0.
- Commits: ninguno.
- Puerta: no ejecutada.
- Build: no ejecutado.

### Rama D — `refactor/staypuft-modulos`

- Estado: saltada.
- Hash final remoto: no existe por orden de parada del Paso 0.
- Commits: ninguno.
- Puerta: no ejecutada.
- Build: no ejecutado.

## 3. Trabajo pedido y no realizado

- A1–A5: no realizados porque la suite base no terminó y la orden exigía
  detener todas las ramas A–D.
- B1–B2: no realizados por la misma condición de parada; no se cambió
  `xlsx`.
- C1–C2: no realizados por la misma condición de parada; no se modificaron
  valores ni vigencias.
- D0–Dn: no realizados por la misma condición de parada.

## 4. Inconsistencias observadas

- La suite de la base `d37cc05e9c6795fcaec30fab0af49e2f8a645e4c` no devolvió
  el resumen final de Vitest ni devolvió control durante las dos ejecuciones.
  La salida observada llegó hasta pruebas aprobadas adicionales, sin una línea
  `Test Files`, `Tests` o `Duration`.
- La salida diagnóstica mostró advertencias de React sobre actualizaciones no
  envueltas en `act(...)` en `src/components/LandingPage.tsx:215` y errores
  esperados impresos por pruebas, pero no se hizo ningún cambio por no
  corresponder a la rama de reporte.
