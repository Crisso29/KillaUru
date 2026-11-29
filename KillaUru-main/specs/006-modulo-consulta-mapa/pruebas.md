# Pruebas 006 — Consulta de mapa

> Enlaces y organización revisados (2026-11-21): [estado y pendientes de cierre](cierre.md). Los requisitos y planes no equivalen a evidencia de implementación o despliegue.

Filtros, celdas, cambios y alcance según rol.

[Guía común](../../docs/guias/pruebas.md) · [Requisitos](spec.md) · [Tareas](tasks.md)

## Dónde buscar

| Alcance | Ubicación |
|---|---|
| Reglas y casos de uso | [KillaUru.Mapa.Tests](../../backend/tests/KillaUru.Mapa.Tests/) |
| Arquitectura y legibilidad | [Suite compartida](../../backend/tests/KillaUru.Arquitectura.Tests/) |
| Integración por spec | [Carpetas por propósito](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/) |
| Contrato HTTP | [Contratos](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/contratos/) |
| Carga y resiliencia | [Escenarios k6 compartidos](../../backend/tests/carga/README.md) |
| Polígono del tramo demo (T002) | [test_construir_tramo_demo.py](../../backend/db/datos/test_construir_tramo_demo.py): km 268 interpolado, ≤ 120 vértices, antihorario, toda la vía dentro, km 258 fuera, `appsettings.json` y `tramo_demo.geojson` iguales a lo generado |
| E2E entre módulos | [Recorrido compartido, pendiente](../../backend/tests/KillaUru.Integracion.Tests/sistema/e2e/FlujoPuntaAPuntaTests.cs) |

## Cómo ejecutar

Desde `KillaUru-main/backend/`:

```powershell
dotnet build KillaUru.sln
dotnet test --project tests/KillaUru.Mapa.Tests --no-build
dotnet test --project tests/KillaUru.Arquitectura.Tests --no-build
dotnet test --project tests/KillaUru.Integracion.Tests --no-build -- --filter-class "*ContratoMapaTests"
```

El polígono demo (requiere `pip install shapely`):

```powershell
python -m unittest discover -s db/datos -p "test_*.py"
```

La última línea requiere Docker Desktop encendido (Testcontainers levanta PostgreSQL).
Las pruebas con dobles no certifican PostgreSQL real. El rendimiento local no acredita carga.

## Estado y límites

Contrato HTTP (T029): 5/5 aprobados el 2026-11-21. Comprueba `operationId`, los códigos
(200, 304, 400, 401, 403, 429), el 200 en `application/geo+json`, los esquemas `ColeccionAnomalias`,
`AnomaliaFeature` y `BajaFeature`, y el tipo de cada parámetro de consulta.
Compara el OpenAPI **publicado** con el contrato; no consulta anomalías reales.
Al escribirla se halló que `?severidad=4,5` respondía 400; se corrigió y lo cubre `ParametrosMapaDtoTests` (8 casos).
Siguen pendientes las pruebas HTTP de recorte, ETag, filtros y cambios (T018, T019, T021, T024, T027).
Las pruebas de otros módulos y el código implementado no sustituyen esa evidencia.
Rendimiento (T034, 2026-11-28): `KillaUru.Mapa.Tests` 64/64 y arquitectura 509/509; tres mutaciones
(registrar `ClasificacionDemo` como Scoped, no reutilizar el cuerpo y quitar el tope de memoria) detectadas.
Mapa en frío (T035, 2026-11-28): `KillaUru.Mapa.Tests` 72/72, arquitectura 509/509 e integración del mapa 11/11;
cuatro mutaciones (una consulta por celda, sin control de versión, anónimo sin filtro y no guardar celdas vacías) detectadas.
El E2E compartido conserva dos casos omitidos con pasos sin implementar.
La ejecución de k6 y las validaciones operacionales requieren evidencia del entorno de pruebas.
Consulta [la revisión actual](../../docs/seguimiento/estado-implementacion.md) antes de cerrar tareas.

## Al añadir un caso

Citar `006/FR-...`, nombrar escenario y resultado, y separar Arrange / Act / Assert.
Asignar un propietario; enlazar desde otras specs cuando el flujo sea compartido.
Registrar comando, fecha, commit, entorno, resultado y omitidos.

## Inventario de archivos de prueba

