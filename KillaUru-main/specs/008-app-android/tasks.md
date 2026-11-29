---

description: "Tareas de la app Android KillaUru"
---

# Tasks: App Android KillaUru

> Vigencia documental (2026-11-15): [estado y pendientes de cierre](cierre.md). Los requisitos y planes no equivalen a evidencia de implementación o despliegue.

**Input**: `specs/008-app-android/` · **Requiere**: contratos de 003, 005 y 006 (para MockWebServer); 004 T002 y 006 T002 (datos del corredor, US8); un modelo inicial de 009 (US2, con un modelo de prueba mientras tanto)

**Tests**: obligatorias y **primero** (constitución VII): cada regla del dominio con valores límite y cada respuesta del contrato del lote antes del código.

**Formato**: `- [ ] T### [P?] [US?] Descripción — ruta · (requisito)`. Rutas relativas a `app/`, salvo `.github/` (raíz del repositorio). `K/` = `src/main/java/pe/killauru/app/` · `KT/` = `src/test/java/pe/killauru/app/` · `KA/` = `src/androidTest/java/pe/killauru/app/`. **Ningún `.kt`, `.kts`, `.py` ni `.sh` > 199 líneas.**

## Phase 1: Setup

- [x] T001 Proyecto Gradle único (`com.android.application` en la raíz, `minSdk` 26, Compose, KSP, Hilt, Room con `schemaDirectory`, Kover, detekt, `allWarningsAsErrors`) y tarea `copiarContratos` (copia `../specs/00{1,3,5,6}-*/contracts/*` y `../specs/008-app-android/contracts/cdn.openapi.yaml` a `src/test/resources/contratos/`) — `settings.gradle.kts`, `build.gradle.kts`, `gradle.properties` · (FR-075, FR-078; R-001)
- [x] T002 [P] Catálogo de versiones fijas (Compose, Room, WorkManager, Hilt, Retrofit, OkHttp, kotlinx.serialization, LiteRT, MapLibre, DataStore, Robolectric, MockWebServer, Konsist, Kover, swagger-parser, json-schema-validator) — `gradle/libs.versions.toml` · (FR-075; R-029)
- [x] T003 [P] detekt: `ForbiddenMethodCall` (`System.currentTimeMillis`, `Instant.now`, `Clock.systemUTC`, `Date()`, `LocalDateTime.now`, `fallbackToDestructiveMigration*`), `LongMethod` 20, `LargeClass` — `config/detekt/detekt.yml` · (FR-024, FR-026, FR-076)
- [x] T004 [P] `AndroidManifest.xml`: permisos de RF-35 (`ACCESS_FINE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`, `POST_NOTIFICATIONS`, `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_LOCATION`, `INTERNET`, `ACCESS_NETWORK_STATE`), servicio `location`, `allowBackup="false"`, `fullBackupContent="false"`, `dataExtractionRules` — `src/main/AndroidManifest.xml`, `src/main/res/xml/reglas_extraccion.xml` · (FR-006, FR-009, FR-027; R-027)
- [x] T005 [P] Script del límite de 200 líneas (`.kt`, `.kts`, `.py`, `.sh`; excluye `build/`, `schemas/`, generados) que falla con la lista — `herramientas/verificar_lineas.py` · (FR-076)
- [x] T006 [P] Workflow de CI de la app (`pull_request` con `paths: app/**`): `assembleDebug` → `lint` → `detekt` → `testDebugUnitTest` (dominio, Robolectric, contrato, Konsist) → `koverVerify` (≥ 90 % de `*.dominio.*`) → `verificar_lineas.py`; si falla no se une a `main` — `../.github/workflows/app-ci.yml` · (FR-077)
- [x] T007 [P] Pruebas de arquitectura con Konsist: `CapasTest` (dominio sin `android.*`/`androidx.*`/Room/Retrofit/LiteRT; `ui` ↛ `datos`; `datos` ↛ `ui`), `TamanoArchivosTest` (< 200 líneas), `RelojProhibidoTest`, `SinMigracionDestructivaTest` — `KT/arquitectura/` · (FR-075, FR-076, FR-024; R-002)

## Phase 2: Foundational — dominio común, Room, DataStore y red

### Pruebas (primero; deben fallar)

- [x] T008 [P] `UuidV7Test`: versión 7, variante RFC 9562, 36 caracteres, orden por hora, 10 000 sin repetir — `KT/comun/dominio/UuidV7Test.kt` · (FR-013; R-004)
- [x] T009 [P] `RelojConfiableTest` (`RelojFalso`): ancla GPS + monotónico; ancla del servidor; reinicio (otro `bootCount`) → `null`; mover el reloj de pared no cambia nada — `KT/comun/datos/RelojConfiableTest.kt` · (FR-026; R-003)
- [x] T010 [P] `GeodesiaTest`: haversine con radio 6 371 008,8 m (1° de meridiano ≈ 111 195 m); proyección equirectangular en un segmento — `KT/comun/dominio/GeodesiaTest.kt` · (FR-055, FR-074; R-016)
- [x] T011 [P] `TiempoRelativoTest` (UTC−5): 59 s «hace un momento»; 1 min; 59 min; 2 h «hace 2 horas»; ayer 15:30 «ayer a las 15:30»; anteayer «el 18 oct a las 09:05» — `KT/comun/dominio/TiempoRelativoTest.kt` · (FR-047; RNF-14, R-031)
- [x] T012 [P] `CargadorParametrosTest`: lee `parametros.json`; rechaza `ConfidenceMinimo` 0 o 1.1, `BackoffSegundos` no creciente y `MaxEventosPorLote` 51 — `KT/comun/datos/CargadorParametrosTest.kt` · (FR-010, FR-029; III)
- [x] T013 [P] `EsquemaInicialTest` (Robolectric, Room en memoria): 5 tablas, índices de `data-model.md` §1, `PRAGMA journal_mode = wal` en el archivo real — `KT/comun/datos/bd/EsquemaInicialTest.kt` · (FR-019)
- [x] T014 [P] `DisparadoresTest`: insertar evento con estado ≠ 0, tipo 3, severidad 0/6, confidence 0.74, lat 91 → `evento_invalido`; transiciones prohibidas (2→0, 3→0, 4→1, 0→2, 0→3) → `transicion_invalida`; cambiar `eventoId` → `evento_inmutable`; `anomalia` con `persistente` 2; `estado_copia` id 2 — `KT/comun/datos/bd/DisparadoresTest.kt` · (FR-019, FR-020; R-005)
- [x] T015 [P] `CodigosEstablesTest`: códigos fijos de `EstadoLocal`, `TipoAnomalia`, `Alcance` (`data-model.md` §4) — `KT/comun/datos/bd/CodigosEstablesTest.kt` · (FR-019; BD-A5)
- [x] T016 [P] `SerializadorCifradoTest` (Robolectric): ida y vuelta; un byte alterado → error, no datos falsos — `KT/comun/datos/almacen/SerializadorCifradoTest.kt` · (FR-062; R-022)
- [x] T017 [P] `ValidadorContrato` (soporte de pruebas): carga los YAML copiados con `swagger-parser` y valida peticiones y respuestas de MockWebServer con `json-schema-validator`; `ValidadorContratoTest` valida los `example` de los 4 YAML — `KT/soporte/ValidadorContrato.kt`, `KT/contratos/ValidadorContratoTest.kt` · (FR-078) — **Hecho 2026-11-29**: `KT/soporte/EjemplosContrato.kt` junta todos los ejemplos de cada contrato (esquemas, peticiones, respuestas, parámetros y propiedades sueltas) con su esquema; `ValidadorContratoTest` los valida en los 5 YAML copiados (8, 333, 37, 31 y 3 ejemplos) y exige que cada contrato aporte alguno. 4 mutaciones en los YAML detectadas con el mensaje del ejemplo dañado (kmVia negativo, motivo inexistente, bytes como texto, confidence > 1). Aviso: tras editar un YAML fuera de Gradle, `copiarContratos --rerun` (en Windows la copia puede quedar vieja)

### Implementación

