---

description: "Tareas del panel de administración «KillaUru Ops»"
---

# Tasks: Panel de administración «KillaUru Ops»

> Vigencia documental (2026-11-15): [estado y pendientes de cierre](cierre.md). Los requisitos y planes no equivalen a evidencia de implementación o despliegue.

**Input**: `specs/010-panel-admin/` · **Requiere**: los contratos de 001–007 (YAML en `specs/*/contracts/`); para el E2E real, 001 (entorno «killauru-pruebas»), 003, 004, 006 y 007 desplegados; para el mapa base, las rutas de R2 de 008 (D16, H-04)

**Tests**: obligatorias y **primero** (constitución VII adaptada): cada fase empieza por sus pruebas, que deben fallar.

**Formato**: `- [ ] T### [P?] [US?] Descripción — ruta · (requisito)`. Rutas relativas a `panel/`. Abreviaturas: `F/` = `src/funcionalidades/`, `C/` = `src/compartido/`, `E2E/` = `pruebas/e2e/`. Las pruebas unitarias y de componentes van junto a su archivo (`x.ts` → `x.test.ts`). **Ningún `.ts`/`.tsx` > 199 líneas** (salvo `src/api/generado/`).

> **Recortables** (`specs/README.md` §1): Fase 10 (HU-20, la 1.ª), Fase 8 (HU-13, la 4.ª, si se recorta 007) y Fase 7 (HU-19, la 5.ª, si se recorta la moderación de 004). **No se recortan**: Fase 9 (HU-15) ni Fase 6 (HU-25 / enlaces de 003).

## Phase 1: Setup

- [x] T001 `package.json` con las dependencias de `plan.md` (versiones exactas) y los scripts `dev`, `build`, `build:simulado`, `tipos`, `test`, `cobertura`, `e2e`, `e2e:pruebas`, `lint`, `deps`, `size` — `package.json` · (FR-001; R-001)
- [x] T002 [P] `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`), `vite.config.ts` (rutas perezosas, bloque `mapa`, modo `simulado` que copia el worker de MSW), `index.html` (`lang="es"`), `src/main.tsx`, `src/vite-env.d.ts` — `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx` · (FR-001, FR-044)
- [x] T003 [P] `eslint.config.js`: prohíbe `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie` y `dangerouslySetInnerHTML` en todo `src/`, y `Date.now()` / `new Date()` sin argumento en `**/modelo/**` y `src/sesion/**` — `eslint.config.js` · (FR-006, FR-047)
- [x] T004 [P] `.dependency-cruiser.cjs` con la regla de `research.md` R-005 (capas, `index.ts` entre funcionalidades, sin ciclos, `src/compartido` sin funcionalidades) — `.dependency-cruiser.cjs` · (FR-047)
- [x] T005 [P] `lineas.arquitectura.test.ts`: recorre `src/**/*.{ts,tsx}` y `pruebas/**/*.ts` (menos `src/api/generado/`) y falla con archivo y número de líneas si alguno pasa de 100 — `pruebas/arquitectura/lineas.arquitectura.test.ts` · (FR-047, SC-010)
- [x] T006 `generar-tipos.mjs` (`openapi-typescript` sobre los 6 YAML de `../specs/*/contracts/`) y los tipos generados versionados — `scripts/generar-tipos.mjs`, `src/api/generado/*.d.ts` · (FR-048; R-002)
- [x] T007 [P] Configuración de `data-model.md` §8 con su fuente en un comentario por valor; `entorno.ts` valida las 6 variables y falla al arrancar si falta una; `.env.example` — `src/config/constantes.ts`, `src/config/corredor.ts`, `src/config/entorno.ts`, `.env.example` · (FR-022, FR-025, FR-010; D6)
- [x] T008 [P] Tokens del `:root` del prototipo (claro y oscuro por `prefers-color-scheme`), base, fuentes propias con `@fontsource` (Overpass, Source Sans 3, Overpass Mono) y hojas por zona — `src/compartido/estilos/*.css` · (FR-003, FR-043, FR-050; R-021)
- [x] T009 [P] `vitest.config.ts` (jsdom, cobertura de `src/**/modelo/**` ≥ 90 %), configuración (jest-dom, `vitest-axe`, MSW) y `renderizar.tsx` con proveedores de prueba — `vitest.config.ts`, `pruebas/configuracion.ts`, `pruebas/renderizar.tsx` · (SC-010)
- [x] T010 MSW: manejadores por contrato y datos de ejemplo tomados de los `example` de los YAML (o escritos a mano), servidor (Vitest) y navegador (modo simulado) — `pruebas/msw/servidor.ts`, `pruebas/msw/navegador.ts`, `pruebas/msw/manejadores/*.ts`, `pruebas/msw/datos/*.json`, `pruebas/msw/mockServiceWorker.js` · (FR-048)
- [x] T011 Prueba de contrato: `esquemas.ts` carga los YAML (resolviendo los `$ref` a 001) y `datosSimulados.contrato.test.ts` valida con Ajv 2020 cada archivo de `pruebas/msw/datos/` contra el esquema de la respuesta de su operación — `pruebas/contrato/esquemas.ts`, `pruebas/contrato/datosSimulados.contrato.test.ts` · (FR-048, SC-011)
- [x] T012 [P] `playwright.config.ts`: proyectos `chromium`, `firefox` y `msedge`; modo `simulado` (sirve `build:simulado`) y modo `pruebas` (URL de «killauru-pruebas», H-02); `ayudas.ts` (entrar con usuarios de prueba, borrar la cookie `ku_acceso` con `context.clearCookies({ name })`) — `playwright.config.ts`, `pruebas/e2e/ayudas.ts` · (FR-004, FR-007, SC-009)

---

## Phase 2: Foundational — red, sesión, formato, marco y cabeceras

### Pruebas (primero; deben fallar)

