# Cierre de spec 010 — Panel administrativo

**Revisado:** 2026-11-28. **Estado:** E2E local completado; cierre de producción no acreditado.
**Seguimiento:** 121/128 tareas marcadas; 7 pendientes en tasks.md (T087–T091, T093 y T094).
[Requisitos](spec.md) · [Tareas](tasks.md) · [Pruebas](pruebas.md) · [Plan de cierre global](../../docs/guias/cierre-y-despliegue.md)

## Dependencias

Depende de contratos 001–007 y del entorno real.

## Evidencia disponible

UI y 389 casos Vitest aprobados. Playwright descubre casos organizados por propósito; eso no demuestra que se ejecuten con éxito.

**Fidelidad al prototipo (2026-11-22):** el panel se veía sin estilos (hojas CSS sin importar, `Boton` con clases
inexistentes, `Marco` sin montar) y el Mapa nunca abría (lazy doble, capas antes del `load`, eventos sobre la fuente, íconos
sin preparar y fuera de FR-023). Se portó el CSS del prototipo con sus nombres de clase, se montó el armazón, se rehicieron
las 7 vistas y el login, y se alinearon con el contrato 003 `inicio-sesion`, `cerrar-sesion`, `SesionPanel` y `/me`. Nuevas
pruebas: rutas frente a los contratos, variables CSS, páginas de las rutas, sesión, armazón y pestaña en la dirección.
**416 Vitest, ESLint y `tsc -b` en verde.** [Evidencia: prototipo junto a lo real](../../docs/seguimiento/evidencias/pruebas/2026-11-22-panel-prototipo/README.md).

**Parte 6 — calidad, AAA y E2E (2026-11-24):** funciones ≤ 20 líneas (0 errores ESLint), AAA en todas las pruebas
(detector TypeScript), 8 bugs corregidos con TDD (rutas de correo, severidad, sesión entre pestañas, contraste, foco).
Simulador MSW con estado en memoria y tabla RN-07. 62 casos E2E funcionales, de accesibilidad y seguridad,
todos en verde en los 3 navegadores.
**499 Vitest, 62×3 E2E, ESLint y `tsc -b` en verde.** [Evidencia: parte 6](../../docs/seguimiento/evidencias/pruebas/2026-11-24-panel-parte6/README.md).

**Mejora de las pantallas de acceso (2026-11-28):** tarjeta de 480 px con letra de 17 px, ojo para ver la
contraseña, requisitos con check y medidor de fuerza en la nueva contraseña (obligatorios = servidor, D13), y el fondo
con el paisaje del corredor dibujado en el navegador. FR-051…FR-053, T095–T100, con TDD (pruebas en rojo primero). Al correr las E2E aparecieron dos defectos de Turnstile
(T101 en el componente, T102 en la simulación): las E2E cargaban el Turnstile real de Cloudflare.
**548 Vitest (85,2 % de líneas), 126 E2E sin reintentos, ESLint, `tsc -b`, dependency-cruiser y build en verde.**
[Evidencia: pantallas de acceso](../../docs/seguimiento/evidencias/pruebas/2026-11-28-panel-acceso/README.md).

**Modo claro y oscuro (2026-11-28):** interruptor «Modo oscuro» en la barra superior y en el acceso. Sin elección
sigue al sistema; la elección se recuerda con la clave `ku-tema` (FR-054, única excepción a la regla de
`localStorage`, que no guarda datos personales ni de sesión). T103–T108 con TDD. **575 Vitest (85,3 % de líneas), 134 E2E sin reintentos, ESLint, `tsc -b`, dependency-cruiser y build en verde.**
[Evidencia: modo claro y oscuro](../../docs/seguimiento/evidencias/pruebas/2026-11-28-panel-tema/README.md).

**Mapa: volar a la anomalía y grupos (2026-11-28):** al elegir una anomalía la cámara vuela hasta ella (FR-055); de lejos, las cercanas se juntan en un círculo con la cantidad y el color de la más grave, y tocarlo acerca (FR-056). T109–T110 con TDD y 5 mutaciones detectadas. **600 Vitest (86,6 % de líneas), E2E de mapa, tema y moderación (12) sin reintentos, ESLint, `tsc -b`, dependency-cruiser y build en verde.** Revisado a ojo en Chromium con el panel simulado.

## Qué falta localmente

15 casos vacíos convertidos a fixme; varios flujos con skip. Faltan 11 tareas E2E/calidad, datos de prueba, CORS, CI completo y aceptación. Desde el 21 de noviembre, e2e:pruebas usa configuración separada sin servidor local y requiere PANEL_URL; todavía no tiene archivos *.pruebas.ts. Preparar entorno, datos y escenarios reales antes de ejecutar.

## Qué falta en el entorno desplegado

Login/renovación/revocación y roles reales; cookies/CSRF; moderación/auditoría/exportación; almacenamiento, teclado/NVDA, cabeceras/CSP, presupuesto y tiempos; despliegue y rollback por SHA.

## Inventario de tareas abiertas

Las casillas se mantienen únicamente en [tasks.md](tasks.md); esta tabla es una fotografía
de la revisión. “Local” incluye implementación/documentación y preparación de escenarios.
“Desplegado/campo” exige resultados externos. Una tarea puede necesitar ambos.

