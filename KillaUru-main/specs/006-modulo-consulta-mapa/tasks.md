---

description: "Tareas del módulo Consulta de Mapa"
---

# Tasks: Módulo Consulta de Mapa

> Vigencia documental (2026-11-15): [estado y pendientes de cierre](cierre.md). Los requisitos y planes no equivalen a evidencia de implementación o despliegue.

**Input**: `specs/006-modulo-consulta-mapa/` · **Requiere**: 001 (fases 1–6, más `Celda.Limites` y las pruebas de carga de `backend/tests/carga/`) y 004 (US7, con `CeldasDelCorredor` y `KmVia` en `AnomaliaVisible`/`AnomaliaCambio`)

**Tests**: obligatorias y **primero** (constitución VII; el recorte anónimo es un escenario crítico: EQ-11).

**Formato**: `- [ ] T### [P?] [US?] Descripción — ruta · (requisito)`. Rutas relativas a `backend/`. Módulo: `src/Modules/KillaUru.Mapa/` (`Ma/`). Pruebas: `tests/KillaUru.Mapa.Tests/` (`MaT/`) y `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/` (`IntMa/`). **Ningún `.cs` > 199 líneas.**

## Phase 1: Setup

- [x] T001 [P] `MapaOptions` con `ValidateOnStart` y su sección en `appsettings.json` — `Ma/Application/MapaOptions.cs` · (ADR-012)
- [x] T002 Armar el polígono demo desde la polilínea PE-28A (límites `demo_km_inicio` → `demo_km_fin` del GeoJSON de 004; km 268 → 335,073 al mostrar, margen 200 m, ≤ 120 vértices); guardarlo en `appsettings.json` y en `db/datos/tramo_demo.geojson` · (RN-08; R-010) — **Hecha 2026-11-22:** `db/datos/construir_tramo_demo.py` (115 vértices, toda la vía dentro, km 258 fuera); `test_construir_tramo_demo.py` (5) exige que `appsettings.json` y `tramo_demo.geojson` sean lo que genera el script. El límite pasó de 60 a 120 vértices por decisión del autor (R-010)
- [x] T003 [P] Semilla `mapa-roles.sql` con los 4 grupos del quickstart — `db/semillas/mapa-roles.sql` — **Hecho 2026-11-29**: generada por `db/semillas/generar_mapa_roles.py` sobre la PE-28A y el polígono demo reales (7 anomalías: dentro, borde, fuera y una por estado no Activo). Hallazgo: el tramo demo es más angosto que una celda, así que no hay celdas enteras «dentro»; «dentro» es un punto dentro del polígono y el anónimo siempre se filtra punto a punto. `MapaRolesSemillaTests` aplica el SQL y comprueba qué ve cada rol; 4 mutaciones detectadas

## Phase 2: Foundational — dominio

### Pruebas (primero; deben fallar)

- [x] T004 [P] `BboxTests`: parseo válido; 3 números, texto, `min > max`, fuera de rango → `null`; `Intersecta` en bordes compartidos — `MaT/Domain/BboxTests.cs` · (R-003)
- [x] T005 [P] `PoligonoGeoTests` y `ZonaDemoTests`: punto dentro, fuera y sobre un vértice; celda `Dentro`, `Borde` (una esquina adentro, o un lado cruzado sin esquinas adentro) y `Fuera` — `MaT/Domain/` · (FR-003, FR-004)
- [x] T006 [P] `PoliticaAlcanceTests`: las 8 filas de `data-model.md` §1 — `MaT/Domain/PoliticaAlcanceTests.cs` · (FR-002, FR-011)

### Implementación

- [x] T007 [P] `Alcance`, `Bbox`, `PoligonoGeo`, `ZonaDemo`, `PlanConsulta`, `PoliticaAlcance` — `Ma/Domain/`
- [x] T008 [P] `ParametrosMapaDto` (con XML y `<example>`), `ConsultaMapa`, `ResultadoMapa` — `Ma/Adapters/Dtos/`, `Ma/Application/`

**Checkpoint**: `KillaUru.Mapa.Tests` (dominio) en verde y cobertura del dominio ≥ 90 % (coverlet, como el CI de 001).

---

## Phase 3: User Story 2 — El conductor ve el corredor completo (P1) 🎯 MVP

### Pruebas

