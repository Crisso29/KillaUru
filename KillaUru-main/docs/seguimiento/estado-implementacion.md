# Estado verificable de KillaUru

> Seguimiento actual. [Volver al índice de documentación](../README.md).

**Revisión base:** 2026-11-15. **Commit base:** `5e5e86b`, con cambios de organización sin commit.
Actualización de organización 2026-11-21: suites del panel identificadas por sufijo,
configuración E2E desplegada separada y T017 de Android reabierta por validación de ejemplos pendiente.
Los resultados de noviembre 15 conservan su fecha; no representan una repetición de todas las suites.
La [revisión de organización](../historial/revision-organizacion-tests.md) registra las comprobaciones
del 21 de noviembre y los tres errores de compilación que impiden ejecutar Android.
Este informe sustituye el resumen desactualizado del 9 de noviembre.
[Índice de pruebas](../guias/pruebas.md) · [Calidad y seguridad](../guias/calidad-y-seguridad.md) · [Cierre y despliegue](../guias/cierre-y-despliegue.md)

## Seguimiento actual

Conteos de casillas en `tasks.md`, recontados el 2026-11-28; no son cobertura ni certificación de producción.

| Spec | Área | Marcadas / total | Pendientes |
|---|---|---:|---:|
| 001 | Plataforma | 78/87 | 9 |
| 002 | Auditoría | 35/38 | 3 |
| 003 | Identidad | 65/65 | 0 |
| 004 | Anomalías | 57/59 | 2 |
| 005 | Ingesta | 39/42 | 3 |
| 006 | Consulta de mapa | 32/35 | 3 |
| 007 | Dashboard | 24/26 | 2 |
| 008 | Android | 123/134 | 11 |
| 009 | Dataset/modelo | 45/74 | 29 |
| 010 | Panel | 121/128 | 7 |
| **Total** | | **619/688** | **69** |

Panel tenía 88 tareas marcadas. Se reabrieron 11 por E2E vacíos u omitidos:
T032, T033, T034, T050, T058, T062, T068, T081, T085, T086 y T087.
No se retiró funcionalidad: se corrigió el seguimiento para reflejar la evidencia.

ML tenía 46 tareas marcadas. El 2026-11-23 se reabrieron 7 al contrastarlas con las pruebas reales (T027, T033, T034,
T042, T050, T060 y T061) y se corrigieron ese mismo día, junto con T038, T039, T044, T045 y T064, que también estaban
marcadas sin cumplir lo prometido. T036 se reabrió: la partición no estaba declarada ni congelada. Android suma T130
(la app debe adoptar el contrato `p1` del modelo) y T129 (antes numerada T128 por error)
([evidencias](evidencias/pruebas/2026-11-23-ml/README.md)).

## Actualización documental y verificación de pendientes

Se cerraron solo cinco entregables documentales: 001/T055, 005/T033, 006/T028, 007/T021 y 009/T072. Se reabrieron 001/T042 (contratos incompletos) y 001/T067 (captura real de logs/trazas no cubierta por el filtro sintético). Las checklists se conciliaron con sus tareas abiertas; detalle en [revisión documental](../historial/revision-documental.md). Los resultados de tests de abajo proceden de la revisión local anterior de esta sesión; no se repitieron por estos cambios exclusivamente documentales.

## Organización aplicada

- 76 archivos C# de integración por spec y propósito; contenido idéntico verificado con SHA-256.
  Se conservan proyectos, namespaces y fixtures.
- ML separado en unitarias, integración, E2E sintético y arquitectura.
- E2E del panel separado en funcionales, seguridad, accesibilidad y rendimiento.
- Una guía `pruebas.md` por spec; guía común, criterios de calidad y reglas de mantenimiento.
- 15 pruebas vacías del panel figuran como `fixme`, sin falsas aserciones de éxito.
- Corregidas la raíz del test de líneas ML y la escritura UTF-8 de sus fixtures CSV.
- Actualizadas referencias a archivos trasladados y documentación de estado.

## Evidencia local de esta revisión