| Tarea | Etapa principal | Entregable pendiente |
|---|---|---|
| T032 | Local | `sesion.spec.ts` (simulado): MSW responde 401 `token_invalido` una vez → la pantalla sigue sin ir al login; renovación rechazada → login con «Tu sesión terminó. Vuelve a entrar.»; «Salir» en una pestaña lleva a la otra al login |
| T033 | Local | `login.spec.ts` (simulado y pruebas): entrar, credenciales malas, bloqueo 423 tras 3 fallos (pruebas), conductor → «Esta cuenta no tiene acceso al panel.», en los 3 navegadores |
| T034 | Local | `almacenamiento.spec.ts`: al final de cada flujo, `localStorage`, `sessionStorage`, IndexedDB y `document.cookie` vacíos de datos personales y tokens |
| T050 | Local | `mapa.spec.ts`: intercepta la primera petición sin parámetros (SC-001); cambia filtros; la dirección copiada abre lo mismo; la lista es navegable con teclado |
| T058 | Local | `usuarios.spec.ts`: invitar, cambiar rol, desactivar con motivo, activar, reenviar y revisión mensual |
| T062 | Local | `cuenta.spec.ts`: las 3 páginas; el fragmento no queda en el historial ni en la barra |
| T068 | Local | `moderacion.spec.ts`: las 4 acciones y un 409 provocado por otra pestaña |
| T081 | Local | `auditoria.spec.ts`: filtra por categoría, por id y por correo; comprueba que las acciones de T058, T068 y T085 aparecen con su texto |
| T085 | Local | `exportacion.spec.ts`: descarga CSV y GeoJSON; la cabecera del CSV es exactamente `id,tipo,severidad,estado,persistencia,km,latitud,longitud,reportes,primer_reporte,ultimo_reporte`; aparece en «Recientes» |
| T086 | Local | `accesibilidad.spec.ts` (axe con `wcag2a` y `wcag2aa` en las 11 rutas, con datos y con diálogos abiertos) y `teclado.spec.ts` (login, filtro del mapa, lista → detalle → moderar, revisión mensual, solo con teclado) |
| T087 | Local | Presupuesto y medición: `.size-limit.json`, `lighthouserc.json` y `rendimiento.spec.ts` (10 cargas del mapa contra «killauru-pruebas», p95 de `mapa-listo`) |
| T088 | Local | Cuentas y datos de prueba que necesita el E2E real (2 administradores, 1 conductor, anomalías en los 5 estados, 1 descartada «por revisar») documentados para la semilla de «killauru-pruebas» |
| T089 | Local | CORS propuesto para el *bucket* de R2 (`GET`, `HEAD`, `Range`, origen `https://panel.killauru.pe`, expone `Content-Range`, `ETag`) |
| T090 | Local | CI del panel: tipos al día (`git diff --exit-code`), `tsc`, ESLint, `dependency-cruiser`, Vitest con cobertura y líneas, `build` + `build:simulado`, `size-limit`, Playwright simulado + axe en 3 navegadores, Lighthouse CI |
| T091 | Desplegado/campo | Despliegue: al unir a `main`, `build` de producción → `wrangler pages deploy` (proyecto `killauru-panel`, rama `main`) → `verificar-cabeceras.mjs` contra `https://panel.killauru.pe`; secretos `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID` (H-03) |
| T093 | Desplegado/campo | Antes de cada versión: `npm run e2e:pruebas` (flujos críticos contra «killauru-pruebas»), revisión manual con NVDA + Firefox y Mozilla HTTP Observatory (≥ A); anotar resultados en el calendario de simulacros de 001 |
| T094 | Local | Marcar `checklists/trazabilidad.md` y llevar al autor los pendientes de `research.md` y los huecos H-01…H-06 |

## Criterio de cierre

- Requisitos de esta spec trazados a escenarios y aserciones reales, sin pendientes críticos omitidos.
- Compilación, pruebas, arquitectura y cobertura exigida aprobadas para el mismo commit.
- Contratos y parámetros efectivos contrastados; sin sustituir servicios reales silenciosamente.
- Resultados desplegados con fecha, SHA, entorno, datos, conteos, latencias y enlaces a informes.
- Incidencias resueltas y regresión ejecutada; rollback/restauración cuando corresponda.

Los resultados de la sesión anterior están en [estado-implementacion.md](../../docs/seguimiento/estado-implementacion.md).
Las revisiones históricas conservan sus fechas; no acreditan este candidato por sí solas.

**Diseño 2026-12 de las cinco pantallas (2026-12-02):** menú lateral oscuro sin barra superior, cabecera con titular
calculado de los contratos, mapa con tarjetas flotantes, Moderación con cola y detalle, Usuarios con «Revisión de
privilegios» y Auditoría con tarjeta «Inmutable» (FR-057). T114–T121 con TDD. Backend y contratos sin cambios.
**682 Vitest, 136 E2E (Chromium y Edge) incluida axe sin violaciones, ESLint, `tsc`, dependency-cruiser en verde.**
Local con la API simulada; [evidencia](../../docs/seguimiento/evidencias/pruebas/2026-12-02-panel-diseno/README.md).
Después, T122–T123: el Resumen muestra el perfil de altitud real de la vía (SRTM 90 m) con las anomalías encima, y en
Usuarios la tarjeta de revisión baja cuando la pantalla es angosta. **695 Vitest y 136 E2E en verde.**
Luego T124–T126: el fondo del acceso no se repinta con el zoom (se estira) y pinta solo el tema actual (T126 corrige la espera de T125); zoom y cambio de
tema pasaron de 1 a 2,4 s de tareas largas a ninguna. **703 Vitest y 140 E2E.**
T124–T126 se revirtieron a pedido del autor: el login volvió a la versión original (**700 Vitest y 136 E2E**).
T127: el mapa encuadra en la parte que no tapan las tarjetas flotantes y deja arrastrar el inicio y el final de la vía
fuera de ellas. **712 Vitest y 140 E2E.**
T128: en el acceso, Cloudflare arranca a los 0,7 s (antes 3 a 3,7 s): el paisaje espera a que termine y se pinta una
sola vez a 1280 × 720. **705 Vitest y 136 E2E.**