- [x] T018 [P] `Reloj`, `Coordenada`, `Resultado`, `ParametrosApp`, `TiempoRelativo`, `UuidV7`, `Geodesia` — `K/comun/dominio/` · (FR-013, FR-026, FR-047, FR-055)
- [x] T019 [P] `RelojSistema` (único que lee el reloj del sistema), `RelojConfiableAndroid`, `AnclaTiempoDataStore`, `CargadorParametros` y `parametros.json` — `K/comun/datos/`, `src/main/assets/parametros.json` · (FR-026; R-003)
- [x] T020 Entidades y DAO base: `EventoEntity`, `AnomaliaEntity`, `EstadoCopiaEntity`, `RecorridoEntity`, `ContadorEntity`; `KillaUruBd` (v1, `exportSchema`, WAL, `Callback.onCreate` → `TriggersValidacion.crear`), `Convertidores`, `PurgaDao`, `ContadorDao`, `Migraciones.TODAS` (vacía) — `K/comun/datos/bd/`, `K/deteccion/datos/EventoEntity.kt`, `K/mapa/datos/AnomaliaEntity.kt`, `K/mapa/datos/EstadoCopiaEntity.kt`, `K/historial/datos/RecorridoEntity.kt` · (FR-019, FR-020, FR-024; R-005, R-006)
- [x] T021 Esquema `1.json` generado y versionado — `schemas/pe.killauru.app.comun.datos.bd.KillaUruBd/1.json` · (FR-024; BD-A1)
- [x] T022 [P] `CifradorKeystore` (AES-256-GCM), `SerializadorCifrado`, `PreferenciasDataStore` — `K/comun/datos/almacen/` · (FR-062; R-022)
- [x] T023 [P] `ClienteHttp` (OkHttp: TLS, *timeouts* 15/30 s), `ProblemaDto` (`codigo`), `RetryAfter`, `InterceptorSeudonimo` (solo sin `Authorization`) — `K/comun/datos/red/` · (FR-030, FR-040)
- [x] T024 `KillaUruApp` (Hilt, WorkManager a demanda), `MainActivity`, módulos Hilt `BdModulo`, `RedModulo`, `RelojModulo`, `ParametrosModulo`; tema, colores, tipografía, `Rutas`, `NavGrafo`, `SeveridadChip`, `BarraInferior` — `K/KillaUruApp.kt`, `K/MainActivity.kt`, `K/comun/datos/di/`, `K/comun/ui/` · (FR-008) — **Reabierta 2026-11-22:** `NavGrafo` es un esqueleto (4 rutas que muestran solo un texto) y ninguna de las 19 pantallas programadas se llama desde la navegación: la app instalada solo muestra «KillaUru — Bienvenida». **Parte 1 hecha (2026-11-22):** primer uso real (`PrimerUsoRuta`, `PermisosRuta`), pestañas y detalle con `PantallasApp`; verificada en emulador. **Parte 2 hecha (2026-11-22):** 7 rutas de cuenta (`Login`, `Registro`, `VerificarCorreo/{correo}`, `OlvideContrasena`, `Perfil`, `CerrarSesion`, `EliminarCuenta`) en `NavGrafo` y `PantallasApp`; «Crear cuenta gratis»/«Ya tengo cuenta» del primer uso abren registro/login sobre el mapa (`TrasPrimerUso`); Ajustes ofrece «Mi perfil» con sesión y «Crear cuenta»/«Iniciar sesión» sin ella; el vacío de Mis viajes lleva a crear cuenta; al entrar, verificar, cerrar sesión o eliminar se vuelve al mapa sin formularios en la pila — `NavGrafoTest` (4) + `NavGrafoCuentaTest` (8); verificada en emulador sin API y contra la API local real (registro, perfil, cerrar sesión, login y eliminar) ([evidencia](../../docs/seguimiento/evidencias/pruebas/2026-11-22-app-cuenta/README.md))

**Checkpoint**: unitarias y Konsist en verde; Room crea el esquema v1 con disparadores.

---

## Phase 3: User Story 1 — Primer uso, consentimiento y ajustes (P1) 🎯 MVP

### Pruebas

- [x] T025 [P] [US1] `ConsentimientoTest`: sin una de las dos casillas no se acepta; versión distinta a la vigente → pedir otra vez — `KT/sesion/dominio/ConsentimientoTest.kt` · (FR-001, FR-003)
- [x] T026 [P] [US1] `RevisarVersionesLegalesUseCaseTest` (dobles): sin red usa la versión del APK; vigente ≠ aceptada → `PedirAceptacion`; registrado → `POST /me/aceptaciones` al aceptar — `KT/sesion/dominio/RevisarVersionesLegalesUseCaseTest.kt` · (FR-002, FR-003; R-024)
- [ ] T027 [P] [US1] `PrimerUsoUiTest` (Compose + Robolectric): botón inactivo hasta marcar las dos casillas; Liviano/Pesado/Moto con su texto; guía del soporte y del cargador; permiso negado → texto de lo que se pierde — `KT/sesion/ui/PrimerUsoUiTest.kt` · (FR-001, FR-004, FR-006)
- [ ] T028 [P] [US1] `AjustesUiTest`: «Solo ver el mapa» no cambia la categoría; filas de vehículo, modelo, mapa, perfil, términos y estado del servicio — `KT/sesion/ui/AjustesUiTest.kt` · (FR-005, FR-007)

### Implementación

- [x] T029 [US1] `Consentimiento`, `CategoriaVehiculo`, `RepositorioPreferencias`; `RevisarVersionesLegalesUseCase`, `AceptarVersionesUseCase` — `K/sesion/dominio/`, `K/sesion/dominio/casos/` · (FR-002, FR-003, FR-004, FR-005)
- [x] T030 [US1] `RepositorioPreferenciasDataStore`; textos legales del APK — `K/sesion/datos/RepositorioPreferenciasDataStore.kt`, `src/main/assets/legal/textos.json` · (FR-002, FR-003, FR-004, FR-005)
- [x] T031 [US1] Pantallas del primer uso: `BienvenidaPantalla`, `TerminosPantalla` + `TerminosViewModel`, `VehiculoPantalla`, `PermisosPantalla` + `PermisosViewModel` (ubicación «todo el tiempo» en API 29+, notificaciones en 33+, batería), `CuentaONoPantalla`, `PrimerUsoViewModel` — `K/sesion/ui/` · (FR-001, FR-004, FR-006, FR-008)
- [x] T032 [US1] `AjustesPantalla` + `AjustesViewModel` (enlace a la página de estado de UptimeRobot) — `K/sesion/ui/AjustesPantalla.kt`, `K/sesion/ui/AjustesViewModel.kt` · (FR-005, FR-007)

**Checkpoint**: el primer uso se completa sin cuenta y sin red.

---

## Phase 4: User Story 7 — Seudónimo rotativo (P1)

- [x] T033 [P] [US7] `PoliticaRotacionTest`: 29 d 23 h 59 min → mismo; 30 d → nuevo; sin hora confiable → no rota; UUID v4 aleatorio, distinto en cada rotación — `KT/seudonimo/dominio/PoliticaRotacionTest.kt` · (FR-039; R-010)
- [x] T034 [US7] `PoliticaRotacion`, `RepositorioSeudonimo`, `ObtenerSeudonimoUseCase`, `RepositorioSeudonimoDataStore` (`SecureRandom`) — `K/seudonimo/` · (FR-039)
- [x] T035 [US7] `InterceptorSeudonimoTest` (MockWebServer): sin token lleva `X-KillaUru-Seudonimo`; con token no — `KT/comun/datos/red/InterceptorSeudonimoTest.kt` · (FR-040)

---

## Phase 5: User Story 2 — Detectar sin tocar el celular (P1)

### Pruebas