- [x] T013 [P] `problema.unitaria.test.ts` (`Problema` y `ProblemaBloqueo` → `ErrorApi`; sin cuerpo → `sin_conexion`) y `errores.unitaria.test.ts` (un mensaje por cada fila de `data-model.md` §2; 5xx con `correlacionId`) — `src/api/problema.unitaria.test.ts`, `C/textos/errores.unitaria.test.ts` · (FR-008)
- [x] T014 [P] Formato: «287,4», «8,1 %», «+12», «−4», «+4 pts», «+1 pt»; 2026-10-21T04:59Z → 20 oct en Lima y 05:00Z → 21 oct; «hace 2 h», «ayer a las 15:30»; id corto de 8 caracteres — `C/formato/numeros.unitaria.test.ts`, `C/formato/fechas.unitaria.test.ts`, `C/formato/relativo.unitaria.test.ts`, `C/formato/km.unitaria.test.ts`, `C/formato/ids.unitaria.test.ts` · (FR-003, FR-045; R-026, R-029)
- [x] T015 [P] Sesión: transiciones de `data-model.md` §1; `planificador` (desfase con `VIDA_ACCESO_MIN`; renovar a 61/60/59 s del vencimiento → no/sí/sí; fracción restante acotada a [0, 1]); `renovador` (3 llamadas a la vez → 1 renovación; renovación 401 → sesión terminada) — `src/sesion/estadoSesion.unitaria.test.ts`, `src/sesion/planificador.unitaria.test.ts`, `src/sesion/renovador.unitaria.test.ts` · (FR-007, FR-010)
- [x] T016 [P] `middleware.integracion.test.ts` (MSW): toda petición con `credentials: 'include'` y sin cabecera `Authorization`; 401 `token_invalido` → 1 renovación y 1 reintento; segundo 401 → sesión terminada; 401 `credenciales_invalidas` no renueva; mutación con cuerpo → `Content-Type: application/json` — `src/api/middleware.integracion.test.ts` · (FR-006, FR-007, FR-012)
- [x] T017 [P] `contraste.accesibilidad.test.ts`: lee `tokens.css` y comprueba en los dos temas texto ≥ 4,5:1 (`--ink*` sobre `--surface`/`--bg`, `--on-s*` sobre `--s*`) y gráficos ≥ 3:1 (`--s1…--s5`, `--killa` sobre `--surface`) — `C/estilos/contraste.accesibilidad.test.ts` · (FR-043)
- [x] T018 [P] `Dialogo.componente.test.tsx` y `Avisos.componente.test.tsx`: foco al abrir, foco atrapado, `Esc` cierra y devuelve el foco; avisos en `aria-live`; 0 violaciones de axe — `C/ui/Dialogo.componente.test.tsx`, `C/ui/Avisos.componente.test.tsx` · (FR-043)
- [x] T019 [P] `Marco.componente.test.tsx`: menú «Operación» / «Administración», contador de «Por revisar», migas, «Actualizado HH:MM:SS», «DEMO» solo si `VITE_ENTORNO ≠ produccion`, «Sesión hasta HH:MM» y barra, «Salir» llama a `cerrarSesion` — `src/app/marco/Marco.componente.test.tsx` · (FR-009, FR-010, FR-041)
- [x] T020 [P] `cabeceras.seguridad.test.ts`: la plantilla genera las 7 cabeceras de FR-011; CSP sin `unsafe-inline` ni `unsafe-eval`, con `frame-ancestors 'none'`, la API y el CDN en `connect-src` y Turnstile en `script-src`/`frame-src`; `index.html` `no-cache`; `/assets/*` inmutable — `scripts/cabeceras.seguridad.test.ts` · (FR-011, FR-050, SC-003)

### Implementación

- [x] T021 `reloj.ts`, `formato/*`, `textos/errores.ts`, `textos/estados.ts` — `C/reloj.ts`, `C/formato/`, `C/textos/` · (FR-003, FR-008, FR-045)
- [x] T022 `problema.ts`, `clientes.ts`, `middleware.ts` y `consultas.ts` (tiempos de `data-model.md` §3) — `src/api/` · (FR-006, FR-007, FR-008, FR-012, FR-046)
- [x] T023 `estadoSesion`, `planificador`, `renovador`, `canalSesion`, `ProveedorSesion` (arranque con renovar + `GET /me`, temporizador, `visibilitychange`) y `useSesion` — `src/sesion/` · (FR-007, FR-009, FR-010)
- [x] T024 [P] Componentes comunes (`Boton`, `Dialogo`, `Avisos`, `InsigniaEstado`, `Severidad` con número, `Hito`, `MenuFiltro`, `EstadoVacio`, `EstadoError` con «Reintentar» y código de soporte, `Esqueleto`, `Ayuda` accesible con teclado, `Minigrafico`, `Icono`, `Paginador`, `Marca`, `TablaOculta`, `Pestanas`) — `C/ui/` · (FR-042, FR-043)
- [x] T025 `App`, `rutas` (11 rutas perezosas), `RutaProtegida`, `PaginaNoEncontrada` y `TituloDeRuta` («Mapa · KillaUru Ops»), con enlace «Saltar al contenido» — `src/app/` · (FR-001, FR-043)
- [x] T026 Marco: `Marco`, `MenuLateral`, `BarraSuperior`, `ResumenSesion`, `SelectorPeriodo` (opciones según la pantalla, R-019), `MenuMovil` (< 1024 px) — `src/app/marco/` · (FR-009, FR-010, FR-041, FR-043; R-030)
- [x] T027 Plantilla de cabeceras y `generar-cabeceras.mjs` (escribe `dist/_headers` con `VITE_URL_API`) — `cabeceras/_headers.plantilla`, `scripts/generar-cabeceras.mjs` · (FR-011; R-008)

**Checkpoint**: `npm run lint && npm run deps && npm test` en verde (incluidas líneas y contrato).

---

## Phase 3: User Story 1 — Entrar y mantener la sesión (P1) 🎯 MVP

### Pruebas

- [x] T028 [P] [US1] `bloqueo.unitaria.test.ts`: `bloqueadoHastaUtc` a 4 min 01 s → «5 min»; hora en Lima; el formulario se reactiva exactamente a esa hora (reloj falso) — `F/login/modelo/bloqueo.unitaria.test.ts` · (FR-005; R-020)
- [x] T029 [P] [US1] `FormularioLogin.componente.test.tsx` (MSW, Turnstile doble): envía `canal = panel` y `turnstileToken`; 200 → `/resumen`; 401, 403 ×2, 423 y 429 con sus textos; nuevo desafío tras cada error; botón desactivado mientras envía — `F/login/ui/FormularioLogin.componente.test.tsx` · (FR-005)
- [x] T030 [P] [US1] `PaginaRecuperar.componente.test.tsx`: con 202 el mismo texto exista o no el correo; 429 con su aviso — `F/login/ui/PaginaRecuperar.componente.test.tsx` · (FR-013)

### Implementación