Windows/PowerShell, SDK .NET del repositorio, Node local y Python 3.11 de `ml/.venv`.
Los resultados corresponden al árbol de trabajo, no al estado remoto de CI.

| Comprobación | Resultado |
|---|---|
| `dotnet build KillaUru.sln --no-restore` | 0 errores; 2 advertencias de permisos de metadatos de la extensión VS Code |
| Anomalías / Auditoría / Identidad | 100 / 22 / 89 aprobados |
| Ingesta / Mapa / Dashboard / Shared | 46 / 44 / 23 / 62 aprobados |
| Arquitectura backend | 485 aprobados |
| **Backend sin Docker** | **871 aprobados, 0 fallidos, 0 omitidos** |
| Panel: `npm test` | 389 casos en 52 archivos aprobados; avisos de navegación no implementada en jsdom |
| Panel: `npm run e2e -- --list` | 159 casos en 13 archivos, incluidos pendientes y repetición por navegador; solo descubrimiento |
| ML: `python -m pytest` | Primera ejecución: 127 aprobados, 1 fallo de codificación de fixture en Windows |
| ML tras corregir UTF-8 | `python -m pytest tests/integracion/test_estado.py tests/arquitectura`: 6/6 aprobados |
| **ML, suite completa 2026-11-23** | **174 aprobadas, 0 fallidas, 0 omitidas**; cobertura 97 % (líneas y ramas); ruff limpio; `.tflite` reproducible byte a byte — [evidencias](evidencias/pruebas/2026-11-23-ml/README.md) |
| **Backend completo 2026-11-23** (`generar-resultados.ps1`) | **1 155: 1 152 aprobadas, 0 fallidas, 3 omitidas**; dominio 97–100 %; DT-03 y DT-04 resueltos — [evidencias](evidencias/pruebas/2026-11-23-backend-parte3/README.md) |
| **Backend tras Postman 2026-11-23** | **1 167: 1 164 aprobadas, 0 fallidas, 3 omitidas**; Newman: 62 peticiones, 281 comprobaciones, 0 fallas — [evidencias](evidencias/pruebas/2026-11-23-postman/README.md) |
| Integración backend | Compila y xUnit lista los casos; no ejecutada contra PostgreSQL |

Desde `backend/`: `dotnet test --project tests/KillaUru.<Modulo>.Tests --no-build`.
Arquitectura usa `KillaUru.Arquitectura.Tests`. Panel y ML se ejecutan desde sus carpetas.
Vitest necesitó permiso fuera del sandbox: esbuild no podía leer directorios ascendentes.

No se repitió todo ML después del cambio de codificación: se verificaron los cinco casos
del archivo afectado y la regla de líneas. Los demás 122 casos no se modificaron después
de su ejecución aprobada. No se ocultaron advertencias de TensorFlow/sklearn.

## Pendientes para certificar el cierre

La deuda técnica ya demostrada (procesamiento, pools, *healthcheck*, prueba intermitente) está en
[deuda-tecnica.md](deuda-tecnica.md), con su ubicación en el código y la tarea que la sigue (001/T082–T084, 005/T041).

- **Integración:** no se encontró Docker en PATH; falta ejecutar Testcontainers.
- **E2E backend:** el recorrido compartido conserva dos casos con `Skip` y pasos sin implementar.
- **005/006:** ambas tienen contrato HTTP aprobado el 2026-11-21 con Testcontainers (005/T034 4/4, 006/T029 5/5).
  005/T012 (recepción HTTP con PostgreSQL real) está cerrada con 17/17 escenarios. Faltan el resto de pruebas
  con PostgreSQL de 005 (T011, T020, T024, T027, T030, T032) y las de API de 006. 006/T029 corrigió un 400 real con `?severidad=4,5` y `?estado=a,b`.
- **Prueba intermitente:** `003/ConsolaPrivacidadTests` falló 1 vez en 2 ejecuciones de la suite completa
  (`ArgumentOutOfRangeException` en `StringWriter`). Sola pasó 3/3. El sink de prueba no es seguro entre hilos.
  No reapareció después de quitar las purgas de Ingesta de `FabricaApi` (2 ejecuciones); no está demostrado que fuera esa la causa.