- [x] T036 [P] [US2] `PoliticaVelocidadTest`: 6 km/h 9 s → no; 10 s → sí; 5,0 km/h → no; caída a 4 km/h apaga y vuelve a contar — `KT/deteccion/dominio/PoliticaVelocidadTest.kt` · (FR-010; RN-03)
- [x] T037 [P] [US2] `PoliticaDeteccionTest`: tabla de verdad de categoría, «Solo ver el mapa», ahorro, permiso y velocidad — `KT/deteccion/dominio/PoliticaDeteccionTest.kt` · (FR-010, FR-005; RN-18)
- [x] T038 [P] [US2] `PoliticaBateriaTest`: 14 % sin cargar → ahorro; 15 % → no; 5 % cargando → no — `KT/deteccion/dominio/PoliticaBateriaTest.kt` · (FR-017; RN-22)
- [x] T039 [P] [US2] `PoliticaGuardadoTest`: 0.74 → no; 0.75 → sí; 0.76 → sí; `Normal` 0.99 → no — `KT/deteccion/dominio/PoliticaGuardadoTest.kt` · (FR-012; RN-04)
- [x] T040 [P] [US2] `PrefiltroTest` y `FusionVentanasTest`: varianza bajo el umbral → no invoca el modelo; dos positivas a 500 ms → 1 evento (mayor confidence); a 1 001 ms → 2 — `KT/deteccion/dominio/` · (FR-011, FR-014; R-018)
- [x] T041 [P] [US2] `GuardarEventoUseCaseTest`: hora = fix GPS + monotónico; fix de 2 001 ms → no guarda y marca «Sin GPS»; seudónimo vigente; `modeloVersion` del modelo activo; estado `PENDING` — `KT/deteccion/dominio/GuardarEventoUseCaseTest.kt` · (FR-013, FR-015; R-003, R-018)
- [x] T042 [P] [US2] `DetectorViajeTest`: inicio con RN-03; 29 min detenido sigue; 30 min termina; detener el servicio termina — `KT/deteccion/dominio/DetectorViajeTest.kt` · (FR-018; R-019)
- [x] T043 [P] [US2] `CalcularIndicadorUseCaseTest`: prioridad de R-032 en los 7 estados y «N por enviar» — `KT/deteccion/dominio/CalcularIndicadorUseCaseTest.kt` · (FR-016; RF-36)
- [x] T044 [P] [US2] `ClasificadorLiteRtTest` (Robolectric con el modelo de prueba): normalización del manifiesto; salida de 3 clases y 5 severidades; intérprete y *buffers* reutilizados (sin asignaciones por ventana) — `KT/deteccion/datos/ClasificadorLiteRtTest.kt` · (FR-011, FR-015) — Actualizado 2026-11-24: 5 pruebas, lógica de temperatura y resolverTipo; NormalizadorEntrada reemplazado por CaracteristicasP1
- [x] T045 [P] [US2] `EventoDaoTest` (Room en memoria): `guardar`, `pendientes()` como `Flow`, conteo del indicador — `KT/deteccion/datos/EventoDaoTest.kt` · (FR-019, FR-016) — **Hecho 2026-11-29**: 4 casos con `RepositorioEventosRoom` sobre Room en memoria con disparadores: lo guardado vuelve igual campo por campo; guardar el mismo `eventoId` no duplica ni pisa; `pendientes()` emite vacía → 1 → 2 (en orden de detección) → vacía al tomar el lote; el indicador cuenta solo PENDING. 5 mutaciones detectadas (lista y conteo con ENVIANDO, REPLACE en vez de IGNORE, orden al revés, precisión perdida)

### Implementación

- [x] T046 [US2] `Evento`, `EstadoLocal`, `TipoAnomalia`, `TransicionEvento`, `Clasificacion`, `Ventana`, `Prefiltro`, `FusionVentanas` — `K/deteccion/dominio/` · (FR-011, FR-014, FR-020)
- [x] T047 [US2] `PoliticaGuardado`, `PoliticaVelocidad`, `PoliticaBateria`, `PoliticaDeteccion`, `DetectorViaje`, `Viaje` — `K/deteccion/dominio/` · (FR-010, FR-012, FR-017, FR-018)
- [x] T048 [US2] Puertos `RepositorioEventos`, `Clasificador`, `Fuentes`; `GuardarEventoUseCase`, `ProcesarVentanaUseCase`, `IndicadorEstado`, `CalcularIndicadorUseCase` — `K/deteccion/dominio/` · (FR-012, FR-013, FR-016)
- [x] T049 [US2] `EventoDao` y `RepositorioEventosRoom` — `K/deteccion/datos/` · (FR-019)
- [x] T050 [US2] `ClasificadorLiteRt` + `NormalizadorEntrada` (lee `assets/modelo/manifiesto.json`), modelo inicial en el APK — `K/deteccion/datos/`, `src/main/assets/modelo/` · (FR-011, FR-015, FR-071)
- [x] T051 [US2] `LectorSensores` (50 Hz, `maxReportLatencyUs` 1 s, se registra y desregistra según `PoliticaDeteccion`), `LectorGps` (`LocationManagerCompat`, 1 Hz; 0,1 Hz tras fin de viaje), `LectorBateria`, `BufferVentanas`, `DeteccionModulo` — `K/deteccion/datos/` · (FR-009, FR-010, FR-017; R-020)
- [x] T052 [US2] `ServicioDeteccion` (`location`, `START_STICKY`, botón «Detener»), `OrquestadorServicio`, `NotificacionEstado`, `IndicadorEstadoChip`, `EstadosPantalla` — `K/deteccion/ui/` · (FR-009, FR-016; R-020)
- [ ] T053 [US2] `ServicioDeteccionTest` (Robolectric, reproductor de sensores y GPS grabados): 10 min de ruta con 6 baches etiquetados → 6 eventos `PENDING`, 0 toques; sensores apagados con Pesado — `KT/deteccion/ui/ServicioDeteccionTest.kt` · (FR-008, FR-009, FR-010; HU-01, SC-007)

**Checkpoint**: la app detecta y guarda sin red.

---

## Phase 6: User Story 3 — Guardar sin señal y sincronizar (P1)

### Pruebas