- [x] T031 [US1] `textos`, `modelo/bloqueo`, `useIniciarSesion`, `useRecuperar`, `Turnstile` (script cargado solo aquí, `render=explicit`), `FormularioLogin`, `AvisoBloqueo`, `PaginaLogin` (textos del prototipo y versión «KillaUru Ops vX · CRISSO DEV S.A.C.»), `PaginaRecuperar`, `index` — `F/login/` · (FR-005, FR-013, FR-050; R-009)
- [x] T032 [US1] `sesion.spec.ts` (simulado): MSW responde 401 `token_invalido` una vez → la pantalla sigue sin ir al login; renovación rechazada → login con «Tu sesión terminó. Vuelve a entrar.»; «Salir» en una pestaña lleva a la otra al login — `E2E/funcionales/sesion.spec.ts` · (FR-007, FR-009, SC-007) _(simulado: 3 casos, 3 navegadores, 2026-11-24)_
- [x] T033 [P] [US1] `login.spec.ts` (simulado y pruebas): entrar, credenciales malas, bloqueo 423 tras 3 fallos (pruebas), conductor → «Esta cuenta no tiene acceso al panel.», en los 3 navegadores — `E2E/funcionales/login.spec.ts` · (FR-005, SC-009; EQ-04) _(simulado: 4 casos, 3 navegadores, 2026-11-24; pruebas contra killauru-pruebas: pendiente de entorno)_
- [x] T034 [P] [US1] `almacenamiento.spec.ts`: al final de cada flujo, `localStorage`, `sessionStorage`, IndexedDB y `document.cookie` vacíos de datos personales y tokens — `E2E/seguridad/almacenamiento.spec.ts` · (FR-006, SC-002) _(simulado: 4 casos, 3 navegadores, 2026-11-24; cookies HttpOnly verificadas en backend 003)_

**Checkpoint**: se entra, se navega por el marco vacío y la sesión se renueva sola.

---

## Phase 4: User Story 2 — Mapa con filtros (P1)

### Pruebas

- [x] T035 [P] [US2] `filtros.unitaria.test.ts`: sin parámetros → `Activa,PendienteConfirmacion`, todos los tipos, 1–5, `7d`; ida y vuelta con la dirección; valores desconocidos descartados; grupo vacío → sin petición — `F/mapa/modelo/filtros.unitaria.test.ts` · (FR-022, FR-026, SC-001; D6)
- [x] T036 [P] [US2] `peticion.unitaria.test.ts`: `estado` siempre; `tipo` solo con uno; `severidad` omitida con las 5; `desde` = ahora − 24 h / 7 d / 30 d con reloj fijo; nunca `bbox` ni `updatedSince` — `F/mapa/modelo/peticion.unitaria.test.ts` · (FR-022; R-011)
- [x] T037 [P] [US2] `tramoDemo.unitaria.test.ts`: 267,9 → fuera; 268 y 335.073 → dentro; 335,1 → fuera — `F/mapa/modelo/tramoDemo.unitaria.test.ts` · (FR-025; R-012)
- [x] T038 [P] [US2] `simbolos.unitaria.test.ts`: forma por cada estado; anillo solo en `Activa` 4–5; las 25 combinaciones llevan su número — `F/mapa/modelo/simbolos.unitaria.test.ts` · (FR-023)
- [x] T039 [P] [US2] `busqueda.unitaria.test.ts`: UUID completo, prefijo de 8, «287,4» → la más cercana, correo → usuarios, texto suelto → sin resultados — `F/mapa/modelo/busqueda.unitaria.test.ts` · (FR-040; R-028)
- [x] T040 [US2] `PaginaMapa.componente.test.tsx` (MSW, `LienzoMapa` doble): la primera petición lleva `estado=Activa,PendienteConfirmacion`; lista «Bache · km 287,4», id corto y «hace 2 h»; «N de M»; vacío; error con «Reintentar»; elegir una fila abre el detalle y pone `?anomalia=` — `F/mapa/ui/PaginaMapa.componente.test.tsx` · (FR-022, FR-024, FR-026, FR-042)
- [x] T041 [US2] `DetalleAnomalia.componente.test.tsx`: los 17 campos; `venceUtc: null` → «—»; dentro/fuera del demo; historial con «sistema» y correo (un solo `?ids=`); 404 → «Esta anomalía ya no existe.» — `F/mapa/ui/DetalleAnomalia.componente.test.tsx` · (FR-025, FR-039)
- [x] T042 [P] [US2] `BusquedaRapida.componente.test.tsx`: `Ctrl K` enfoca; Enter con id, km y correo navega; sin resultados avisa — `src/app/marco/BusquedaRapida.componente.test.tsx` · (FR-040)

### Implementación

- [x] T043 [US2] `textos`, `modelo/filtros`, `modelo/peticion`, `modelo/tramoDemo`, `modelo/simbolos`, `modelo/busqueda` — `F/mapa/modelo/`, `F/mapa/textos.ts` · (FR-022…FR-026, FR-040)
- [x] T044 [US2] `useMapaAdmin` (también la variante de la franja, `estado=Activa`) y `useDetalleAnomalia` con los tiempos de `data-model.md` §3 — `F/mapa/api/` · (FR-022, FR-046)
- [x] T045 [US2] `LienzoMapa`, `capas` e `iconos`: MapLibre CSP con `setWorkerUrl`, protocolo `pmtiles`, estilo y PMTiles de `entorno.ts`, atribución OSM, 25 íconos con `addImage`, resaltado del tramo demo, `performance.mark('mapa-listo')`, aviso si falla el mapa base — `F/mapa/ui/LienzoMapa.tsx`, `F/mapa/ui/capas.ts`, `F/mapa/ui/iconos.ts` · (FR-021, FR-023, FR-044; R-010)
- [x] T046 [US2] `BarraFiltros` (menús con casillas, «Todos», «Listo»), `Leyenda`, `PanelLateral` (pestañas «Detalle» / «Lista · N») y `ListaAnomalias` — `F/mapa/ui/` · (FR-022, FR-023, FR-024, FR-043)
- [x] T047 [US2] `DetalleAnomalia`, `DatosAnomalia`, `ReportesPorDia` (con tabla oculta) e `Historial` (textos de `data-model.md` §5, actores con `useActores`) — `F/mapa/ui/` · (FR-025, FR-039, FR-045)
- [x] T048 [US2] `PaginaMapa` (filtros y selección en la dirección) e `index` — `F/mapa/ui/PaginaMapa.tsx`, `F/mapa/index.ts` · (FR-026)
- [x] T049 [US2] `BusquedaRapida` en la barra superior — `src/app/marco/BusquedaRapida.tsx` · (FR-040)
- [x] T050 [US2] `mapa.spec.ts`: intercepta la primera petición sin parámetros (SC-001); cambia filtros; la dirección copiada abre lo mismo; la lista es navegable con teclado — `E2E/funcionales/mapa.spec.ts` · (FR-022, FR-026, SC-001) _(simulado: 4 casos, 3 navegadores, 2026-11-24)_