- [x] T009 [P] [US2] `CalculadorETagTests`: mismas versiones → mismo `ETag`; una celda +1 → distinto; otro instante de arranque → distinto; otro alcance → distinto — `MaT/Application/CalculadorETagTests.cs` · (FR-008; R-008) — **Hecho 2026-11-29**: 5 casos (también otras celdas → distinto y el formato `"16 hex"`); 4 mutaciones detectadas (sin alcance, sin arranque, sin versión, sin celda)
- [x] T010 [P] [US2] `SerializadorGeoJsonTests`: *feature* con los 7 campos (incluido `kmVia`) y `[lon, lat]`; `venceUtc: null` en un estado final; con `estado` solo si se pide; baja con `geometry: null` y sin `kmVia`; colección vacía válida — `MaT/Infrastructure/SerializadorGeoJsonTests.cs` · (FR-005; R-006, R-009, R-011) — **Hecho 2026-11-29** en `MaT/Application/SerializadorGeoJsonTests.cs` (donde vive la clase): 7 campos exactos con sus valores; `venceUtc` null en los 3 estados finales y conservado en `Activa`; `estado` solo si se pide; baja con `geometry: null` y solo `{id, eliminada}`; las dos colecciones vacías válidas. 4 mutaciones detectadas
- [x] T011 [P] [US2] `ConsultarPorCeldasUseCaseTests` (dobles): `bbox` → solo celdas del corredor; sin `bbox` → todas; 304 sin llamar a la fuente; orden ascendente de celdas — `MaT/Application/ConsultarPorCeldasUseCaseTests.cs` · (FR-003, FR-006, FR-008)

### Implementación

- [x] T012 [US2] Puertos `IFuenteCeldas` e `IVersionesCelda`; `CorredorMapa` y `CalculadorETag` — `Ma/Application/`
- [x] T013 [US2] `SerializadorGeoJson`, `CeldaGeoJson`, `FuenteCeldasAnomalias`, `FuenteCeldasCacheada`, `VersionesCelda` — `Ma/Infrastructure/` · (FR-006, FR-015)
- [x] T014 [US2] `InvalidarCeldasMapa` (versión++ y `RemoveByTagAsync`) — `Ma/Infrastructure/InvalidarCeldasMapa.cs` · (FR-007)
- [x] T015 [US2] `ConsultarPorCeldasUseCase` y `ConsultarMapaUseCase` (despachador) — `Ma/Application/` · (FR-002, FR-006, FR-008)
- [x] T016 [US2] `AnomaliasController`: lee parámetros, `If-None-Match`, escribe el cuerpo en el `PipeWriter`, `ETag` y `Cache-Control` por rol — `Ma/Adapters/AnomaliasController.cs` · (FR-001, FR-009)
- [x] T017 [US2] `AddMapaModule` (HybridCache con `SizeLimit`, *Decorator*, suscripción) — `Ma/MapaModule.cs` · (FR-014: sin `DbContext` ni SQL; lo vigila `ReglasDeModulosTests` de 001)
- [x] T018 [US2] `CacheEtagApiTests`: escenarios 3, 4, 11 y 12 del quickstart — `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/CacheEtagApiTests.cs` · (SC-004, SC-005) — **Hecho 2026-11-29**: 4 casos con HTTP y PostgreSQL reales; la lectura de Anomalías se envuelve en `soporte/LecturaContada.cs` para contar las idas a la base. **Encontró un defecto**: 300 pedidos simultáneos en frío hacían 290 consultas (escenario 11), porque `RespuestasMapaEnMemoria` dejaba que cada pedido armara su propio cuerpo. Arreglado con TDD: el primer pedido arma y los demás esperan ese resultado; si quien armaba cancela, los demás arman por su cuenta; un error no queda guardado (3 pruebas nuevas en `RespuestasMapaEnMemoriaTests`). 5 mutaciones detectadas (nunca 304, cambio sin subir versión, cambio sin borrar la celda guardada, huella sin arranque, sin juntar pedidos); integración completa 309 correctas, 3 omitidas
- [x] T033 [P] [US2] `MetricasMapa` (medidor `KillaUru.Mapa`, contador `killauru.mapa.cache{resultado}`) contado en `FuenteCeldasCacheada` (`acierto`/`fallo`) y en `ConsultarPorCeldasUseCase` (`no_modificado`); prueba `MetricasMapaTests` con `MeterListener`: solo esos 3 valores de etiqueta — `Ma/Infrastructure/MetricasMapa.cs`, `MaT/Infrastructure/MetricasMapaTests.cs` · (FR-016; R-013) — **Hecho 2026-11-29**: el código ya existía; `MetricasMapaTests` recorre el camino real (en frío, con la huella, tras un `AnomaliaCambiada`) y escucha con `MeterListener`: un solo contador, una sola etiqueta `resultado` y solo `acierto`, `fallo` y `no_modificado`. 4 mutaciones detectadas (otro medidor, etiqueta extra de alta cardinalidad, otro valor, fallos contados como aciertos)