- [x] T054 [P] [US3] `TransicionEventoTest`: las 6 transiciones válidas y las prohibidas de `data-model.md` §3 — `KT/deteccion/dominio/TransicionEventoTest.kt` · (FR-020)
- [x] T055 [P] [US3] `PoliticaReintentoTest` (aleatorio fijo): pasos 30/120/600/1 800/7 200 s; tope en 7 200 s; jitter −25 % (22,5 s) y +25 % (37,5 s) en el paso 0; `Retry-After` 120 → [120, 150] s; reinicio a 0 — `KT/sincronizacion/dominio/PoliticaReintentoTest.kt` · (FR-035, FR-036; RF-07)
- [x] T056 [P] [US3] `InterpretarRespuestaLoteTest`: ids en las tres listas → `SYNCED`; `{id: null, indice: 7}` → `REJECTED_LOCAL` el de la posición 7; no mencionado → `PENDING`; id ajeno ignorado; contador por motivo — `KT/sincronizacion/dominio/InterpretarRespuestaLoteTest.kt` · (FR-031; D5) — **2026-11-22:** estaba marcada sin cubrir `duplicados` ni rechazados con `id` (el código los dejaba PENDING y REJECTED_LOCAL); corregido con TDD y 2 casos nuevos
- [x] T057 [P] [US3] `PlanParticionTest`: 400 en 50 → 25 + 25 → … → solo el culpable `REJECTED_LOCAL`; 413 igual; un lote de 1 que da 400 → `REJECTED_LOCAL` — `KT/sincronizacion/dominio/PlanParticionTest.kt` · (FR-032, FR-033; R-026)
- [x] T058 [P] [US3] `EnviarLoteUseCaseTest` (dobles): 401 → renovar y reenviar el mismo lote; `sesion_invalida` / `cuenta_desactivada` / 403 → `AplicarSesionInvalida` y reenviar sin token; 401 sin red al renovar → `PENDING`; nunca `REJECTED_LOCAL` por 401/403 — `KT/sincronizacion/dominio/EnviarLoteUseCaseTest.kt` · (FR-034; R-008)
- [x] T059 [P] [US3] `SincronizarEventosUseCaseTest`: 120 pendientes → 50, 50, 20, más antiguos primero; dos seudónimos → lotes separados; 168 h exactas → conserva; 168 h + 1 ms → `EXPIRADO_LOCAL` y contador; sin hora confiable no expira; «Solo ver el mapa» o ahorro → no envía — `KT/sincronizacion/dominio/SincronizarEventosUseCaseTest.kt` · (FR-022, FR-029, FR-037; D2)
- [x] T060 [P] [US3] `EventoDaoLoteTest` (Room en memoria): `tomarLote` en una transacción, un solo seudónimo, orden `detectadoUtc, eventoId`; `recuperarEnviando`; `expirar` — `KT/deteccion/datos/EventoDaoLoteTest.kt` · (FR-021, FR-022, FR-029; BD-A6) — **Hecho 2026-11-29** con Room real y los disparadores de la app (`soporte/BdConReglas.kt`): 7 casos, incluido el desempate por `eventoId`. Halló dos errores (ver T069)
- [ ] T061 [P] [US3] `ContratoLoteTest` (MockWebServer + `ValidadorContrato` con `ingesta.openapi.yaml`): cuerpo sin `loteId`, un seudónimo, ≤ 50, cabecera solo sin token; respuestas 200/400/401/403/413/429/503 del YAML interpretadas — `KT/sincronizacion/datos/ContratoLoteTest.kt` · (FR-030, FR-031…FR-035, FR-078)
- [x] T062 [P] [US3] `SincronizacionWorkerTest` (`work-testing`, `TestDriver`): restricción de red; tras 500 → nuevo trabajo con espera del paso; `VigiaRed.onAvailable` reemplaza la espera y corre en ≤ 60 s; trabajo detenido → `ENVIANDO` vuelve a `PENDING`; un solo `sync` — `KT/sincronizacion/datos/SincronizacionWorkerTest.kt` · (FR-028, FR-036, FR-038; R-009) — **Hecho 2026-11-29**: WorkManager de prueba (`TestDriver`) con `ProgramadorSync`, `VigiaRed`, el caso de uso y Room reales; solo el servidor, el reloj y el azar son dobles (`EntornoSincronizacion`, `ApiDePrueba`). `SincronizacionWorkerTest` (3: sin red espera y con red envía; tras 500 queda otro envío a 22,5 s; la red vuelve y la espera de 22,5 min pasa a ≤ 60 s y se envía) y `SincronizacionWorkerCorteTest` (3: corte a mitad → PENDING; periódico y evento nuevo juntos → un envío a la vez; `programar` dos veces → un periódico). Estables en 5 corridas; 7 mutaciones detectadas; 464 pruebas, detekt y kover en verde
- [x] T063 [P] [US3] `CorteDeRedTest` (MockWebServer `DISCONNECT_AFTER_REQUEST`, respuesta 200 perdida): reenvío con los mismos `eventoId`; el servidor simulado los cuenta una sola vez — `KT/sincronizacion/datos/CorteDeRedTest.kt` · (FR-031, FR-036; EQ-02, SC-003) — **Hecho 2026-11-29**: cliente real (`ClienteHttp.construir` + Retrofit + `ClienteLotesHttp`), `SincronizarEventosUseCase` real y Room en memoria con disparadores; MockWebServer guarda cada `eventoId` una vez y corta la conexión tras leer el primer lote. Tras el corte los 3 quedan PENDING (OkHttp no reenvía solo); pasada la espera se reenvían con los mismos ids, el servidor responde `duplicados` y quedan SYNCED; el servidor tiene 3, no 6. 4 mutaciones detectadas (ids nuevos en cada envío, duplicados no cuentan, sin respuesta → SYNCED, corte tomado como 400); 482 pruebas JVM y detekt en verde
- [x] T064 [P] [US3] `PurgaLocalTest` (Room + reloj falso): 7 días − 1 ms y 7 días se conservan, 7 días + 1 ms se borra; `PENDING` y `ENVIANDO` nunca; recorrido de 6 meses + 1 día; anomalía vencida hace 7 días — `KT/comun/datos/PurgaLocalTest.kt` · (FR-023; BD-A4) — **Hecho 2026-11-29**: 5 casos con Room en memoria (disparadores) y reloj falso. **Encontró un defecto**: la tarea diaria solo purgaba eventos; recorridos (6 meses) y anomalías vencidas (7 días) nunca se borraban aunque `PurgaDao` tenía las consultas. Arreglo: `PurgarLocalUseCase` recibe el `Reloj`, calcula los tres límites (6 meses de calendario en UTC) y no hace nada sin hora confiable; `PurgadorEventos` → `PurgadorLocal` (3 métodos); `PurgaWorker` ya no calcula el límite. 6 mutaciones detectadas (las dos purgas que faltaban, 180 días en vez de 6 meses, borrar pendientes, `<=` en el borde, hora no confiable); 481 pruebas JVM y detekt en verde. Observación sin cambiar: `AnomaliaDao.vigentes` muestra `persistente = 1` aunque haya vencido, y 004 FR-017 dice que las persistentes también vencen (+7 días)
- [x] T065 [P] [US3] `TamanoBaseTest` (Robolectric, archivo real): 85 000 eventos + 5 000 anomalías + 400 recorridos → `killauru.db` + `-wal` < 25 MB; 14 días sin red sin perder `PENDING` — `KT/comun/datos/bd/TamanoBaseTest.kt` · (FR-025; RNF-15, RNF-33, SC-002) — **Hecho 2026-11-29**: reescrita. Usa el armado real (`BdModulo.proveerBd`: migraciones y disparadores) sobre el archivo `killauru.db`; inserta por los DAO en tandas de 100 (85 000 eventos en 14 días con un seudónimo por día, 5 000 anomalías, 400 recorridos) y mide `killauru.db` + `-wal` **sin** vaciar el WAL: **19,7 MB** (meta 25). Luego cierra y vuelve a abrir la base: los 85 000 siguen PENDING. La versión anterior medía solo la base después de `wal_checkpoint`, con un armado propio y 10 eventos. Hallazgo: con una sola transacción gigante el `-wal` crece a ~19 MB más (38 MB en total); la app guarda bache por bache y no llega a eso. Mutación detectada: base en memoria en vez de archivo; 481 pruebas JVM y detekt en verde
- [x] T066 [P] [US3] `CadenaMigracionesTest` (instrumentada, `MigrationTestHelper`): con v1 sembrada (`PENDING`, `ENVIANDO`, recorridos) abre con `Migraciones.TODAS` y verifica filas y disparadores; falla si falta el JSON de la versión actual — `KA/comun/datos/bd/CadenaMigracionesTest.kt` · (FR-024; SC-008) — **Hecho 2026-11-29, en JVM (Robolectric), no instrumentada**: `MigrationTestHelper` de Room 2.8 rechaza las rutas de Windows en Robolectric, así que la prueba arma `killauru.db` desde `schemas/…/1.json` (lo mismo que hace el ayudante) más los disparadores, siembra 2 PENDING, 1 ENVIANDO y 1 recorrido, y la abre con `BdModulo` (Room aplica `Migraciones.TODAS` y valida esquema e identidad): no falta ninguna fila, siguen los mismos disparadores y siguen rechazando un evento que nace ENVIANDO. **Encontró un defecto**: el `1.json` de git estaba escrito a mano (`identityHash` = `killauru_v1`, no el de Room) y Room rechazaba esa base; se reemplazó por el que exporta Room (mismas tablas). Mutación detectada: versión 2 sin `Migration`. Si se borra el JSON de la versión actual, el build lo regenera; la revisión de los JSON sirve para versiones anteriores. 483 pruebas JVM y detekt en verde

### Implementación

- [x] T067 [US3] `Lote`, `RespuestaLote`, `InterpretarRespuestaLote`, `PlanParticion`, `PoliticaReintento`, puerto `ApiLotes` — `K/sincronizacion/dominio/` · (FR-031, FR-032, FR-033, FR-035, FR-036)
- [x] T068 [US3] `SincronizarEventosUseCase`, `EnviarLoteUseCase`, `ExpirarPendientesUseCase`, `RecuperarEnviandoUseCase`, `PurgarLocalUseCase` — `K/sincronizacion/dominio/` · (FR-021, FR-022, FR-023, FR-029, FR-034, FR-037)
- [x] T069 [US3] `EventoDao.tomarLote/expirar/recuperarEnviando/aplicar` con `@Transaction` — `K/deteccion/datos/EventoDao.kt`, `K/deteccion/datos/RepositorioEventosRoom.kt` · (FR-021, FR-022, FR-029, FR-031) — **Corregido 2026-11-29 (T060, T062):** `tomarLote` no seguía R-007: filtraba `seudonimo = :seudonimo` y el caso de uso pasaba `""`, así que **la app nunca tomaba eventos para enviar** (los dobles de las pruebas ignoraban el filtro). Ahora `tomarLote(max)` toma el seudónimo del pendiente más antiguo y marca ENVIANDO en la misma transacción; `EnviarLoteUseCase` ya no marca; `SincronizarEventosUseCase` toma y envía hasta 10 lotes de uno en uno. `expirar` tocaba también ENVIANDO (`estado IN (0,1)`), transición que el disparador prohíbe: ahora solo PENDING (data-model §5)
- [x] T070 [US3] `IngestaApi`, `LoteDtos` (ISO UTC con `Z`), `ClienteLotesHttp` (mapea 200/400/401/403/413/429/503/5xx a `RespuestaLote`) — `K/sincronizacion/datos/` · (FR-030, FR-031…FR-036)
- [x] T071 [US3] `SincronizacionWorker`, `ProgramadorSync` (`REPLACE` + `setInitialDelay`; `KEEP` al guardar un evento), `VigiaRed`, `EstadoBackoffDataStore`, `SincronizacionModulo` — `K/sincronizacion/datos/` · (FR-028, FR-036, FR-038; R-009) — **Reabierta y cerrada 2026-11-28:** los reintentos están en T131. Se agregó: `VigiaRed.escuchar` (registrado en `KillaUruApp`; el servicio corre en el mismo proceso) + `DetectorVueltaRed` (solo cuenta el paso de sin red a con red); `ReanudarAlVolverRedUseCase` pone la escalera en 0 y programa el envío en 0…60 s al azar (`ReanudarSincronizacionSegundosMax`), respeta una espera corta del servidor (≤ 60 s, FR-035) y no hace nada si hay un envío en curso; `TurnoDeEnvio` (un `Mutex`) deja un solo envío a la vez y, si Android corta el trabajo, `ENVIANDO` vuelve a `PENDING` (FR-038); `GuardarEventoUseCase` avisa por el puerto `AvisoEventoNuevo` y `ProgramadorSync` encola con `KEEP` — `DetectorVueltaRedTest` (3), `ReanudarAlVolverRedUseCaseTest` (4), `SincronizarConReintentosTest` (+2), `GuardarEventoUseCaseTest` (+1); 6 mutaciones detectadas; `testDebugUnitTest` 441/441, detekt y kover en verde. La prueba con WorkManager real sigue en T062
- [x] T072 [US3] `IniciarApp` en `KillaUruApp`: `RecuperarEnviandoUseCase` antes de inicializar WorkManager; `PurgaWorker` diario — `K/KillaUruApp.kt`, `K/comun/datos/PurgaWorker.kt` · (FR-021, FR-023) — **2026-11-23:** **Corregida:** `IniciarApp` no existía y nadie llamaba a `ProgramadorSync`: la sincronización y la purga nunca se programaban. Ahora `comun/dominio/IniciarApp` (recupera `ENVIANDO` → programa sync y purga → comprueba el mapa) desde `KillaUruApp.onCreate`; `IniciarAppTest` (2)