Abre una categoría para ir al archivo exacto. Se listan archivos con pruebas, no
helpers ni resultados de ejecución. Los comandos anteriores indican cómo ejecutarlos.
Las suites de arquitectura, carga y E2E compartidas se detallan en [pruebas de plataforma](../001-plataforma-backend/pruebas.md#inventario-de-archivos-de-prueba).

<details>
<summary>Casos de uso y serialización (6 archivos)</summary>

- [ClasificacionDemoTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/ClasificacionDemoTests.cs) — la clasificación demo se calcula una vez por corredor y se registra como singleton (T034, 2026-11-28)
- [ConsultarCambiosUseCaseTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/ConsultarCambiosUseCaseTests.cs)
- [ConsultarFiltradoUseCaseTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/ConsultarFiltradoUseCaseTests.cs)
- [CalculadorETagTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/CalculadorETagTests.cs) — mismo ETag sin cambios; distinto si cambia una celda, el arranque, el alcance o las celdas (T009)
- [ConsultarPorCeldasUseCaseTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/ConsultarPorCeldasUseCaseTests.cs) — incluye el cuerpo reutilizado por ETag y rearmado al cambiar la versión (T034)
- [SerializadorGeoJsonTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Application/SerializadorGeoJsonTests.cs) — el GeoJSON armado por celdas es válido (2+ anomalías por celda, 2026-11-23); los 7 campos, `venceUtc` null en estados finales, `estado` solo si se pide, bajas y colecciones vacías (T010)

</details>

<details>
<summary>Adaptadores sin host (5 archivos)</summary>

- [FuenteCeldasCacheadaTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Infrastructure/FuenteCeldasCacheadaTests.cs) — celdas que faltan en una sola consulta, orden, recorte anónimo y versión cambiada a mitad de lectura (T035, 2026-11-28; escenario en `EscenarioFuenteCeldas.cs`)
- [FuenteCeldasAnomaliasTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Infrastructure/FuenteCeldasAnomaliasTests.cs) — recorte del anónimo: celdas `Fuera` ni se piden a la base; en el borde, punto por punto (T019)
- [MetricasMapaTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Infrastructure/MetricasMapaTests.cs) — `killauru.mapa.cache` solo con `acierto`, `fallo` y `no_modificado` (T033)
- [RespuestasMapaEnMemoriaTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Infrastructure/RespuestasMapaEnMemoriaTests.cs) — cuerpo reutilizado por ETag y tope de memoria (T034, 2026-11-28); pedidos simultáneos del mismo ETag lo arman una vez (T018)

- [ParametrosMapaDtoTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Adapters/ParametrosMapaDtoTests.cs)

</details>

<details>
<summary>Integración HTTP (6 archivos)</summary>

- [RecorteRolApiTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/RecorteRolApiTests.cs) — T021: el anónimo solo ve el demo; el conductor todo el corredor; caché por rol (escenarios 1 y 2)
- [FiltrosApiTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/FiltrosApiTests.cs) — T024: filtros del administrador y del conductor; `estado` solo para el administrador (escenarios 5–8 y 13)
- [ErroresMapaApiTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/ErroresMapaApiTests.cs) — los errores del mapa son `problem+json`, no GeoJSON (2026-11-23)
- [MapaRolesSemillaTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/MapaRolesSemillaTests.cs) — T003: la semilla `mapa-roles.sql` sobre la vía y el demo reales; anónimo, conductor y administrador ven cada uno lo suyo
- [CacheEtagApiTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/CacheEtagApiTests.cs) — T018: 304 sin ir a la base, cambio → huella nueva, 300 pedidos en frío → 1 consulta, reinicio sin 304 falso (escenarios 3, 4, 11 y 12; contador en `soporte/LecturaContada.cs`)
- [CambiosApiTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/integracion/CambiosApiTests.cs) — T027: bajas `{id, eliminada}` por rol (al anónimo solo las del demo), estrictamente después de T, y 400 con `updatedSince` mal combinado (escenarios 9 y 10)

</details>

<details>
<summary>Contratos HTTP (1 archivo)</summary>

- [ContratoMapaTests.cs](../../backend/tests/KillaUru.Integracion.Tests/specs/006-modulo-consulta-mapa/contratos/ContratoMapaTests.cs)

</details>

<details>
<summary>Reglas de dominio (3 archivos)</summary>

- [BboxTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Domain/BboxTests.cs)
- [PoliticaAlcanceTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Domain/PoliticaAlcanceTests.cs)
- [ZonaDemoTests.cs](../../backend/tests/KillaUru.Mapa.Tests/Domain/ZonaDemoTests.cs)

</details>