- **005/T012 bloque C:** halló un 500 real con cuerpos de más de 256 KB en Kestrel, `datos_invalidos` en vez de
  `lote_invalido` y errores sin `problem+json`. Corregido; detalle en `specs/005-modulo-ingesta/cierre.md`.
- **Carga k6 (2026-11-21, local, misma máquina):** [progresiva hasta 2 000 usuarios](evidencias/carga/2026-11-21-local-progresiva-2000/README.md).
  Metas de 300 (RNF-01, RNF-02) cumplidas, 0 5xx y 503 de defensa desde 1 000. ~~El procesamiento (77 eventos/s) es
  más lento que la llegada desde 300 usuarios: riesgo para RNF-23, pendiente de medir y diagnosticar.~~ **DT-01 resuelta 2026-11-24.** Repetir en la VM.
- **Etapa 1 de escala (2026-11-28, local con 1 núcleo como la VM real):** [mapa y procesamiento](evidencias/carga/2026-11-28-local-etapa1/README.md).
  Mapa 115 → 374 consultas/s (006/T034); procesamiento 113 → 166 eventos/s (005/T042, 004/T060). La VM real es de
  1 OCPU / 6 GB (R-04): el compose de producción se ajustó y lo vigila `RecursosVmProduccionTests`.
- **Diagnóstico (2026-11-22):** [trabajadores y pool](evidencias/carga/2026-11-22-local-trabajadores-y-pool/README.md). Más
  trabajadores empeoran; el procesamiento se frena al crecer los datos. Faltaba `Maximum Pool Size=30` (§3.7, ARQ-22):
  bajo ráfaga daba 500 por error 53300. Ya está configurado y vigilado por `PoolDeConexionesTests`. ~~Quedan 3 pools (techo real 90, pendiente DT-02).~~ **DT-02 resuelta 2026-11-24.**
- **Pruebas y cobertura del backend (2026-11-22):** [1 153 pruebas, 0 fallidas, 3 pendientes; dominio ≥ 97 %, backend 78,8 %](evidencias/pruebas/2026-11-22-backend/README.md),
  generado con `backend/tests/generar-resultados.ps1`.