**Checkpoint**: EQ-02 del lado de la app en verde con MockWebServer.

---

## Phase 7: User Story 8 — Publicar los datos del corredor en R2 (P1)

- [x] T073 [P] [US8] Puntos de referencia: 20 coordenadas con su km esperado (Pisco km 0, km 268, km 335.073, curvas cerradas) — `herramientas/corredor/km_referencia.csv` · (FR-074; R-016) — **Corregida 2026-11-22:** esa copia tenía coordenadas inventadas del prototipo; se borró y se usa la del backend, `backend/db/datos/km_referencia.csv` (20 puntos reales, la misma que verifica `CorredorRealTests`)
- [x] T074 [P] [US8] `generar_corredor.py`: lee `backend/db/datos/corredor_pe28a.geojson`, km acumulado con haversine (radio 6 371 008,8 m), escribe `corredor_pe28a.v<N>.json` con `fuenteSha256`; dependencias fijas — `herramientas/cdn/generar_corredor.py`, `herramientas/cdn/requisitos.txt` · (FR-072, FR-074) — **Corregida 2026-11-22:** no seguía `cdn.openapi.yaml` (el manifiesto tenía otros campos y un solo archivo, el corredor usaba `{lat, lon, km}` y el flujo subía a `/corredor/`). Rehecha en `herramientas/cdn/` y validada contra el YAML: `test_datos_cdn.py` (6)
- [x] T075 [P] [US8] `verificar_datos.py`: km creciente; todos los vértices del km 268 al 335.073 dentro de `tramo_demo.geojson`; polígono cerrado ≤ 120 vértices; km de `km_referencia.csv` ≤ 1 m — `herramientas/cdn/verificar_datos.py` · (FR-072, FR-074; BD-19) — **Corregida 2026-11-22:** no seguía `cdn.openapi.yaml` (el manifiesto tenía otros campos y un solo archivo, el corredor usaba `{lat, lon, km}` y el flujo subía a `/corredor/`). Rehecha en `herramientas/cdn/` y validada contra el YAML: `test_datos_cdn.py` (6)
- [x] T076 [P] [US8] `region_corredor.py` (franja de 5 km) y `generar_pmtiles.sh` (`pmtiles extract` de un *build* de Protomaps, `--maxzoom=14`, falla si > 80 MB) — `herramientas/cdn/` · (FR-072; R-015, RNF-15) — **Corregida 2026-11-22:** la franja se armaba desplazando cada punto (se cruza en las curvas) y el PMTiles salía de un `planeta.mbtiles` local; ahora buffer de shapely y extracción por HTTP de la compilación 20261120 (2,4 MB, zoom 0–14). `test_datos_cdn.py`
- [x] T077 [P] [US8] `generar_manifiesto.py`: `mapa/manifiesto.json` con versión, `bytes`, `sha256` y atribución; valida contra `ManifiestoMapa` de `cdn.openapi.yaml` — `herramientas/cdn/generar_manifiesto.py` · (FR-072; R-014) — **Corregida 2026-11-22:** no seguía `cdn.openapi.yaml` (el manifiesto tenía otros campos y un solo archivo, el corredor usaba `{lat, lon, km}` y el flujo subía a `/corredor/`). Rehecha en `herramientas/cdn/` y validada contra el YAML: `test_datos_cdn.py` (6)
- [x] T078 [US8] Workflow `workflow_dispatch` (entrada `version`, `ensayo: true/false`): instala requisitos → genera → verifica → sube archivos versionados con `Cache-Control: immutable` → sube el manifiesto al final (`max-age=300`), con `KU_R2_ACCESS_KEY_ID`, `KU_R2_SECRET_ACCESS_KEY`, `KU_R2_ENDPOINT` — `../.github/workflows/app-datos-r2.yml` · (FR-073; D16, RNF-34) — **2026-11-23:** **Corregida:** subía el corredor a `/corredor/`, no publicaba PMTiles, tramo demo ni estilo, y pasaba las claves como `KU_R2_*` (el `aws` CLI solo lee `AWS_*`). Rehecho: pruebas del contrato, 4 archivos a `/mapa/` primero y el manifiesto al final, artefacto también en ensayo (por defecto `ensayo: true`)
- [x] T079 [US8] `CorredorKmReferenciaTest`: `Corredor.proyectar` sobre la polilínea generada y `km_referencia.csv` → diferencia ≤ 1 m — `KT/corredor/dominio/CorredorKmReferenciaTest.kt` · (FR-074; SC-012)

---

## Phase 8: User Story 4 — Mapa sin señal según el rol (P1)

### Pruebas

- [x] T080 [P] [US4] `CorredorTest`: proyección en recta y en curva cerrada; búsqueda incremental desde el último segmento; sentido +1/−1; a 51 m de la vía → `null` — `KT/corredor/dominio/CorredorTest.kt` · (FR-055; RN-16)
- [x] T081 [P] [US4] `ZonaDemoTest`: punto dentro, fuera y sobre el borde; polígono de 60 vértices — `KT/mapa/dominio/ZonaDemoTest.kt` · (FR-049, FR-051) — Límite revisado a ≤ 120 vértices (R-010, 2026-11-22)
- [x] T082 [P] [US4] `ActualizarAnomaliasUseCaseTest`: registrado sin copia → sin `updatedSince`; con copia → `updatedSince` = `generadoUtc`; bajas borradas; `venceUtc` null → baja; anónimo → completo con `If-None-Match`; 304 → conserva y actualiza `verificadoUtc`; 400 → descarga completa; al iniciar sesión → copia vaciada — `KT/mapa/dominio/ActualizarAnomaliasUseCaseTest.kt` · (FR-044, FR-045, FR-052; R-011)
- [x] T083 [P] [US4] `AvisoFueraDemoTest`: primera vez fuera en el viaje → aviso; segunda → no; viaje nuevo → sí; registrado → nunca — `KT/mapa/dominio/AvisoFueraDemoTest.kt` · (FR-049; R-035)
- [x] T084 [P] [US4] `RepositorioAnomaliasRoomTest`: altas, bajas y `estado_copia` en una transacción (falla a la mitad → nada cambia); `recortarAlDemo`; filtro `venceUtc > ahora` — `KT/mapa/datos/RepositorioAnomaliasRoomTest.kt` · (FR-044, FR-048, FR-051)
- [x] T085 [P] [US4] `ContratoMapaTest` (MockWebServer + `mapa.openapi.yaml`): anónimo sin `bbox` ni `updatedSince` y con `X-KillaUru-Seudonimo`; registrado con `Authorization` y `updatedSince`; `AnomaliaFeature` y `BajaFeature` del YAML mapeadas — `KT/mapa/datos/ContratoMapaTest.kt` · (FR-044, FR-045, FR-078; SC-009)
- [x] T086 [P] [US4] `DescargaReanudableTest` (MockWebServer con `Range`): corte al 62 % → reanuda con `Range: bytes=…-`; 416 → empieza de cero; SHA-256 incorrecto → borra y no activa; tamaño distinto → no activa — `KT/actualizador/datos/DescargaReanudableTest.kt` · (FR-041; SC-011) — **2026-11-23:** más «tamaño distinto al del manifiesto → no activa» y progreso que cuenta lo ya descargado al reanudar (6 casos)
- [x] T087 [P] [US4] `PoliticaDescargaTest`: Wi-Fi → sí; datos móviles sin permiso → no; con «Usar datos móviles» → sí; versión igual → no; activación durante un viaje → al terminar — `KT/actualizador/dominio/PoliticaDescargaTest.kt` · (FR-041, FR-042; R-014)
- [x] T088 [P] [US4] `ContratoCdnTest` (MockWebServer + `cdn.openapi.yaml`): manifiesto del mapa, 206 con `Content-Range` — `KT/actualizador/datos/ContratoCdnTest.kt` · (FR-041, FR-078) — **2026-11-23:** **Corregida:** el manifiesto de la prueba estaba escrito a mano con otros campos y no se validaba contra el YAML. Ahora `ContratoManifiestoMapaTest` (5) usa el ejemplo del propio `cdn.openapi.yaml`, ETag/304, sin red, y que a la CDN no le llegan token ni seudónimo
- [x] T089 [P] [US4] `MapaUiTest` (Compose): «Actualizado hace 12 min»; detalle con «permanente», «Último reporte hace 2 horas», km y distancia por la vía; anónimo con sombreado y aviso; sin mapa → «Aún no tienes el mapa» — `KT/mapa/ui/MapaUiTest.kt` · (FR-047, FR-049, FR-050, FR-053)

