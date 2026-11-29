---

description: "Tareas del módulo Ingesta"
---

# Tasks: Módulo Ingesta

> Vigencia documental (2026-11-15): [estado y pendientes de cierre](cierre.md). Los requisitos y planes no equivalen a evidencia de implementación o despliegue.

**Input**: `specs/005-modulo-ingesta/` · **Requiere**: 001 (fases 1–6) y 004 (Phase 2 para empezar con dobles; US2 para integrar de verdad)

**Tests**: obligatorias y **primero** (constitución VII; el contrato del lote y la prueba de reinicio son críticos: EQ-02, EQ-09).

**Formato**: `- [ ] T### [P?] [US?] Descripción — ruta · (requisito)`. Rutas relativas a `backend/`. Módulo: `src/Modules/KillaUru.Ingesta/` (`In/`). Pruebas: `tests/KillaUru.Ingesta.Tests/` (`InT/`) y `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/` (`IntIn/`). **Ningún `.cs` > 199 líneas.**

## Phase 1: Setup

- [x] T001 Migración `V0006__ingesta.sql` (tabla e índices de `data-model.md` §1: `lote_id` NULLable, `CHECK (motivo BETWEEN 1 AND 8)`, `ix_recibido_purga`) — `db/migraciones/V0006__ingesta.sql` · (FR-017, FR-025; D3, T-BD06, T-BD-CHK)
- [x] T002 [P] `IngestaOptions` con `ValidateOnStart` y su sección en `appsettings.json` — `In/Application/IngestaOptions.cs` · (ADR-012)
- [x] T003 [P] Prueba que `Ingesta:PurgaSeudonimoHoras` = `Anomalias:PurgaSeudonimoHoras` en `appsettings.json` — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/ConfiguracionTests.cs` · (plan, Complexity Tracking) — **Hecho 2026-11-29**: compara el valor efectivo (base + archivo del entorno) en Production, Development y Pruebas, vinculado a las clases reales de opciones; 2 mutaciones detectadas
- [x] T004 [P] Semillas: lotes de ejemplo sobre la polilínea, sin `loteId` y con un solo seudónimo (`lote-50-buenos.json`, `lote-con-errores.json`) — `db/semillas/lotes/` · (D2, D3) — **Hecho 2026-11-29**: `generar_lotes.py` los crea desde `corredor_pe28a.geojson` (tramo demo, 1 por km, ~40 km/h); `lote-con-errores.esperado.json` anota 8 rechazos + 1 duplicado. `SemillasLotesTests` los envía a la API con la polilínea real; también comprobado a mano contra la API local; 3 mutaciones detectadas

## Phase 2: Foundational — dominio mínimo y tipos del lote

### Pruebas (primero; deben fallar)

- [x] T005 [P] `LoteAceptadoTests`: separa aceptados y rechazados; repetidos en el lote → `RepetidosEnLote` (R-003); `ComoParametros` sin seudónimo en el payload — `InT/Application/LoteAceptadoTests.cs` · (FR-006, FR-008)
- [x] T006 [P] `HoraDeDeteccionTests`: 14:37:12Z → [14:00Z, 15:00Z); 22:59:59 Lima cae en el bloque 03:00Z — `InT/Domain/HoraDeDeteccionTests.cs` · (RN-15a; R-007)
- [x] T007 [P] `LectorEventoTests`: campo faltante → `null`; `"severidad": "alta"` → `null` sin excepción; `eventoId` faltante o no UUID → `id: null` con su `indice` (luego `EsquemaInvalido`) — `InT/Application/LectorEventoTests.cs` · (FR-002, FR-023; R-001, R-002)
- [x] T038 [P] `SeudonimoDelLoteTests`: cabecera válida gana; sin cabecera, el primer evento con seudónimo válido; seudónimo inválido no fija el del lote; otro seudónimo válido → `SeudonimoInconsistente`; sin `eventoId` se evalúa antes (`EsquemaInvalido`) — `InT/Application/SeudonimoDelLoteTests.cs` · (FR-024; D2, R-010)

### Implementación

- [x] T008 [P] `EstadoRecepcion` y `HoraDeDeteccion` (sin tipos de Anomalías) — `In/Domain/` · (D4)
- [x] T037 [P] `LoteEntrante`, `LectorEvento`, `SeudonimoDelLote`, `LoteAceptado`, `ResultadoLote` + `Rechazo(Id?, Indice, Motivo)`, `LoteRecibido(Guid?)`, `EventoPendiente` — `In/Application/Recepcion/`, `In/Application/Procesamiento/` · (FR-002, FR-006, FR-023, FR-024; D4)
- [x] T009 [P] `LoteDto` (sin `loteId`), `RespuestaLoteDto`, `RechazoDto` (`id` nullable, `indice`) con XML y `<example>`; solo usan Application — `In/Adapters/Dtos/` · (FR-006, FR-025, Constitución IX; D4, D5)

**Checkpoint**: `KillaUru.Ingesta.Tests` en verde; cobertura del dominio ≥ 90 %.

---

## Phase 3: User Story 1 — Enviar un lote y saber qué pasó con cada evento (P1) 🎯 MVP

### Pruebas

- [x] T010 [P] [US1] `RecibirLoteEventosUseCaseTests` (dobles de `IAnomaliasService`, `IRecepcionEventos`, `IColaLotes`): vacío/51 → `Invalido`; sin capacidad → `Saturado` sin insertar; una sola `recibidoUtc` y un `loteId` UUIDv7 generado por el servidor; evento sin `eventoId` → `Rechazo(null, indice, EsquemaInvalido)`; `SeudonimoInconsistente`; listas disjuntas; métricas de lote y de rechazo por motivo — `InT/Application/RecibirLoteEventosUseCaseTests.cs` · (FR-003…FR-010, FR-023…FR-025)
- [x] T011 [US1] `RecepcionEventosPostgresTests` (Testcontainers): un solo `INSERT`; devuelve solo los nuevos; reinsertar = 0 nuevos — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/RecepcionEventosPostgresTests.cs` · (FR-005) — **Hecho 2026-11-29**: 6 casos con el adaptador real (un solo INSERT contado con un interceptor de EF; devuelve solo los nuevos y no toca los viejos; reinsertar = 0; lote vacío no va a la base; seudónimo fuera del `payload`); 4 mutaciones detectadas
- [x] T012 [US1] `RecepcionApiTests` (`WebApplicationFactory`): escenarios 1–12 y 17–21 del quickstart — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/RecepcionApiTests.cs` · (SC-004, FR-001, FR-007, FR-023…FR-025) — **17/17 aprobados (2026-11-21)** con PostgreSQL real. Por el límite de 200 líneas (constitución VIII, sin `partial`) se reparte en un archivo por bloque en la misma carpeta: `RecepcionApiTests.cs` (#1, #3, #4, #21: recepción e idempotencia) ✅, `RecepcionRechazosApiTests.cs` (#2, #5, #6, #17: rechazo por evento) ✅, `RecepcionLimitesApiTests.cs` (#7, #8 con Kestrel real, #12) ✅ y `RecepcionSeguridadApiTests.cs` (#9, #10, #11, #18, #19, #20) ✅

### Implementación

- [x] T013 [US1] Puertos `IRecepcionEventos` e `IColaLotes` — `In/Application/Puertos/`
- [x] T014 [US1] `IngestaDbContext`, `EventoRecibidoConfig` y `RecepcionEventosPostgres` (SQL de `diseño-interno` §6.4) — `In/Infrastructure/` · (FR-005)
- [x] T015 [US1] `RecibirLoteEventosUseCase` (esqueleto de `enfoque` §6: `loteId` UUIDv7, `recibidoUtc`, orden de R-010) — `In/Application/Recepcion/` · (FR-004…FR-010, FR-023…FR-025)
- [x] T016 [US1] `SyncController` (sin tipos de Domain): `[RequestSizeLimit]`, 403 al administrador (`01-actores.md` §4), `con_sesion` = `ConductorRegistrado` y *claim* `verificado = true`, cabecera `X-KillaUru-Seudonimo` → `LoteEntrante`, mapeo de `ResultadoLote` a 200/400/503 con `Retry-After` — `In/Adapters/SyncController.cs` · (FR-001, FR-007; R-004, R-006, R-013; D4, D8)
- [x] T017 [US1] `ColaLotesChannel` (acotado, `HayCapacidad`, `TryEscribir`, `LeerAsync`) — `In/Infrastructure/ColaLotesChannel.cs` · (FR-011)
- [x] T018 [US1] `AddIngestaModule` (recepción) — `In/IngestaModule.cs`

**Checkpoint**: la app puede enviar lotes y recibir el resultado por evento.

---

## Phase 4: User Story 3 — Procesar en segundo plano sin saturarse (P1)

### Pruebas

- [x] T019 [P] [US3] `ProcesarLoteUseCaseTests` (dobles): orden por `detectado_utc`; contexto con `ConSesion`, conteo y `RecibidoUtc`; marca `Procesado` ante `Procesado` y `YaProcesado`, `Descartado` con motivo; `RegistrarRetrasoCola(ahora − recibido)` al marcar; excepción → no marca, sin métrica, y sigue con el siguiente — `InT/Application/ProcesarLoteUseCaseTests.cs` · (FR-012…FR-014, FR-026; R-005, R-015)
- [x] T020 [US3] `PendientesRepositorioTests` (Testcontainers): `RecibidosDelLoteAsync` usa `ix_recibido_lote` (también con `lote_id IS NULL`); `ContarEnLaHoraAsync` con límites de la hora; `MarcarLoteAsync` (DT-01); `BarridoPendientesPostgres` — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/PendientesRepositorioTests.cs` · (FR-013, FR-016; R-007, R-011) — **Hecho 2026-11-29**: `PendientesRepositorioTests` (5) y `BarridoPendientesTests` (3). El uso de `ix_recibido_lote` se comprueba con `EXPLAIN` de la MISMA consulta que manda EF y `enable_seqscan = off`; `MarcarLoteAsync` ya estaba en `MarcarLoteRepositorioTests`; el más antiguo pendiente queda para la salud (T032). 7 mutaciones detectadas; integración completa 296 (293 + 3 omitidas). Las pruebas de 005 ahora borran sus filas: una Recibido olvidada envejece y pone en 503 `/health/ready`