---

## Phase 5: User Story 5 — Usuarios y revisión mensual (P1)

### Pruebas

- [x] T051 [P] [US5] `consulta.unitaria.test.ts` (UUID → `ids`; < 3 caracteres → sin filtro; ≥ 3 → `busqueda`) y `revision.unitaria.test.ts` (días que faltan, vencida, cada administrador en una sola lista) — `F/usuarios/modelo/consulta.unitaria.test.ts`, `F/usuarios/modelo/revision.unitaria.test.ts` · (FR-031, FR-034)
- [x] T052 [US5] `PaginaUsuarios.componente.test.tsx`: filtros (incluida «Invitación pendiente»), paginación «N de total usuarios», espera de 400 ms o Enter (temporizadores falsos), vacío y error — `F/usuarios/ui/PaginaUsuarios.componente.test.tsx` · (FR-031, FR-042)
- [x] T053 [US5] `MenuUsuario.componente.test.tsx` y diálogos: acciones según estado y verificación; en la fila propia no hay «Cambiar rol» ni «Desactivar»; motivo obligatorio ≤ 200; 409 `accion_sobre_si_mismo`, `ultimo_administrador` y `correo_en_uso` con sus textos aunque el botón estuviera visible — `F/usuarios/ui/MenuUsuario.componente.test.tsx` · (FR-002, FR-032, FR-033)
- [x] T054 [US5] `DialogoRevision.componente.test.tsx`: una decisión por administrador; cuerpo `{confirmados, retirados}`; 400 `revision_incompleta` recarga la lista — `F/usuarios/ui/DialogoRevision.componente.test.tsx` · (FR-034)

### Implementación

- [x] T055 [US5] `textos`, `modelo/consulta`, `modelo/revision`, `useUsuarios`, `useAccionesUsuario` (invalidaciones de `data-model.md` §3), `useRevision` y `useActores` (un `?ids=` por lote, caché 10 min) — `F/usuarios/modelo/`, `F/usuarios/api/`, `F/usuarios/textos.ts` · (FR-031, FR-033, FR-034, FR-039, FR-046)
- [x] T056 [US5] `PaginaUsuarios`, `FiltrosUsuarios`, `TablaUsuarios` (pie «Ninguna cuenta está unida a viajes ni detecciones (RNF-10)») y `MenuUsuario` — `F/usuarios/ui/` · (FR-031, FR-033)
- [x] T057 [US5] `DialogoInvitar`, `DialogoRol`, `DialogoDesactivar`, `AvisoRevision`, `DialogoRevision` e `index` — `F/usuarios/ui/`, `F/usuarios/index.ts` · (FR-032, FR-033, FR-034)
- [x] T058 [US5] `usuarios.spec.ts`: invitar, cambiar rol, desactivar con motivo, activar, reenviar y revisión mensual — `E2E/funcionales/usuarios.spec.ts` · (FR-031…FR-034, SC-008) _(simulado: 7 casos, 3 navegadores, 2026-11-24)_

---

## Phase 6: User Story 8 — Páginas de los enlaces de correo (P1)

### Pruebas

- [x] T059 [P] [US8] `tokenDelFragmento.unitaria.test.ts` (lee `#token=`, llama a `history.replaceState` sin el fragmento, sin token → error) y `contrasena.unitaria.test.ts` (9/10/128/129 caracteres; las dos iguales) — `F/cuenta/modelo/tokenDelFragmento.unitaria.test.ts`, `F/cuenta/modelo/contrasena.unitaria.test.ts` · (FR-014)
- [x] T060 [US8] `PaginaVerificar.componente.test.tsx` y `PaginaFijarContrasena.componente.test.tsx` (MSW): 204 y 400 `enlace_invalido` con sus textos; restablecer e invitación con su mensaje final; el token no se envía dos veces — `F/cuenta/ui/PaginaVerificar.componente.test.tsx`, `F/cuenta/ui/PaginaFijarContrasena.componente.test.tsx` · (FR-014)

### Implementación

- [x] T061 [US8] `textos`, modelos, `useEnlaces`, `PaginaVerificar`, `PaginaFijarContrasena` (modo restablecer / invitación) e `index` — `F/cuenta/` · (FR-014)
- [x] T062 [US8] `cuenta.spec.ts`: las 3 páginas; el fragmento no queda en el historial ni en la barra — `E2E/funcionales/cuenta.spec.ts` · (FR-014) _(simulado: 4 casos (verificar, enlace vencido, restablecer, invitación), 3 navegadores, 2026-11-24)_

---

## Phase 7: User Story 3 — Moderación (P2) · recortable con HU-19

### Pruebas

- [x] T063 [P] [US3] `acciones.unitaria.test.ts`: tabla de RN-07 completa (5 estados × 4 acciones); `MantenerDescartada` solo con `porRevisar`; texto «No disponible desde X. Solo desde: …» — `F/moderacion/modelo/acciones.unitaria.test.ts` · (FR-027, FR-028)
- [x] T064 [US3] `AccionesModeracion.componente.test.tsx`: textos de confirmación del prototipo; `POST` con `accion`; el detalle se reemplaza con la respuesta; 409 `transicion_no_permitida` → aviso y recarga aunque el botón estaba habilitado; invalidaciones de `data-model.md` §3 — `F/moderacion/ui/AccionesModeracion.componente.test.tsx` · (FR-002, FR-027, FR-030)
- [x] T065 [US3] `PaginaModeracion.componente.test.tsx`: pestañas «Por revisar N» / «Esperan confirmación N»; «Mantener descartada» sin diálogo y «Reabrir» con diálogo; pendientes de solo lectura con «Ver en el mapa»; textos de vacío y del aviso del prototipo — `F/moderacion/ui/PaginaModeracion.componente.test.tsx` · (FR-028, FR-029, FR-042)

### Implementación