### Implementación

- [x] T090 [US4] `Corredor`, `PosicionEnVia`, `Vertice`; `CargadorCorredor`, `CargadorZonaDemo` — `K/corredor/` · (FR-042, FR-055)
- [x] T091 [US4] `AnomaliaLocal`, `EstadoCopia`, `ZonaDemo`, puertos `RepositorioAnomaliasLocales` y `FuenteAnomalias`, `ActualizarAnomaliasUseCase`, `RecortarAlDemoUseCase`, `AvisoFueraDemo` — `K/mapa/dominio/` · (FR-044, FR-045, FR-049, FR-051, FR-052)
- [x] T092 [US4] `AnomaliaDao`, `EstadoCopiaDao`, `RepositorioAnomaliasRoom` (`enDemo` con `ZonaDemo`), `MapaApi`, `GeoJsonDtos`, `MapeadorGeoJson`, `RepositorioAnomaliasHttp`, `MapaModulo` — `K/mapa/datos/` · (FR-044, FR-045, FR-048, FR-051) — **2026-11-23:** **Corregida:** `enDemo` nunca se calculaba (quedaba en false y `recortarAlDemo` habría borrado todo). Ahora lo calcula `ActualizarAnomaliasUseCase` con `FuenteZonaDemo`; `EnDemoAnomaliasTest` (2)
- [x] T093 [US4] `ActualizarAnomaliasWorker` (periódico 15 min con red; al abrir y al volver la red) — `K/mapa/datos/ActualizarAnomaliasWorker.kt` · (FR-046; R-034)
- [x] T094 [US4] Actualizador del mapa: `ManifiestoMapa`, `PoliticaDescarga`, `CatalogoArchivos`, `ActualizarMapaUseCase`; `CdnApi`, `ManifiestoDtos`, `DescargaReanudable`, `VerificadorSha256`, `AlmacenArchivos`, `CdnHttp`, `DescargarMapaWorker` (sin medición salvo permiso; `setForeground` con progreso), `ActualizadorModulo` — `K/actualizador/` · (FR-041, FR-042) — **2026-11-23:** **Corregida:** el manifiesto no seguía el contrato, nadie lo pedía ni programaba la descarga y `CdnApi` usaba el cliente con el token de la API. Ahora `CdnMapaHttp` (cliente propio), `ArchivosMapaLocal`, `ActualizarMapaUseCase` (activa solo si llegan los 4 archivos), `DescargarMapaWorker` y `DescargaMapaWorkManager`; `ActualizarMapaUseCaseTest` (7), `ArchivosMapaLocalTest` (4)
- [x] T095 [US4] `DescargaMapaPantalla` + `DescargaViewModel` («Si se corta, sigue desde donde quedó») — `K/actualizador/ui/` · (FR-041, FR-008) — **2026-11-23:** **Rehecha según el prototipo 05:** paso 4 «Mapa sin conexión» (`MapaSinConexionPantalla`, `TextosDescarga`) con progreso, peso, nota y «Usar datos móviles»; `MapaSinConexionPantallaTest` (5), `DescargaViewModelTest` (4); verificada en emulador con la CDN local
- [x] T096 [US4] Estilo, *sprites* y glifos en el APK; `MapaPantalla`, `MapaViewModel`, `CapaAnomalias` (color por severidad), `CapaZonaDemo`, `AvisoFueraDemoBanner`, `ActualizadoHace`, `DetallePantalla`, `SinMapaPantalla`; atribución OSM visible — `src/main/assets/mapa/`, `K/mapa/ui/` · (FR-043, FR-047, FR-049, FR-050, FR-053) — **2026-11-23:** Hecho: estilo local desde el PMTiles descargado (`EstiloMapaLocal`), glifos Noto Sans en el APK (OFL), la vía PE-28A, color por severidad, recarga al terminar una descarga (sin carrera: `MapaViewModelTest` 4), `SinMapaPantalla` del prototipo 13. El sombreado del tramo demo y el aviso fuera del demo **no existían**: pasan a T128
- [x] T129 [US4] Prototipo 08: sombreado del tramo demo (`tramo_demo` de la CDN) y aviso «Estás fuera del tramo demo» una vez por viaje (`AvisoFueraDemo` ya existe y está probado; falta su capa y su aviso en `MapaPantalla`) — `K/mapa/ui/` · (FR-049, FR-051; RN-08) — Separada de T096 el 2026-11-23 — **2026-11-25:** `CapasMapa.ponerZonaDemo` (FillLayer, 15 % opacidad, color `info`); `AvisoDemoUi` (Snackbar con OK); `MapaViewModel` inyecta `FuenteZonaDemo` (ya registrada en `CdnModulo`), expone `tramosDemo` y `avisoFueraDemo`, métodos `recibirPosicionParaDemo`, `iniciarViaje`, `descartarAvisoFueraDemo`; `MapaPantalla.MapaBase` llama a `ponerZonaDemo` y superpone el aviso. `MapaViewModelTest` (+4 tests), `AvisoDemoUiTest` (2 tests). BUILD SUCCESSFUL, 0 fallas

**Checkpoint**: mapa y copia de anomalías funcionando en modo avión.

---

## Phase 9: User Story 5 — Alertas a lo largo de la vía (P1)

### Pruebas

- [x] T097 [P] [US5] `ParametrosAvisoTest`: Liviano y Moto 8 s / 100 m; Pesado 12 s / 150 m; fin de pasada 500 m; a 30 km/h Liviano = 100 m (no 66,7); a 60 km/h = 133,3 m; Pesado 60 km/h = 200 m — `KT/alertas/dominio/ParametrosAvisoTest.kt` · (FR-056; RN-16)
- [x] T098 [P] [US5] `ProximidadUseCaseTest` (reloj falso, corredor de prueba): solo por delante; una por pasada; 501 m → nueva pasada; 3 dentro → 1 alerta con cantidad y peor severidad; `venceUtc` ≤ hora del fix → no; fuera de la vía → no — `KT/alertas/dominio/ProximidadUseCaseTest.kt` · (FR-055, FR-056, FR-057, FR-048)
- [x] T099 [P] [US5] `ElegibilidadAlertasTest`: anónimo → no; registrado con permiso → sí con Pesado, «Solo ver el mapa» y ahorro; permiso vencido a mitad de viaje → sí hasta la parada de 30 min — `KT/alertas/dominio/ElegibilidadAlertasTest.kt` · (FR-054, FR-059, FR-063)
- [ ] T100 [P] [US5] `ProximidadTrayectoriasTest` (fixtures de `src/test/resources/trayectorias/`: recta, curva de 80 m / 1 km, ida y vuelta, 30/60/90 km/h): alerta a 8 s ± 1 s y 12 s ± 1 s, respetando mínimos — `KT/alertas/dominio/ProximidadTrayectoriasTest.kt` · (FR-056, FR-057; SC-006)
- [ ] T101 [P] [US5] `AlertaSonoraAndroidTest` (Robolectric): foco `MAY_DUCK`, `USAGE_ALARM`, vibración, clip según tipo y cantidad, notificación de alta prioridad que se cierra sola — `KT/alertas/datos/AlertaSonoraAndroidTest.kt` · (FR-058; R-021)