### Implementación

- [x] T021 [US3] Puertos `IPendientesRepositorio` e `IBarridoPendientes`; `PendientesRepositorio` y `BarridoPendientesPostgres` (partidos para no pasar de 200 líneas) — `In/Application/Puertos/`, `In/Infrastructure/` · (FR-013, FR-016; T-ARQ08)
- [x] T022 [US3] `ArmadorContexto` y `ProcesarLoteUseCase` (con `RegistrarRetrasoCola`) — `In/Application/Procesamiento/` · (FR-012…FR-015, FR-026; D11)
- [x] T023 [US3] `ProcesadorEventosBackgroundService` (N = `Trabajadores` o núcleos; un *scope* por lote) — `In/Infrastructure/ProcesadorEventosBackgroundService.cs` · (FR-012)
- [x] T024 [US3] `ProcesamientoTests` de punta a punta con Anomalías real: lote → filas `Procesado`/`Descartado` y anomalías creadas — `tests/KillaUru.Integracion.Tests/specs/004-modulo-anomalias/integracion/ProcesamientoTests.cs` · (FR-013, FR-014) — **Hecho 2026-11-29** en `ProcesamientoDesdeIngestaTests.cs` (misma carpeta; `ProcesamientoTests` prueba Anomalías por sí solo): por la API real, 3 eventos del mismo punto → Procesado y UNA anomalía con 3 reportes; uno a ~1 300 km/h pasa la recepción y Anomalías lo descarta (`Descartado`, motivo 7, sin reporte); reenviar el lote → todo duplicado y sin reportes nuevos. 4 mutaciones detectadas; integración 298 (295 + 3 omitidas)