## Phase 4: User Story 1 — El anónimo ve solo el tramo demo (P1)

- [x] T019 [P] [US1] `FuenteCeldasAnomaliasTests`: con alcance `Anonimo`, una celda de borde filtra punto por punto; una celda `Fuera` no se consulta — `MaT/Infrastructure/FuenteCeldasAnomaliasTests.cs` · (FR-004) — **Hecho 2026-11-29**: 5 casos con un demo cuadrado que corta una celda a la mitad (celdas `Dentro`, `Borde` y `Fuera`): en el borde el anónimo ve solo el punto de dentro y el registrado los dos; la celda `Fuera` no se pide a la base para el anónimo y sí para el registrado; un `bbox` solo sobre `Fuera` no consulta nada. 4 mutaciones detectadas, entre ellas «sin recorte por celdas», la que sobrevivía en T021
- [x] T020 [US1] Recorte anónimo en `CorredorMapa` (celdas `Dentro` ∪ `Borde`) y en `FuenteCeldasAnomalias` — `Ma/Application/CorredorMapa.cs`, `Ma/Infrastructure/FuenteCeldasAnomalias.cs` · (FR-003, FR-004)
- [x] T021 [US1] `RecorteRolApiTests`: escenarios 1 y 2 del quickstart; `bbox` sin el demo → colección vacía; 100 % de respuestas anónimas dentro del polígono — `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/RecorteRolApiTests.cs` · (SC-003, EQ-11, RNF-27)
  **Hecha 2026-11-23:** 4 casos con PostgreSQL real y un demo de prueba cuyos bordes caen a mitad de celda (así hay celdas de borde). Mutación «sin filtro punto por punto» → falla el caso del 100 %. La mutación «sin recorte por celdas» sobrevive: por HTTP da lo mismo y la detecta T019 (unitaria, pendiente) — [evidencia](../../docs/seguimiento/evidencias/pruebas/2026-11-23-mapa-api/README.md).

## Phase 5: User Story 4 — El administrador ve todo y filtra (P1)

- [x] T022 [P] [US4] `ConsultarFiltradoUseCaseTests` (dobles): administrador sin `estado` → los 5 estados; conductor → `[Activa]`; anónimo → `ZonaDemo.Contiene`; `bbox` ausente → envolvente del corredor — `MaT/Application/ConsultarFiltradoUseCaseTests.cs` · (FR-010, FR-011; R-004, R-005)
- [x] T023 [US4] `ConsultarFiltradoUseCase` — `Ma/Application/ConsultarFiltradoUseCase.cs`
- [x] T024 [US4] `FiltrosApiTests`: escenarios 5–8 y 13 del quickstart (`estado` con token de conductor y sin token → 403); sin `ETag`; cabeceras por rol — `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/FiltrosApiTests.cs` · (RF-17, FR-011; T-SEG20)
  **Hecha 2026-11-23:** 5 casos (escenarios 5, 6, 7, 8 y 13). Mutaciones «ignorar severidad» y «conductor puede pedir estado» → fallan — [evidencia](../../docs/seguimiento/evidencias/pruebas/2026-11-23-mapa-api/README.md).

## Phase 6: User Story 3 — Copia offline con `updatedSince` (P1)

- [x] T025 [P] [US3] `ConsultarCambiosUseCaseTests`: alta visible; baja sin estado; anónimo: ni altas ni bajas fuera del polígono demo, en cualquier estado (T-SEG16); administrador sin bajas; `generadoUtc` del `TimeProvider`; futuro → inválido — `MaT/Application/ConsultarCambiosUseCaseTests.cs` · (FR-012, FR-013; R-006)
- [x] T026 [US3] `ConsultarCambiosUseCase` — `Ma/Application/ConsultarCambiosUseCase.cs`
- [x] T027 [US3] `CambiosApiTests`: escenarios 9 y 10 del quickstart — `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/CambiosApiTests.cs` · (RF-14, RF-26) — **Hecho 2026-11-29**: 6 casos (conductor: las dos bajas y `private, no-store`; anónimo: solo la baja de dentro del demo; lo de antes de T no vuelve; 400 con `tipo`, en el futuro y con `bbox=1,2,3`). 5 mutaciones detectadas. Observación sin cambiar: `ConsultarCambiosUseCase` marca `Publico: !esAdmin`, o sea pública también la del conductor; no llega a salir así porque `CabecerasMiddleware` pone `private, no-store` a toda respuesta con sesión (la mutación que quita esa capa la detecta esta prueba)