### Implementación

- [x] T102 [US5] `ParametrosAviso`, `Alerta`, `ElegibilidadAlertas`, puerto `AlertaSonora`, `ProximidadUseCase` (puerto `RepositorioAnomaliasLocales`) — `K/alertas/dominio/` · (FR-054…FR-057, FR-059)
- [x] T103 [US5] `AlertaSonoraAndroid`, `NotificacionAlerta`, clips en español — `K/alertas/datos/`, `src/main/res/raw/` · (FR-058)
- [x] T104 [US5] `AlertaPantalla` («Bache · 130 m · Frena…», «3 baches seguidos»); el servicio evalúa la proximidad con cada fix, también en pausa de detección — `K/alertas/ui/AlertaPantalla.kt`, `K/deteccion/ui/OrquestadorServicio.kt` · (FR-057, FR-058, FR-059)

**Checkpoint**: HU-09 verificada con trayectorias simuladas.

---

## Phase 10: User Story 6 — Mi cuenta desde la app (P1)

### Pruebas

- [x] T105 [P] [US6] `ValidadorContrasenaTest`: 9 → error «Mínimo 10 caracteres»; 10 → ok; 128 → ok; 129 → error — `KT/sesion/dominio/ValidadorContrasenaTest.kt` · (FR-060; D13)
- [x] T106 [P] [US6] `PermisoLocalTest`: vigente hasta `sesionVenceUtc`; vencido sin viaje → no; vencido en viaje → sí hasta 30 min detenido; sin hora confiable → usa la hora del fix — `KT/sesion/dominio/PermisoLocalTest.kt` · (FR-063; RN-21 a, b)
- [x] T107 [P] [US6] `CasosCuentaTest` (dobles): registro 201/409/429; login 401 → mensaje genérico idéntico; rol `Administrador` → rechazo y cierre (R-033); cerrar sesión con y sin red (revocación pendiente); eliminar 204/403; `LimpiezaLocalSesion` borra tokens, permiso e historial, recorta al demo y deja `PENDING` para envío sin token — `KT/sesion/dominio/CasosCuentaTest.kt` · (FR-060, FR-061, FR-062, FR-066, FR-067; R-023) — **Reabierta 2026-11-22:** sus pruebas solo comprobaban que el resultado pasaba tal cual. Hecho con TDD en `IniciarSesionUseCaseTest`, `RegistrarCuentaUseCaseTest`, `EliminarCuentaUseCaseTest` y `ContratoIdentidadTest` (registro 201/409, 401 genérico, 429, R-033, eliminar 204/403). **Avance 2026-11-22:** cerrar sesión con y sin red (`CerrarSesionUseCaseTest`, 3) y `LimpiezaLocalSesion` borra el historial (FR-069; antes no lo hacía aunque su comentario lo decía). Falta solo el recorte al demo (FR-051), que depende de la CDN — **2026-11-23:** Completa: `LimpiezaLocalSesion` también recorta al demo (FR-051), `CerrarSesionUseCaseTest` lo comprueba
- [ ] T108 [P] [US6] `RenovadorTokenTest` (MockWebServer): 401 → una sola renovación aunque haya 3 peticiones en paralelo; reintenta la petición; `cuenta_desactivada` → `AplicarSesionInvalidaUseCase` (permiso borrado y recorte al demo) — `KT/sesion/datos/RenovadorTokenTest.kt` · (FR-062, FR-063, FR-051; RN-21 c)
- [ ] T109 [P] [US6] `ContratoIdentidadTest` (MockWebServer + `identidad.openapi.yaml`): registro, inicio de sesión (`canal = app`), renovar, cerrar sesión, recuperar, `GET`/`DELETE /me`, aceptaciones, reenviar verificación y versiones legales — `KT/sesion/datos/ContratoIdentidadTest.kt` · (FR-002, FR-060…FR-068, FR-078) — **Avance 2026-11-22:** `ContratoCuentaTest` (7) cubre `GET /me` (esquema `MisDatos`), `recuperar` (202/400/429) y `cerrar-sesion` (Bearer + `RenovarSolicitud`; 204/401/503/sin red); renovar está en `RedAutenticadaTest`. Faltan `POST /me/aceptaciones` y `GET /legal/versiones`
- [x] T110 [P] [US6] `CuentaUiTest` (Compose): registro, «Revisa tu correo» sin bloquear, login con mensaje genérico, olvidé, perfil con todos los campos, aviso de cerrar sesión (3 pendientes), eliminar con contraseña y casilla — `KT/sesion/ui/CuentaUiTest.kt` · (FR-060, FR-061, FR-064…FR-068) — **Hecha 2026-11-22:** 11 casos (Robolectric) + `CuentaViewModelsTest` (9)

### Implementación

- [x] T111 [US6] `Sesion`, `PermisoLocal`, `ValidadorContrasena`, `ResultadoCuenta`, puertos `RepositorioSesion` y `ApiCuenta` — `K/sesion/dominio/` · (FR-060, FR-062, FR-063)
- [x] T112 [US6] Casos de uso: `RegistrarCuentaUseCase`, `IniciarSesionUseCase`, `CerrarSesionUseCase`, `EliminarCuentaUseCase`, `LimpiezaLocalSesion`, `ObtenerMisDatosUseCase`, `AplicarSesionInvalidaUseCase` — `K/sesion/dominio/casos/` · (FR-051, FR-060…FR-068) — **Reabierta 2026-11-22:** `LoginUseCase`/`RegistrarseUseCase` duplicaban a `IniciarSesionUseCase`/`RegistrarCuentaUseCase` (eliminados); faltan `ObtenerMisDatosUseCase` (FR-068) y la llamada a `cerrar-sesion` en `CerrarSesionUseCase` (FR-066). **Avance 2026-11-22:** `ObtenerMisDatosUseCase`, `RecuperarContrasenaUseCase` (HU-25) y `CerrarSesionUseCase` (limpia lo local al instante, revoca en el servidor y, sin red, programa la revocación — R-023). Falta solo el recorte al demo de `LimpiezaLocalSesion` (FR-051, depende de la CDN) — **2026-11-23:** Completa: recorte al demo en `LimpiezaLocalSesion`
- [x] T113 [US6] `IdentidadApi`, `IdentidadDtos`, `ApiCuentaHttp`, `RepositorioSesionCifrado`, `InterceptorToken`, `RenovadorToken`, `RevocacionPendienteWorker`, `SesionModulo` — `K/sesion/datos/` · (FR-062, FR-063, FR-066; R-022, R-023) — **Corregida 2026-11-22:** el worker existía pero nadie lo encolaba y mandaba un token de acceso ya vencido; ahora `RevocacionPendienteWorkManager` guarda el token de renovación **cifrado** (`AlmacenRevocacionCifrado`, no en los datos de WorkManager) y `EnviarRevocacionPendiente` renueva y luego cierra la sesión (`EnviarRevocacionPendienteTest`, 4)
- [x] T114 [US6] Pantallas: `RegistroPantalla` + `RegistroViewModel`, `VerificarCorreoPantalla`, `LoginPantalla` + `LoginViewModel`, `OlvideContrasenaPantalla`, `PerfilPantalla` + `PerfilViewModel`, `CerrarSesionPantalla`, `EliminarCuentaPantalla`, `CuentaViewModel` — `K/sesion/ui/` · (FR-060, FR-061, FR-064…FR-068) — **Rehechas 2026-11-22 según el prototipo (16–23):** `PantallaApp`, `CampoFormulario` (nombre accesible y autocompletado de contraseñas), avisos y pie fijo; perfil con los datos reales de `GET /me`; cerrar sesión con el número real de detecciones por enviar; eliminar con botón rojo deshabilitado hasta contraseña + «Entiendo» y error si la contraseña es incorrecta

**Checkpoint**: registro → corredor completo y alertas; cerrar sesión → demo, sin historial y pendientes enviados sin cuenta.

---

## Phase 11: User Story 10 — Mis viajes (P3, *Could*, recortable 2.º)

- [x] T115 [P] [US10] `AcumuladorRecorridoTest`: viaje 335.073 → 268 con 7 eventos; ida y vuelta suma `kmRecorridos`; anónimo → no guarda; purga a 6 meses + 1 día — `KT/historial/dominio/AcumuladorRecorridoTest.kt` · (FR-069)
- [x] T116 [US10] `Recorrido`, `AcumuladorRecorrido`, `RepositorioRecorridos`; `RecorridoDao`, `RepositorioRecorridosRoom` — `K/historial/dominio/`, `K/historial/datos/` · (FR-069)
- [x] T117 [US10] `HistorialPantalla` + `HistorialViewModel` («Se guarda solo en este celular por 6 meses…», totales, lista; anónimo → explicación) — `K/historial/ui/` · (FR-069, FR-008)