## Phase 5: User Story 2 — Ningún evento aceptado se pierde (P1)

- [x] T025 [P] [US2] `BarrerPendientesUseCaseTests`: al arrancar encola todo; después, solo lo de más de 60 s; filas sin `lote_id` → aviso `LoteRecibido(null)`; respeta la capacidad (lotes de 100 ids) — `InT/Application/BarrerPendientesUseCaseTests.cs` · (FR-016; R-011)
- [x] T026 [US2] `BarrerPendientesUseCase` y `BarredorBackgroundService` (al arrancar + `PeriodicTimer` de 60 s sobre `TimeProvider`) — `In/Application/Procesamiento/`, `In/Infrastructure/BarredorBackgroundService.cs` · (FR-016)
- [x] T027 [US2] `ReinicioTests` (EQ-09): aceptar 500 eventos, detener el *host* a mitad del procesamiento, arrancar otro y verificar conciliación exacta y 0 duplicados en ≤ 2 min — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/ReinicioTests.cs` · (SC-003, RNF-06) — **Hecho 2026-11-29**: un host sin trabajador acepta 500 y «cae» tras entregar 25 eventos de un lote a Anomalías sin marcarlos (el estado exacto de una caída a mitad de lote, sin depender del azar); otro host los termina todos antes del primer barrido periódico (60 s): Procesado ⇔ con reporte, los 25 ya entregados quedan Procesado y sin duplicar. 3 mutaciones detectadas (sin barrido al arrancar, barredor vacío, «ya procesado» marcado Descartado); la primera versión (detener el host de verdad) dejaba sobrevivir dos y se reemplazó. **Hallazgo sin corregir:** `BarrerPendientesUseCase` no usa `anteriorA`: el barrido periódico vuelve a encolar también los lotes recién llegados

## Phase 6: User Story 4 — Privacidad y retención (P1)

- [x] T028 [P] [US4] Puerto `IPurgasRecepcion` y `PurgasRecepcionPostgres` (SQL de `data-model.md` §3: la de 72 h pone `seudonimo`, `lote_id` en `NULL` y `recibido_utc = date_trunc('hour', recibido_utc)` en una sola sentencia con `ix_recibido_purga`; la de 30 días solo estados 1 y 2; lotes de 5 000) — `In/Application/Puertos/`, `In/Infrastructure/PurgasRecepcionPostgres.cs` · (FR-017, FR-018; D3, R-008)
- [x] T029 [US4] `PurgarSeudonimosRecepcionUseCase` y `PurgarRecepcionUseCase` (métrica `purga-seudonimos-recepcion` / `purga-recepcion`) + `TareaPurgaSeudonimosRecepcion` (al arrancar y cada hora en :10) y `TareaPurgaRecepcion` (al arrancar y 03:00 hora local), ambas con `ProgramaReloj` — `In/Application/Tareas/`, `In/Infrastructure/Tareas/` · (FR-017, FR-018, FR-020; T-OPS05)
- [x] T039 [P] [US4] `TareasPorRelojTests` (`FakeTimeProvider`): corren al arrancar; la horaria dispara en el minuto :10 y la diaria a las 03:00 hora local, también tras reinicios seguidos — `InT/Infrastructure/TareasPorRelojTests.cs` · (FR-017, FR-018, FR-020; T-OPS05)
- [x] T030 [US4] `PurgasTests`: escenarios 15 y 16 (seudónimo y `lote_id` en `NULL`, hora redondeada; filas `Recibido` > 30 días se conservan); `payload` sin seudónimo; esquema sin cuentas, correos ni tokens — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/PurgasTests.cs` · (SC-005, FR-017…FR-019) — **Hecho 2026-11-29**: con los casos de uso y el adaptador reales y reloj falso; filas y reloj en 2020 para no tocar filas de otras pruebas (la purga recorre toda la tabla). #15: seudónimo y lote NULL, hora 10:37 → 10:00, el límite de 71 h exacto se conserva y una de 71,5 h entra por la anticipación; #16: Procesado y Descartado borradas, Recibido y la del límite exacto se conservan; el esquema `ingesta` tiene exactamente sus 9 columnas. 6 mutaciones detectadas