- [x] T066 [US3] `textos`, `modelo/acciones`, `useListasModeracion`, `useModerar`, `AccionesModeracion` y `DialogoModeracion` (con «Queda en la auditoría con tu usuario») — `F/moderacion/` · (FR-027, FR-030)
- [x] T067 [US3] `PaginaModeracion`, `TablaPorRevisar`, `TablaPendientes` e `index`; el detalle del mapa usa `AccionesModeracion` desde `moderacion/index.ts` y el menú lateral, el contador — `F/moderacion/ui/`, `F/moderacion/index.ts`, `F/mapa/ui/DetalleAnomalia.tsx` · (FR-028, FR-029, FR-041)
- [x] T068 [US3] `moderacion.spec.ts`: las 4 acciones y un 409 provocado por otra pestaña — `E2E/funcionales/moderacion.spec.ts` · (FR-027…FR-030, SC-008) _(simulado: 5 casos, 3 navegadores, 2026-11-24; RN-07 aplicada en el simulador como en TablaModeracion.cs)_

---

## Phase 8: User Story 4 — Resumen (P2) · recortable con HU-13

### Pruebas

- [x] T069 [P] [US4] `indicadores.unitaria.test.ts`: rótulo, unidad y formato de variación por indicador; «Reaparición» al subir = malo; `null` → «—» — `F/resumen/modelo/indicadores.unitaria.test.ts` · (FR-015)
- [x] T070 [P] [US4] `franja.unitaria.test.ts`: km 0, 9,99, 10, 332,9 y 335.073 → tramos 0, 0, 1, 33 y 33; severidad máxima; tramo vacío — `F/resumen/modelo/franja.unitaria.test.ts` · (FR-019; R-013)
- [x] T071 [P] [US4] `atencion.unitaria.test.ts`: «N temas»; revisión a 16/15 días → no/sí suma; vencida; «<id> expira en N h» — `F/resumen/modelo/atencion.unitaria.test.ts` · (FR-018)
- [x] T072 [P] [US4] `transicion.unitaria.test.ts`: cada fila de la tabla «Qué pasó» de `data-model.md` §5 — `F/resumen/modelo/transicion.unitaria.test.ts` · (FR-020; R-014)
- [x] T073 [US4] `PaginaResumen.componente.test.tsx` (MSW con el `example` de 007): 6 rótulos, «—», selector 7/14/30 envía `dias`, «Paneles técnicos» con `target="_blank"` y `rel="noopener noreferrer"`, «Estado del servicio» sin cifras, últimos cambios con «sistema», una tarjeta con error no rompe las demás — `F/resumen/ui/PaginaResumen.componente.test.tsx` · (FR-015…FR-020, FR-042)

### Implementación

- [x] T074 [US4] `textos`, `modelo/indicadores`, `modelo/franja`, `modelo/atencion`, `modelo/transicion`, `useIndicadores` y `useTransiciones` — `F/resumen/modelo/`, `F/resumen/api/`, `F/resumen/textos.ts` · (FR-015, FR-018…FR-020)
- [x] T075 [US4] `FranjaIndicadores`, `TarjetaIndicador` (ayuda accesible), `GraficoEventos` (barras + línea punteada + tabla oculta) — `F/resumen/ui/` · (FR-015, FR-016, FR-043)
- [x] T076 [US4] `RequiereAtencion`, `FranjaCorredor` (tabla oculta), `UltimosCambios`, `PaginaResumen` (botón «Paneles técnicos») e `index` — `F/resumen/ui/`, `F/resumen/index.ts` · (FR-017…FR-020)
- [x] T077 [US4] `resumen.spec.ts`: carga, cambio de periodo y paso a «Moderación» desde «Requiere atención» — `E2E/funcionales/resumen.spec.ts` · (FR-015…FR-018)

---

## Phase 9: User Story 6 — Auditoría (P2) · no recortable

### Pruebas

- [x] T078 [P] [US6] `actor.unitaria.test.ts` (UUID, correo, inválido; `elegirCuenta` exacta sin mayúsculas; 0 y varias parciales → `null`) y `textoAccion.unitaria.test.ts` (las 14 acciones; `AnomaliaModerada` según `contexto.accion`; 6 categorías) — `F/auditoria/modelo/actor.unitaria.test.ts`, `F/auditoria/modelo/textoAccion.unitaria.test.ts` · (FR-037, FR-038)
- [x] T079 [US6] `PaginaAuditoria.componente.test.tsx`: filtros → parámetros; actor por correo = 1 `?busqueda` + consulta con `actorId`; sin cuenta → aviso; 1 solo `?ids=` por página; `null` → «sistema»; fila con `aria-expanded` y JSON; «N registros · retención permanente» — `F/auditoria/ui/PaginaAuditoria.componente.test.tsx` · (FR-037…FR-039, FR-042)

### Implementación

- [x] T080 [US6] `textos`, modelos, `useAuditoria`, `PaginaAuditoria` (insignia «Solo lectura»), `FiltrosAuditoria` («Hora en UTC»), `TablaAuditoria`, `FilaAuditoria` e `index` — `F/auditoria/` · (FR-037…FR-039)
- [x] T081 [US6] `auditoria.spec.ts`: filtra por categoría, por id y por correo; comprueba que las acciones de T058, T068 y T085 aparecen con su texto — `E2E/funcionales/auditoria.spec.ts` · (FR-037, FR-038, SC-008) _(simulado: 6 casos, 3 navegadores, 2026-11-24; manejador MSW filtra por accion/categoria/actorId como el backend)_

---

## Phase 10: User Story 7 — Exportación (P3) · recortable primero (HU-20)

### Pruebas

- [x] T082 [P] [US7] `solicitud.unitaria.test.ts` (13 oct → `2026-10-13T05:00:00Z`; hasta 20 oct → `2026-10-21T04:59:59Z`; vacías → `null`; «Todos» → `tipo: null` y `estados: []`) y `descarga.unitaria.test.ts` (nombre del archivo por formato) — `F/exportacion/modelo/solicitud.unitaria.test.ts`, `F/exportacion/modelo/descarga.unitaria.test.ts` · (FR-035; R-017)
- [x] T083 [US7] `PaginaExportacion.componente.test.tsx`: 11 columnas y `seudonimo` tachado; cuerpo del `POST`; descarga con `createObjectURL` espiado y liberado; «Recientes» con filas y «tú» — `F/exportacion/ui/PaginaExportacion.componente.test.tsx` · (FR-035, FR-036)

### Implementación

