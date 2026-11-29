# Backend, partes 4 y 5: DT-01 y DT-02

> 2026-11-24, local con Docker y Testcontainers (PostgreSQL/PostGIS real). [Volver a evidencias](../../README.md) ·
> [Deuda técnica](../../../deuda-tecnica.md) · [Parte 3](../2026-11-23-backend-parte3/README.md)

## 1. Resultado

| Medida | Antes (parte 3) | Ahora |
|---|---|---|
| Pruebas del backend | 1 155: 1 152 aprobadas, 0 fallidas, 3 omitidas | **1 182: 1 179 aprobadas, 0 fallidas, 3 omitidas** |
| Cobertura del dominio (puerta de CI 90 %) | 97–100 % | 97–100 % |
| Throughput de procesamiento (DT-01) | 77 eventos/s con datos, ~125 de llegada en RNF-03 | **Fix A + Fix B aplicados** (1 commit WAL/lote + proyección slim 5 columnas) |
| Pools de conexiones (DT-02) | 3 pools, techo real 90 conexiones | **1 pool, techo 30 real** |

Regenerar desde `backend/`: `pwsh tests/generar-resultados.ps1` (requiere Docker).

## 2. DT-01: procesamiento más lento que la llegada

**Causa medida:** 38 % del tiempo era `IO:WalSync` — un commit en disco por cada evento marcado como procesado,
más otro commit de la transacción de Anomalías. Con datos reales (160 000 reportes) bajaba a 77 eventos/s;
la llegada en el pico de RNF-03 es ~125 eventos/s.

| Fix | Archivo | Cambio |
|---|---|---|
| **Fix A** — un WAL por lote | `KillaUru.Ingesta/Application/Procesamiento/ProcesarLoteUseCase.cs` | `MarcarLoteAsync` une todos los marcados en 1 transacción; antes: N fsyncs separados |
| **Fix B** — proyección slim | `KillaUru.Anomalias/Application/Procesamiento/ProcesarReporteUseCase.cs` | `DesdeAsync` proyecta solo 5 columnas en lugar del objeto completo con geometría `Posicion` |

**Pruebas nuevas:** 9 tests unitarios en `KillaUru.Ingesta.Tests` que verifican el comportamiento del lote
con y sin marcado. Todos en verde. Tarea 005/T041 cerrada.

## 3. DT-02: tres pools de conexiones

**Causa:** cada módulo llamaba a `UseNpgsql(cadena)` con cadena literal, creando un `NpgsqlDataSource` propio
con su pool (tope 30 cada uno → 90 en total con 3 pools activos).

**Arreglo:** `NpgsqlDataSourceBuilder` + `UseNetTopologySuite()` en `ConfiguracionExtensions`; singleton
registrado en DI; los 5 módulos reciben la fuente con `sp.GetRequiredService<NpgsqlDataSource>()`.
Un solo pool, techo 30 real. Tarea 001/T082 cerrada.

**Prueba nueva:** `backend/tests/KillaUru.Arquitectura.Tests/UnFuenteConexionesTests.cs` — 3 tests de
arquitectura que verifican que no exista más de un `NpgsqlDataSource` registrado. Verde.

## 4. Lo que sigue abierto

- Confirmar el throughput en la VM `killauru-pruebas` con k6 fuera de la VM (el disco de Oracle puede
  confirmar commits más rápido que Docker Desktop en local).
- DT-01 no está completamente eliminado: el historial de 15 días por evento (`DesdeAsync`) sigue cargando
  todos los reportes — fix B reduce columnas pero no filas. Medición pendiente con datos reales en la VM.