## Phase 7: User Story 5 — Salud de la cola (P2)

- [x] T031 [US5] `ChequeoColaIngesta` (caché de 5 s) y `ObservarCola` (tamaño del `Channel` + antigüedad) — `In/Infrastructure/ChequeoColaIngesta.cs`, `In/Infrastructure/ColaLotesChannel.cs` · (FR-021, FR-022; R-009)
- [x] T032 [US5] `SaludIngestaTests`: escenario 14; con la cola al día `/health/ready` = 200 — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/SaludIngestaTests.cs` · (FR-021) — **Hecho 2026-11-29**: fila Recibido nueva y RELOJ del servidor adelantado (no una fila vieja, que dañaría la salud de otras pruebas), sin trabajador ni barredor: 6 min → 503 «Unhealthy»; 4 min → 200 «Healthy». 3 mutaciones detectadas; la 4.ª (reloj del sistema) no compila por el analizador de APIs prohibidas. `MarcarLoteRepositorioTests` ahora borra sus filas (dejaba Recibido que a los 5 min ponían en 503 `/health/ready`). Integración 304 (301 + 3 omitidas)
- [ ] T040 [US5] Alerta de Grafana «pendiente más viejo de Ingesta > 72 h» (riesgo de R-008 frente a RNF-25) y paso de reproceso manual, en el runbook de monitoreo de 001 — `deploy/runbooks/monitoreo.md` · (FR-018, FR-022; SEG-05)

## Phase 8: Polish

- [x] T033 [P] `README.md` del módulo (flujo, contrato del lote con `indice` y `SeudonimoInconsistente`, parámetros, horario de tareas, conciliación) — `In/README.md` · (RNF-19)
- [x] T034 Prueba de contrato con `contracts/ingesta.openapi.yaml` en verde — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/contratos/ContratoIngestaTests.cs` (4 casos); el OpenAPI se completa en `Adapters/Documentacion/EsquemasIngesta.cs` · (FR-001, FR-006)
- [ ] T035 Medir SC-001 y SC-002 con los scripts de 001 (`tests/carga/carga-combinada.k6.js`, `picos.k6.js`, `estres.k6.js`, `resistencia.k6.js`, `caos.sh`), fuera de la VM contra el entorno de pruebas, con `killauru.ingesta.retraso_cola_s`; Ingesta no tiene script propio · (RNF-02, RNF-03, RNF-23, FR-026; D11)
- [ ] T036 Marcar `checklists/trazabilidad.md` (los pendientes de `research.md` ya están confirmados por el autor)