- [x] T084 [US7] `textos`, modelos, `useExportar` (con `Accept` por formato), `useRecientes`, `PaginaExportacion`, `FormularioExportacion`, `ExportacionesRecientes` e `index` — `F/exportacion/` · (FR-035, FR-036)
- [x] T085 [US7] `exportacion.spec.ts`: descarga CSV y GeoJSON; la cabecera del CSV es exactamente `id,tipo,severidad,estado,persistencia,km,latitud,longitud,reportes,primer_reporte,ultimo_reporte`; aparece en «Recientes» — `E2E/funcionales/exportacion.spec.ts` · (FR-035, FR-036; RF-20) _(simulado: 4 casos, 3 navegadores, 2026-11-24)_

---

## Phase 11: Polish — calidad, CI y despliegue

- [x] T086 [P] `accesibilidad.spec.ts` (axe con `wcag2a` y `wcag2aa` en las 11 rutas, con datos y con diálogos abiertos) y `teclado.spec.ts` (login, filtro del mapa, lista → detalle → moderar, revisión mensual, solo con teclado) — `E2E/accesibilidad/accesibilidad.spec.ts`, `E2E/accesibilidad/teclado.spec.ts` · (FR-043, SC-004) _(simulado: 11+2 casos axe + 4 teclado, 3 navegadores, 2026-11-24; NVDA+Firefox pendiente de campo)_
- [ ] T087 [P] Presupuesto y medición: `.size-limit.json`, `lighthouserc.json` y `mapa.pruebas.ts` (10 cargas del mapa contra «killauru-pruebas», p95 de `mapa-listo`) — `.size-limit.json`, `lighthouserc.json`, `E2E/rendimiento/mapa.pruebas.ts` · (FR-044, SC-005, SC-006) _(mapa.pruebas.ts escrito; .size-limit.json y lighthouserc.json pendientes; ejecución pendiente de entorno desplegado)_
- [ ] T088 [P] Cuentas y datos de prueba que necesita el E2E real (2 administradores, 1 conductor, anomalías en los 5 estados, 1 descartada «por revisar») documentados para la semilla de «killauru-pruebas» — `README.md` · (SC-007, SC-008)
- [ ] T089 [P] CORS propuesto para el *bucket* de R2 (`GET`, `HEAD`, `Range`, origen `https://panel.killauru.pe`, expone `Content-Range`, `ETag`) — `infra/r2-cors.json` · (FR-021; H-04)
- [ ] T090 CI del panel: tipos al día (`git diff --exit-code`), `tsc`, ESLint, `dependency-cruiser`, Vitest con cobertura y líneas, `build` + `build:simulado`, `size-limit`, Playwright simulado + axe en 3 navegadores, Lighthouse CI — `../.github/workflows/panel-ci.yml` · (FR-047, FR-048, FR-049)
- [ ] T091 Despliegue: al unir a `main`, `build` de producción → `wrangler pages deploy` (proyecto `killauru-panel`, rama `main`) → `verificar-cabeceras.mjs` contra `https://panel.killauru.pe`; secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` (H-03) — `../.github/workflows/panel-deploy.yml`, `scripts/verificar-cabeceras.mjs` · (FR-011, FR-049, SC-003)
- [x] T092 `README.md` del panel: propósito, arranque (`dev`, `build:simulado`), variables, modos de prueba, despliegue, volver atrás (Pages «Rollback» o volver a desplegar el *commit* anterior) — `README.md` · (FR-049; RNF-19 por analogía)
- [ ] T093 Antes de cada versión: `npm run e2e:pruebas` (flujos críticos contra «killauru-pruebas»), revisión manual con NVDA + Firefox y Mozilla HTTP Observatory (≥ A); anotar resultados en el calendario de simulacros de 001 — `../deploy/runbooks/simulacros.md` · (SC-003, SC-004, SC-006, SC-009)
- [ ] T094 Marcar `checklists/trazabilidad.md` y llevar al autor los pendientes de `research.md` y los huecos H-01…H-06 · (constitución I)

## Phase 12: Mejora de las pantallas de acceso (2026-11-28, pedido del autor)

Cada regla nueva empezó con su prueba en rojo (constitución VII). Evidencia:
[2026-11-28-panel-acceso](../../docs/seguimiento/evidencias/pruebas/2026-11-28-panel-acceso/README.md).

### Pruebas

- [x] T095 [P] `requisitos.unitaria.test.ts` (largo 0/9/10/128/129; coinciden con vacías y distintas; recomendaciones con tilde, ñ y espacio; las recomendaciones no bloquean) y `fuerza.unitaria.test.ts` (niveles 0–4, frase larga, más de 128 = 0) — `F/cuenta/modelo/` · (FR-052)
- [x] T096 [P] `relieve.unitaria.test.ts` (perfil determinista, dentro de su franja, usa toda la franja, aspereza, altura de la cresta) y `calzada.unitaria.test.ts` (ancho en perspectiva, eje centrado, curva de Bézier) — `compartido/ui/paisaje/` · (FR-053)
- [x] T097 `CampoContrasena.componente.test.tsx` (oculta al empezar, mostrar y volver a ocultar, `aria-pressed`, no envía el formulario); casos nuevos en `PaginaFijarContrasena` (checks obligatorios y medidor en texto) y `FormularioLogin` (ver la contraseña) — · (FR-051, FR-052)

### Implementación

- [x] T098 `CampoContrasena` (ojo dentro del campo) en login y nueva contraseña; `CampoAcceso` queda solo para el correo; íconos `eye`, `eyeoff` y `circle` — `compartido/ui/` · (FR-051)
- [x] T099 `requisitos`, `fuerza`, `RequisitosContrasena` y textos; `PaginaFijarContrasena` con campos controlados — `F/cuenta/` · (FR-052)
- [x] T101 Turnstile: si el login se monta de nuevo mientras carga el script, el aviso de carga va al montaje vigente (antes iba al desmontado y «Entrar» no se activaba). Prueba en rojo primero: `Turnstile.componente.test.tsx` — `F/login/ui/Turnstile.tsx` · (FR-005)
- [x] T102 E2E: el script simulado de Turnstile se intercepta con su consulta (`api.js?render=explicit…`); antes las E2E cargaban el Turnstile real de Cloudflare por internet (causa del caso «flaky» del 2026-11-28). Guardia: `login.spec.ts` «no sale a internet hacia Cloudflare» — `E2E/simEstado.ts` · (FR-050)
- [x] T100 Tarjeta de 480 px y fondo `FondoAndes` (cordilleras con nieve, neblina, luna y carretera que se pierde tras la loma) en `acceso.css`; reemplaza a `FondoCorredor` y las reglas `.login*` de `ops.css` — `compartido/ui/paisaje/`, `compartido/estilos/acceso.css` · (FR-053)

## Phase 13: Modo claro y oscuro con botón (2026-11-28, pedido del autor)

Sin elección, el panel sigue al sistema; el botón cambia y se recuerda (FR-054). Cada prueba se vio fallar antes de
implementar. Evidencia: [2026-11-28-panel-tema](../../docs/seguimiento/evidencias/pruebas/2026-11-28-panel-tema/README.md).

### Pruebas

- [x] T103 [P] `tema.unitaria.test.ts`: sin elección sigue al sistema, lo elegido manda, opuesto, valor guardado ajeno descartado, ida y vuelta con `data-theme` — `C/tema/modelo/` · (FR-054)
- [x] T104 [P] `preferencia.componente.test.ts`: aplica lo guardado, guarda solo `ku-tema`, vale sin permiso para guardar, avisa y deja de avisar — `C/tema/` · (FR-054)
- [x] T105 [P] `BotonTema.componente.test.tsx`: interruptor «Modo oscuro» con `aria-pressed`, ida y vuelta, dos botones con el mismo estado — `C/ui/` · (FR-054)
- [x] T106 [P] `repintarIconos.unitaria.test.ts`: al cambiar de tema se reemplazan los íconos ya cargados del mapa — `F/mapa/ui/` · (FR-054)
- [x] T107 E2E `funcionales/tema.spec.ts` (sigue al sistema, la elección sobrevive al login y a recargar, volver a claro desde la barra) y caso nuevo en `seguridad/almacenamiento.spec.ts` (solo `ku-tema`) · (FR-054, FR-006)

### Implementación

- [x] T108 `modelo/tema.ts`, `preferencia.ts` (único archivo con `localStorage` permitido por ESLint), `BotonTema` en `BarraSuperior` y `PaginaAcceso`, íconos `sun` y `moon`, `aplicarTemaGuardado()` en `main.tsx` antes del primer dibujo, `index.html` sin `data-theme` fijo y repintado de íconos en `useMapaBase` · (FR-054)
- [x] T109 Volar a la anomalía elegida: `modelo/camara.ts` (`coordenadasDe`, `camaraHacia`, `ZOOM_DETALLE` = 16), `ui/movimientos.ts` (`volarAAnomalia` con `essential: false`) y `useVueloAlElegir` en `LienzoMapa` (una vez por elección) — `camara.unitaria.test.ts` (4), `movimientos.unitaria.test.ts` (3) · (FR-055)
- [x] T110 Grupos de anomalías: `FUENTE_CON_GRUPOS` (radio 48 px, hasta zoom 14, `severidadMax`), `capaGrupos` y filtro de sueltas en `capas.ts`; `modelo/grupos.ts` (nombre `grupo-<severidad>-<cantidad>` validado); `iconoGrupo.ts` (canvas, contraste AA); `eventosGrupos.ts` (`styleimagemissing`, tocar para abrir, repintar con el tema) — `grupos`, `capas`, `iconoGrupo`, `eventosGrupos` (18 pruebas); 5 mutaciones detectadas · (FR-056)

## Phase 14: Fondo animado del acceso (2026-11-30, pedido del autor)

Paisaje andino pintado en canvas, a partir de la versión que eligió el autor: de noche, auto visto desde atrás con
luces blancas, luciérnagas, luna y Vía Láctea; de día, sol, cóndores y polen. El auto «detecta» baches con un anillo
ocre. Una foto quieta del mismo paisaje se ve de inmediato y el canvas entra encima con un fundido cuando termina de pintarse.

- [x] T111 [P] `movimiento.unitaria.test.ts`, `escena.unitaria.test.ts` y `FondoVivo.componente.test.tsx` (decorativo, SVG visible y lienzo oculto hasta estar listo, tema → modo). Vistas en rojo antes de implementar — `C/ui/paisaje/` · (FR-053)
- [x] T113 Foto quieta al instante (pedido del autor: antes se veía un momento el dibujo SVG anterior): `vivo/foto.ts` y `scripts/generar-fotos-fondo.mjs` generan `fotos/noche.webp` (60 kB) y `fotos/dia.webp` (82 kB) con el mismo código; foto y animación comparten el encuadre 16:9 (`marco`), así la animación cae justo encima; las nubes crecen con la pantalla. Pruebas en rojo primero: foto según el tema y encuadre 16:9. Se borró el SVG `FondoAndes` de T100 con `escena`, `relieve`, `calzada`, sus pruebas de T096 y los colores `--paisaje-*` que solo usaba él; quedan `--paisaje-cielo-bajo` y `--paisaje-pie` (contraste medido sobre las fotos: 5,9:1 de día y 8,3:1 de noche) — `C/ui/paisaje/` · (FR-053)
- [x] T112 `vivo/` en piezas de menos de 200 líneas: cielo, montes (sombreado por punto), frente, suelo, formas, árboles, auto, ambiente, animados, cuadro, capas y motor; `FondoVivo` en `PaginaAcceso`. El código llega en un archivo aparte (`motor-*.js`, 14 kB gzip) y las capas se pintan por partes (`respirar`), así el formulario responde mientras tanto; capas guardadas por tema y tamaño; viento y grano se apagan si el equipo no llega a 40 cuadros/s; con «reducir movimiento», un solo cuadro quieto — `C/ui/paisaje/` · (FR-053)

## Phase 15: Diseño 2026-12 de las cinco pantallas (2026-12-02, pedido del autor)

El autor aprobó el prototipo `KillaUru-Panel.html` con datos reales y pidió implementarlo «tal cual», con TDD, AAA,
KISS y Clean Code, sin tocar el backend ni los contratos. Es la v1 para presentar; los vacíos encontrados van a la v2.

- [x] T114 [P] Pruebas en rojo primero: `SelectorTema`, `CabeceraPagina`, `titularResumen`, contraste de los tokens nuevos (`--lado-*`, `--tinte*`, `--dato`) y el menú lateral con búsqueda, tema y estado del servicio — `C/ui/`, `C/estilos/`, `F/resumen/`, `app/marco/` · (FR-054, FR-057)
- [x] T115 Tokens claro y oscuro nuevos; menú lateral oscuro sin barra superior (`BarraSuperior` y `migas()` borrados); `PieSesion` con estado del servicio, selector de tema y sesión; Resumen con cabecera, titular, selector de días y «Últimos cambios» con placas — `C/estilos/`, `app/marco/`, `F/resumen/` · (FR-054, FR-057)
- [x] T116 [P] Pruebas del mapa: `interruptores.unitaria.test.ts` (`alternarEstado`, `contarPorEstado`) y `TarjetaFiltros.componente.test.tsx` (ruta, interruptores con cantidad, periodo con botones) — `F/mapa/` · (FR-022, FR-057)
- [x] T117 Mapa a pantalla completa con tarjetas flotantes (`TarjetaFiltros` reemplaza a `BarraFiltros`, `mapa.css`); los filtros siguen en la URL igual que antes — `F/mapa/` · (FR-022, FR-057)
- [x] T118 [P] Pruebas de Moderación: `titularModeracion`, `lineaPorRevisar` / `lineaPendiente` y página (cola, caso elegido, decisión, pendientes de solo lectura) — `F/moderacion/` · (FR-028, FR-029, FR-057)
- [x] T119 Moderación con cola y detalle (`ColaCasos`, `CabeceraCaso`, `DetallePorRevisar`, `DetallePendiente`; borradas las tablas); el caso elegido vive en `?caso=` — `F/moderacion/` · (FR-028, FR-029, FR-057)
- [x] T120 Usuarios (`titularUsuarios`, `TarjetaRevision` con RNF-10, reemplaza `AvisoRevision`) y Auditoría (`titularAuditoria`, tarjeta «Inmutable», categorías con botones); pruebas en rojo primero — `F/usuarios/`, `F/auditoria/` · (FR-031, FR-034, FR-035, FR-057)
- [x] T121 E2E ajustados al diseño (tema, mapa, teclado, moderación, auditoría) y dos fallas de axe corregidas (contraste del pie y de la búsqueda de Usuarios, enlace subrayado en «Últimos cambios»); 682 Vitest, 136 E2E, ESLint, `tsc`, dependency-cruiser en verde · (FR-057, RNF-16)
- [x] T122 Perfil del corredor en el Resumen (pedido del autor tras revisar el panel: «el mapita azul por kilómetro»): `scripts/generar-perfil.mjs` lee la vía del GeoJSON y la altitud SRTM 90 m (OpenTopoData) cada 2 km y escribe `config/perfilCorredor.ts`; `modelo/perfil.ts` (`altitudEnKm`, `puntoMasAlto`, `escalaPerfil`) y `PerfilCorredor` reemplazan a `FranjaCorredor`. Pruebas en rojo primero — `F/resumen/`, `config/` · (FR-019, FR-057)
- [x] T123 Usuarios: con pantallas de unos 1 366 px los botones ⋮ de la tabla se montaban sobre «Revisión de privilegios»; ahora la tarjeta baja debajo de la tabla cuando no caben juntas — `C/estilos/paginas.css` · (FR-031, FR-057)
- [x] T124 Fondo del acceso sin trabones con el zoom: `vivo/repintado.ts` (`hayQueRepintar` compara píxeles reales, CSS × densidad; `otroModo`, `claveCapas`) y el motor estira lo pintado; mide el fondo con `ResizeObserver` y no la ventana, así con zoom alto la animación cubre lo mismo que la foto (antes se veían dos lunas). Pruebas en rojo primero: `repintado.unitaria.test.ts` y `e2e/funcionales/fondo.spec.ts` — `C/ui/paisaje/` · (FR-053) — **Revertida el 2026-12-02 a pedido del autor:** el fondo del acceso volvió a la versión del 2026-11-30.
- [x] T125 Los dos temas se pintan antes de mostrar la animación (mientras se ve la foto quieta): el primer cambio de tema ya no congela la animación (medido en la PC del autor: el peor cuadro pasó de 1,6 s a 34 ms) — `vivo/motor.ts` · (FR-053) — **Revertida el 2026-12-02 a pedido del autor:** el fondo del acceso volvió a la versión del 2026-11-30.
- [x] T126 Corrige T125 tras la revisión del autor («demora más en fluir»): se pinta solo el tema actual (la animación vuelve a aparecer a los ~2 s); un tema aún no pintado se pinta con la animación oculta y su foto a la vista, sin cuadro congelado. Se probaron y descartaron, con medición y comparación del autor, un ayudante (Web Worker) y el calentamiento invisible. La medición de equipo lento ignora el primer segundo (`Medidor`, prueba en rojo primero: `arranque.unitaria.test.ts`) — `vivo/motor.ts`, `vivo/arranque.ts` · (FR-053) — **Revertida el 2026-12-02 a pedido del autor:** el fondo del acceso volvió a la versión del 2026-11-30.
- [x] T127 Mapa completo con tarjetas encima: el mapa sabe cuánto tapa cada tarjeta y desde qué borde (`margenesTapados` → `setPadding`, se recalcula si cambia su tamaño), así encuadrar y volar a una anomalía usan solo la parte libre; y los límites tienen holgura (`conHolgura`: medio corredor a cada lado) para arrastrar el inicio y el final de la vía fuera de las tarjetas. Pruebas en rojo primero: `margenes.unitaria.test.ts`, `limites.unitaria.test.ts` — `F/mapa/modelo/`, `F/mapa/ui/useMargenesDeTarjetas.ts` · (FR-021)
- [x] T128 Lo urgente primero en el acceso: el desafío anti-bot pide prioridad al montarse y la suelta con el token, el error o al desmontarse; el paisaje animado espera su turno (máximo 5 s) y `preconnect` a Cloudflare. El paisaje se pinta una sola vez a 1280 × 720 y se estira con `object-fit: cover` como la foto. Medido (producción, 1366 × 768): Cloudflare arrancaba a los 3,0–3,7 s y ahora a los 0,7 s. Pruebas en rojo primero: `turno.unitaria.test.ts`, `Turnstile.componente.test.tsx` — `C/ui/paisaje/turno.ts`, `F/login/ui/Turnstile.tsx`, `vivo/motor.ts` · (FR-053)

---

## Dependencies & Execution Order

Phase 1 → Phase 2 → US1 (login) → US2 (mapa) → US5 (usuarios: aporta `useActores`, que usan el detalle del mapa, el Resumen y la Auditoría) → US8 → (US3, US4, US6 en paralelo) → US7 → Polish. US3 necesita el detalle de US2; US4 necesita `useMapaAdmin` (US2), las listas de US3 y `useRevision` (US5); US6 necesita `useActores` (US5); US7 necesita `consultarAuditoria` de US6 para «Recientes». El E2E real (T093) necesita 001, 003, 004, 006 y 007 desplegados en «killauru-pruebas» con H-02 resuelto; el mapa base necesita H-04 (008). Sin H-04, el mapa funciona con la lista y un aviso.