## Phase 7: Polish

- [x] T028 [P] `README.md` del módulo (tabla por rol, caché, `ETag`, `updatedSince`, ejemplos) — `Ma/README.md` · (RNF-19)
- [x] T029 Prueba de contrato con `contracts/mapa.openapi.yaml` en verde — `tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/contratos/ContratoMapaTests.cs` (5 casos); esquemas en `Adapters/Documentacion/`; `severidad`/`estado` separados por comas en `Adapters/Dtos/ParametrosMapaDto.cs` (`tests/KillaUru.Mapa.Tests/Adapters/ParametrosMapaDtoTests.cs`, 8 casos)
- [ ] T030 Regla de caché de Cloudflare (cachear `GET /api/v1/anomalies` solo sin `Authorization` ni cookie `ku_acceso`, respetando `Cache-Control` del origen) documentada en `deploy/runbooks/monitoreo.md` y comprobada como en el quickstart §4; la tasa de aciertos en el borde se lee en las analíticas de Cloudflare y se anota en ese *runbook* · (ADR-006, SC-002; R-013)
- [ ] T031 Medir SC-001 con las pruebas de carga de 001 (`tests/carga/carga-combinada.k6.js`: 300 consultando el mapa + 300 sincronizando, 10 min; y `picos.k6.js`), fuera de la VM contra el entorno de pruebas; anotar el p95 del mapa. 006 no tiene script propio · (RNF-01, EQ-14; D11)
- [x] T034 Rendimiento del mapa por celdas (etapa 1 de escala, diagnóstico k6 del 2026-11-28): la clasificación demo del corredor se calcula una vez por corredor en el singleton `ClasificacionDemo` (antes `CorredorMapa`, Scoped, la repetía en cada consulta: ~5 ms de CPU) y el cuerpo armado se reutiliza por ETag con `IRespuestasMapa` → `RespuestasMapaEnMemoria` (caché propia con tope `Mapa:TamanoRespuestasMb` = 32 MB y vida `MaxAgeBordeSegundos`: sin tope, cada versión del mapa dejaba ~300 KB en memoria). Con 50 usuarios sin pausa: `304` de 208 a ≥ 1 186 consultas/s; respuesta completa de 115 a 236 consultas/s (p95 583 → 300 ms) — `MaT/Application/ClasificacionDemoTests.cs` (4 casos), `ConsultarPorCeldasUseCaseTests.cs` (+2), `MaT/Infrastructure/RespuestasMapaEnMemoriaTests.cs` (3); 3 mutaciones detectadas · (RNF-01, FR-006…FR-009; ADR-006)
- [x] T035 Mapa en frío (etapa 1 de escala, 2026-11-28): `IFuenteCeldas.ObtenerAsync` recibe TODAS las celdas; `FuenteCeldasCacheada` mira qué hay guardado (`HybridCacheEntryFlags.DisableUnderlyingData`) y lo que falta lo lee en UNA consulta (`ActivasPorCeldasAsync`, ya aceptaba varias), en vez de una por celda. Guarda también las celdas vacías y no guarda una celda si su versión cambió mientras se leía (antes podía quedar atrasada). Con la app ya caliente, la primera consulta del mapa baja a ~20 ms; el resto del primer segundo tras reiniciar es el arranque de .NET y EF. Pruebas: `MaT/Infrastructure/FuenteCeldasCacheadaTests.cs` (8) y `ConsultarPorCeldasUseCaseTests.cs` adaptada; 4 mutaciones detectadas · (RNF-01, FR-006, FR-007, FR-004)
- [ ] T032 Marcar `checklists/trazabilidad.md` (los pendientes de `research.md` ya fueron confirmados por el autor el 2026-10-21)

## Dependencies & Execution Order

Phase 1 → Phase 2 → US2 → US1 → (US4, US3 en paralelo) → Polish. US2 va primero porque construye la caché y el `ETag` que US1 reutiliza con el alcance `Anonimo`. Antes de T012, 004 debe tener `CeldasDelCorredor` (su T042) y 001 `Celda.Limites` (su T016).