## Deuda técnica detectada con k6 (2026-11-22)

- [x] T041 Procesamiento al menos tan rápido como la llegada en el pico de RNF-03 (~250 eventos/s; retraso de cola p95 ≤ 30 s, RNF-23). Primero medir el historial de 15 días por evento (`ProcesarReporteUseCase.cs:58`) y el commit aparte de `MarcarAsync` (`ProcesarLoteUseCase.cs:36`); el cambio a una transacción por lote necesita ADR. Detalle y evidencia en `docs/seguimiento/deuda-tecnica.md` DT-01 · (RNF-23; relacionada con 004/T053) _(implementado 2026-11-24: Fix A `MarcarLoteAsync` 1 commit WAL/lote + Fix B proyección slim 5 campos; 1182 pruebas, 9 nuevas unidad Ingesta)_

- [x] T042 Marcar el lote con UNA instrucción (`UPDATE … FROM unnest(@ids, @estados, @motivos)`) en vez de un `UPDATE` por evento (etapa 1 de escala, F4, 2026-11-28). Solo escribe `estado` y `motivo`; los datos del sensor no se tocan y las reglas (confidence ≥ 0,75, vía, velocidad…) siguen decidiendo antes. Primero se fijó el contrato con PostgreSQL real (5 casos, en verde con el código anterior y con el nuevo; 4 mutaciones detectadas) — `tests/KillaUru.Integracion.Tests/specs/005-modulo-ingesta/integracion/MarcarLoteRepositorioTests.cs`. Medido con 1 núcleo: 113 → 117 eventos/s (mejora pequeña: el costo mayor es el commit por evento de Anomalías, F3) · (FR-013, FR-014, R-015; DT-01)

## Dependencies & Execution Order

Phase 1 → Phase 2 → US1 → US3 → US2 → (US4, US5 en paralelo) → Polish. US1 y US3 pueden avanzar con dobles de `IAnomaliasService` antes de que 004 termine su US2; T024, T027 y T035 necesitan Anomalías real; T035 necesita los scripts de carga de 001.