- **Pruebas y cobertura del panel (2026-11-22):** [389 Vitest aprobadas; 75,1 % de líneas; E2E: solo `resumen.spec.ts` implementado, 147 casos `skip/fixme`](evidencias/pruebas/2026-11-22-panel/README.md).
- **Panel — parte 6 (2026-11-24):** [499 Vitest, 62×3 E2E (Chromium/Firefox/Edge), ESLint 0 errores](evidencias/pruebas/2026-11-24-panel-parte6/README.md). Funciones ≤ 20 líneas, AAA en todas las pruebas, 8 bugs corregidos (rutas de correo, severidad, sesión entre pestañas, contraste, foco). Simulador MSW con RN-07. 62 casos E2E en verde en 3 navegadores (todo simulado). T087 y entorno desplegado pendientes.
- **DT-01 resuelta (2026-11-24):** Fix A `MarcarLoteAsync` → 1 commit WAL por lote (antes: N fsyncs, 38 % del tiempo en disco). Fix B proyección slim `DesdeAsync` → 5 columnas sin geometría `Posicion`. 9 tests unitarios nuevos en `KillaUru.Ingesta.Tests`; 1179/1182 en verde (3 omitidos de despliegue sin Docker). 005/T041 cerrado.
- **DT-02 resuelta (2026-11-24):** `NpgsqlDataSourceBuilder` + `UseNetTopologySuite()` en `ConfiguracionExtensions`; singleton de `NpgsqlDataSource` compartido por todos los `DbContext` vía DI. Un pool real de 30 conexiones (antes 3 × 30 = 90). 3 tests `UnFuenteConexionesTests` en verde; 921 pruebas unitarias sin fallas. 001/T082 cerrado.
- **Suite backend completa (2026-11-21, Docker, 2 ejecuciones seguidas):** 1141 casos: 1138 aprobados, 0 fallidos y 3 omitidos (E2E pendientes).
- **Panel — pantallas de acceso (2026-11-28):** [tarjeta de 480 px, ojo para ver la contraseña, requisitos con check y medidor, paisaje del corredor](evidencias/pruebas/2026-11-28-panel-acceso/README.md). FR-051…FR-053, T095–T102 con TDD; 548 Vitest (85,2 % de líneas), 126 E2E sin reintentos, ESLint, `tsc -b`, dependency-cruiser y build en verde.
- **Panel — modo claro y oscuro (2026-11-28):** [interruptor en la barra y en el acceso; sin elección sigue al sistema y la elección se recuerda](evidencias/pruebas/2026-11-28-panel-tema/README.md). FR-054, T103–T108 con TDD. 575 Vitest (85,3 % de líneas), 134 E2E sin reintentos, ESLint, `tsc -b`, dependency-cruiser y build en verde.
- **Panel — fondo animado del acceso (2026-11-30):** paisaje andino en canvas (noche: auto con luces blancas, luciérnagas, luna; día: sol, cóndores, polen) sobre una foto quieta del mismo paisaje (WebP propia, 60 kB de noche y 82 kB de día) que se ve primero, con el mismo encuadre 16:9, así no salta a otro dibujo. Medido en desarrollo: al cambiar de tema el pintado va en partes de 220 ms como máximo (antes un solo bloque de ~0,5 s). 631 Vitest aprobadas (se borraron las 13 del SVG anterior, que ya no se usa), ESLint y TypeScript sin errores, presupuesto `index-` 108,5 kB / 120 kB. FR-053
- **Panel — diseño 2026-12 de las cinco pantallas (2026-12-02):** [menú lateral oscuro, titulares calculados, mapa con tarjetas flotantes, Moderación con cola y detalle, Usuarios y Auditoría nuevos](evidencias/pruebas/2026-12-02-panel-diseno/README.md). FR-057, T114–T121 con TDD; backend y contratos sin cambios. 682 Vitest, 136 E2E sin violaciones de axe, ESLint, `tsc` y dependency-cruiser en verde. Local, API simulada. Luego T122–T123: perfil de altitud del Resumen y Usuarios sin botones encimados (695 Vitest, 136 E2E). T124–T126: mejoras de fluidez del fondo del acceso, revertidas a pedido del autor (el login volvió a la versión original). T127: el mapa encuadra en la parte que no tapan las tarjetas y deja ver el inicio y el final de la vía (700 Vitest, 136 E2E tras revertir el fondo). T128: en el acceso, Cloudflare arranca a los 0,7 s (antes 3 a 3,7 s); el paisaje espera su turno y se pinta fijo a 1280 × 720 (705 Vitest, 136 E2E).
- **Despliegue preparado para AWS (2026-11-29, sin desplegar aún):** `cd.yml` publica la imagen de la API para
  amd64 y arm64 (antes solo arm64), para la demo del sprint 3 en una EC2 x86 de AWS (`killauru.app`); Oracle A1
  sigue siendo la producción de R-04. Se corrigió la ruta SSH del túnel (`ssh://172.30.0.1:22`, antes `localhost`,
  que dentro del contenedor no llega a la VM) y se agregó el `docker login ghcr.io` que faltaba
  ([desplegar.md](../../backend/deploy/runbooks/desplegar.md), [secretos.md](../../backend/deploy/runbooks/secretos.md)).
  T072 sigue abierta: falta crear el acceso y los secretos y comprobar un despliegue real.
  **Dominio configurable (2026-11-29):** el backend toma el dominio de `KU_DOMINIO` (`DominioConfigurableTests`, 7
  pruebas), la app tiene la variante `demo` fija a `killauru.app` (`RedSeguraTest`) y la publicada sigue fija a
  `killauru.pe`; panel y CDN lo toman de variables de GitHub. Detalle en [desplegar.md](../../backend/deploy/runbooks/desplegar.md#un-dominio-que-se-cambia-con-configuración).
  **Respaldo a R2 con llave mínima (2026-11-29):** en la VM de la demo, el respaldo previo a migrar falló con 403:
  la llave solo escribe objetos del bucket y rclone intentaba revisar o crear el bucket. `respaldar.sh` ahora usa
  `RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true` (`RespaldoR2Tests`); con esa opción, la misma llave subió un archivo de prueba.
  **Demo desplegada (2026-11-29):** primer despliegue a mano de `bb77cba` en la EC2 (el túnel vive en el compose, así
  que el CD no puede entrar antes); `https://api.killauru.app/health/ready` respondió 200 desde fuera. El panel se
  publicó en `panel.killauru.app` y sus 5 cabeceras pasan `verificar-cabeceras.mjs`; la verificación de Panel Deploy
  había fallado por revisar antes de que Cloudflare sirviera la versión nueva, y ahora reintenta hasta 1 min
  (`esperar-cabeceras.seguridad.test.ts`). Después, el CD automático pasó, se creó el primer administrador y se subió
  el mapa v1 (`app-datos-r2`, compilación Protomaps `20261128`: las diarias se borran a los pocos días).
  **Mapa del panel vacío (2026-11-29):** el estilo del CDN pide las letras a `protomaps.github.io`, que la CSP del
  panel bloquea, y MapLibre descarta las teselas enteras si faltan letras. El panel ahora sirve las mismas letras que
  la app (`public/fuentes`, Noto Sans con su licencia OFL) y cambia `glyphs` al cargar el estilo (`glifos.ts`).
  Publicado eso, el mapa seguía vacío: la CSP tenía `worker-src blob:`, pero el panel sirve el worker de MapLibre
  como archivo propio (`setWorkerUrl`), así que el navegador no lo dejaba arrancar. La plantilla vuelve a
  `worker-src 'self'`, como fijó research.md (prueba en `cabeceras.seguridad.test.ts`). Comprobado con una página que
  aplica la misma CSP, el estilo y el mapa reales. Publicado, el autor vio el mapa en `panel.killauru.app`.
  **Mapa limitado al corredor (2026-11-30):** fuera del recorte solo había fondo vacío. El panel lee los límites del
  propio archivo del mapa (Pisco–Ayacucho) y no deja mover ni alejar más allá (`limites.ts`); abre mostrando el
  corredor entero. Comprobado en la página de prueba: al pedir zoom 3 y arrastrar lejos, la vista se queda dentro.
  **Vía Los Libertadores dibujada (2026-11-30):** el panel lee el corredor que publica el CDN (lo indica el
  `manifiesto.json` junto al mapa) y dibuja la vía en amarillo con borde, el tramo demo (km 268–335) resaltado y
  marcas de km cada 10 (las de 50 se ven de lejos; las demás al acercarse). Va debajo de las anomalías; si el CDN
  falla, el mapa sigue sin la vía (`via.ts`, `capasVia.ts`, `viaEnMapa.ts`). Comprobado con el código real
  empaquetado en la página de prueba y el corredor v1. Publicado, no se veía: la vía se dibujaba solo si
  `isStyleLoaded()` era verdadero, y MapLibre responde falso mientras bajan teselas. Ahora basta que el estilo haya
  cargado una vez (prueba en `viaEnMapa.unitaria.test.ts`, repetida en la página de prueba con teselas cargando).
  **Resumen del panel vacío (2026-11-30):** el servidor mandaba los seis indicadores sueltos y `eventosAnterior`,
  pero el contrato (`dashboard.openapi.yaml`) y el panel los esperan dentro de `indicadores` y como
  `eventosPeriodoAnterior`. El panel no los encontraba y solo mostraba «No se pudo cargar los indicadores». La
  respuesta ahora sigue el contrato (`ResumenDashboardDtoTests`); sin datos, el Resumen muestra «—» y sus avisos.
  **Grafana sin datos de la API (2026-11-30):** en Grafana Cloud llegaban las métricas de la VM (Alloy), pero no
  las trazas, métricas ni logs de la API. La API mandaba por gRPC a la dirección base, y Grafana Cloud solo recibe
  OTLP por HTTP, con la ruta de cada señal. Ahora va por HTTP a `/v1/traces`, `/v1/metrics` y `/v1/logs`
  (`DestinosOtlp`), con el mismo `.env`. Probado con la API real y un receptor local (`EnvioOtlpTests`); falta verlo
  en Grafana Cloud tras desplegar.
  **GPS más preciso en la app (2026-11-30):** el autor vio que la posición era menos precisa que en Google Maps.
  La detección leía solo el chip GPS y el punto del mapa usaba el motor básico de MapLibre. Ahora los dos usan el
  proveedor combinado de Google Play Services en alta precisión (GPS + wifi + antenas + sensores); sin Play Services
  vuelven al GPS (`PedidosUbicacion`, `LectorGps`, `MotorUbicacionGoogle`, `UbicacionMapaModulo`). FR-009 cambió con
  esa decisión. Pruebas: `PedidosUbicacionTest`, `MotorUbicacionGoogleTest`; 503 pruebas y detekt en verde.
  Instalado en un Galaxy A35: `dumpsys location` pasó de un pedido `BALANCED` a `gps provider … 1s HIGH_ACCURACY`
  para KillaUru. Falta comprobar la precisión manejando en la vía (T121).
  **UptimeRobot marcaba la API caída (2026-11-30):** el plan gratis solo pregunta con `HEAD` y `/health` solo
  aceptaba `GET`, así que respondía 405 aunque la API funcionaba. Ahora `/health/live` y `/health/ready` también
  responden a `HEAD`, fuera del contrato OpenAPI (`SaludTests`). Monitores creados para la API, el panel y la CDN
  (`/mapa/manifiesto.json`; la raíz de la CDN da 404).
  **«Estado del servicio» no abría (2026-11-30):** la app y el panel apuntaban a `estado.killauru.pe`, que nunca se
  creó. Ahora apuntan a la página pública gratuita de UptimeRobot `https://stats.uptimerobot.com/SjyKJgGiTh` (RS-03),
  con los monitores de la API, el panel y la CDN (prueba en `AjustesUiTest`). En el panel la dirección viene de la
  variable de GitHub `VITE_URL_ESTADO`, que hay que cambiar y volver a publicar.
  **Ajustes incoherente (2026-11-30):** con el mapa a la vista, «Corredor PE-28A» decía «Aún no descargado»: leía
  una nota (`mapa.version`) que se borra al limpiar la sesión, mientras los archivos del mapa quedan. «Modelo de
  detección» decía «—» porque solo se anotaba al descargar un modelo, nunca el del APK. «Términos y privacidad» tenía
  «>» pero no llevaba a ningún lado. Ahora Ajustes lee el mapa instalado («Descargado · versión 1 · 2,5 MB») y el
  modelo que usa la detección (`ModeloEnUso`), y la fila abre los textos aceptados con su fecha
  (`TerminosAceptadosRuta`). Pruebas: `AjustesUiTest`, `TerminosAceptadosUiTest`, `NavGrafoCuentaTest`; 511 pruebas y
  detekt en verde; comprobado en el Galaxy A35 (APK 1.0.2).
- **Panel:** E2E simulados completos; `e2e:pruebas` requiere `PANEL_URL` y el entorno desplegado; T087 (.size-limit, Lighthouse) pendiente.
- **Android:** aún no existen `src/androidTest/` ni `src/test/resources/`; quedan pruebas
  instrumentadas, de campo, sesión y sincronización. No se ejecutó Gradle en este cambio.
- **ML:** campaña de campo, benchmark real y publicación final según 009.
- **Operación:** carga, caos, restauración y controles externos requieren evidencia del entorno de pruebas.
- **Seguridad:** esta reorganización no es una auditoría de vulnerabilidades ni certifica resistencia
  a SQL injection, DDoS, XSS o CSRF. La guía identifica controles y evidencia pendiente.
- **Cobertura/CI:** no se midió cobertura ni se certificó CI remoto en esta revisión.

Una spec se cierra cuando sus criterios de aceptación tienen evidencia suficiente.
Una casilla marcada, un test omitido o un archivo existente no reemplaza esa comprobación.