---

## Phase 12: User Story 9 — Modelo nuevo sin reinstalar (P3, *Should*, recortable 3.º)

- [x] T118 [P] [US9] `PoliticaActivacionModeloTest`: versión mayor y compatible → descarga; `versionMinimaApp` mayor → no; etiquetas distintas → no; `esquema` 2 → no; activar con viaje en curso → espera; carga fallida → vuelve al anterior — `KT/actualizador/dominio/PoliticaActivacionModeloTest.kt` · (FR-070, FR-071; R-017)
- [ ] T119 [US9] `ContratoManifiestoModeloTest` (MockWebServer + `ManifiestoModelo` de `cdn.openapi.yaml`, con el `assets/modelo/manifiesto.json` del APK) — `KT/actualizador/datos/ContratoManifiestoModeloTest.kt` · (FR-071, FR-078)
- [x] T120 [US9] `ManifiestoModelo`, `PoliticaActivacionModelo`, `ActualizarModeloUseCase`, `ActualizarModeloWorker` (diario, `UNMETERED`), activación al terminar el viaje — `K/actualizador/dominio/`, `K/actualizador/datos/ActualizarModeloWorker.kt` · (FR-070, FR-071)

---

## Phase 13: Polish — campo y mediciones

- [ ] T121 Informe de campo (plantilla y resultados): dispositivos (3 de gama media), ruta Ayacucho–Vinchos, cronómetro y registro de cada medición de `research.md` R-030 — `mediciones/informe-campo.md` · (FR-025; SC-001, SC-004, SC-005)
- [ ] T122 `InferenciaBenchmarkTest` (instrumentada): 1 000 ventanas, p95 < 50 ms; correr en los 3 celulares y anotar en T121 — `KA/deteccion/InferenciaBenchmarkTest.kt` · (FR-011; RNF-04, SC-004)
- [ ] T123 Prueba de campo EQ-01: 5 h en modo avión (o reproductor de 5 h), conteo de SQLite antes y después; cronómetro de la reanudación ≤ 60 s; reloj del emulador +7 días · (FR-028, FR-025; SC-001, SC-002)
- [ ] T124 Batería, datos y almacenamiento (RNF-15) con la pantalla apagada en 3 celulares (`dumpsys batterystats`, `TrafficStats`) y ahorro de RN-22 · (FR-017, FR-025; SC-005)
- [ ] T125 Conciliación de punta a punta contra el entorno de pruebas (R-11): eventos enviados por la app = filas de `evento_recibido`; 0 duplicados · (FR-031; SC-003)
- [x] T126 [P] `ToquesAccionesPrincipalesTest` (Compose): ver mapa, ver detalle, abrir historial, cambiar vehículo, cerrar sesión en ≤ 3 toques; 100 % de `strings.xml` en español — `KT/comun/ui/ToquesAccionesPrincipalesTest.kt` · (FR-008; RNF-12, SC-007)
- [x] T130 [US2] Contrato del modelo `p1` (009 FR-017, FR-019, FR-029): `CaracteristicasP1` calcula las 20 características de `009/data-model.md` §4 con las mismas definiciones que `ml/killauru_ml/features/features.py` (desviación poblacional, cruces de signo estricto, velocidad del último fix); `ClasificadorLiteRt` entrega `caracteristicas [1,20]` y lee `tipo_logits` y `severidad` por nombre, con la temperatura del manifiesto; `Prefiltro` usa `v_pap` < `umbralPicoAPicoVerticalMs2`; `assets/modelo/manifiesto.json` según `manifiesto-modelo.schema.json`. Pruebas con los vectores de prueba de 009 (T052) — `K/deteccion/` · (FR-011, FR-071) — RESUELTO 2026-11-24: `CaracteristicasP1`, `DescomposicionEjes`, `Ventana` p1, `Prefiltro` v_pap, `ClasificadorLiteRt` 20 features + temperatura, `BufferVentanas` 25-sample + giroscopio, `manifiesto.json` p1, `modelo.tflite` CI embebido
- [x] T131 [US3] La app espera lo que pide el servidor (DT-05, 2026-11-28): `DecidirReintento` (pura) traduce cada respuesta: 200 sigue; 429/503 con `Retry-After` para y espera ese mínimo + 0…25 % (FR-035); 503 sin él, 5xx o sin red sube la escalera 30 s → 2 h ±25 % (FR-036); 400/401/403/413 siguen. `SincronizarEventosUseCase` PARA al primer lote que pide esperar, guarda paso y «no antes de» (`EstadoReintentos` → `EstadoBackoffDataStore`) y no manda nada hasta entonces; `SincronizacionWorker` reprograma con `ProgramadorSync.reintentarEn` (`REPLACE` + `setInitialDelay`). Azar inyectado (`Uniforme` → `UniformeSeguro`) — `KT/sincronizacion/dominio/DecidirReintentoTest.kt` (7), `SincronizarConReintentosTest.kt` (5); 3 mutaciones detectadas; `testDebugUnitTest` 431/431, detekt y kover en verde · (FR-035, FR-036; R-009; RF-07)
- [x] T132 [US4] Punto del conductor y «Mi ubicación» (2026-11-28): `UbicacionMapa` enciende el `LocationComponent` de MapLibre (GPS cada 1 s, flecha con rumbo) solo con permiso; la cámara sigue con `CameraMode.TRACKING` a zoom 16 (si aún no hay posición, se acerca antes: visto en el emulador); mover el mapa corta el seguimiento (`onCameraTrackingDismissed` → `MapaViewModel.dejarDeSeguir`) y `BotonMiUbicacion` lo reanuda. La posición no se guarda ni se envía — `KT/mapa/ui/VistaMapaViewModelTest.kt` (3), `MapaHorizontalUiTest.kt` (botón visible / oculto / tocar) · (FR-079)
- [x] T133 [US4] La vista sobrevive al giro (2026-11-28): `MapaViewModel` recuerda `CamaraMapa` (centro, zoom, rumbo) en cada parada de la cámara y si se seguía; `vistaInicial` (pura) decide al recrear la pantalla: volver a esa cámara o, la primera vez, encuadrar la vía; seguir solo con permiso. Botón y aviso apilados abajo a la derecha, sin taparse — `KT/mapa/dominio/VistaInicialMapaTest.kt` (4), `MapaHorizontalUiTest.kt` (horizontal: botones alcanzables en «Aún no tienes el mapa» y en el detalle). 4 mutaciones detectadas; `testDebugUnitTest` 452/452, detekt y kover en verde; emulador Pixel 7 (API 35) en vertical y horizontal ([evidencia](../../docs/seguimiento/evidencias/pruebas/2026-11-28-mapa-celular/README.md)) · (FR-080)
- [x] T134 [US4] El mapa no sale de la franja descargada (FR-081, 2026-11-29): `LimiteCamara` (pura) devuelve el centro al borde de 2 km de la vía, en la dirección en que se arrastró; `LimitesMapa` pone zoom mínimo 7, el rectángulo de la vía con margen mientras se arrastra y la corrección al soltar (no si sigue al GPS) — `KT/mapa/dominio/LimiteCamaraTest.kt` (6). 5 mutaciones detectadas (la prueba de la vía con curva se agregó porque «medir solo un tramo» sobrevivía con una vía recta); `testDebugUnitTest` 469/469 y detekt en verde. Falta verlo en el emulador
- [ ] T127 Correr `app-datos-r2.yml` con `ensayo: true` y luego real; anotar versión y huellas publicadas · (FR-073)
- [x] T128 Marcar `checklists/trazabilidad.md` y llevar a `research.md` las respuestas del autor a los pendientes · (FR-001…FR-078; constitución I)

## Dependencies & Execution Order

Phase 1 → Phase 2 → US1 → US7 → US2 → US3 → US8 → US4 → US5 → US6 → (US10, US9) → Polish. US6 puede avanzar en paralelo con US4/US5 usando una sesión falsa; US4 necesita los archivos de US8 (o los *fixtures*); US2 se cierra con el modelo de 009 (mientras tanto, un modelo de prueba de la misma forma). Recorte: US10 (HU-10) y luego US9 (RF-33), en el orden de `02-historias-de-usuario.md`.


