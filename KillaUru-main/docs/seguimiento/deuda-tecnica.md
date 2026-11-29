# Deuda técnica conocida

> Seguimiento actual. [Volver al índice de documentación](../README.md) · [Estado del proyecto](estado-implementacion.md) · [Evidencias](evidencias/README.md)

Problemas **ya demostrados** que hoy no bloquean, pero lo harán cuando crezca el uso. Cada uno indica dónde está
en el código, con qué evidencia se detectó, cómo arreglarlo, qué tarea lo sigue y **qué señal avisa** de que llegó el momento.
Al arreglar uno: cerrar su tarea, mover la fila a «Resueltos» con la fecha y enlazar la evidencia nueva.

| ID | Problema | Prioridad | Tarea | Señal de que ya es un problema |
|---|---|---|---|---|
| DT-01 | ~~El procesamiento es más lento que la llegada en el pico de RNF-03~~ **RESUELTO 2026-11-24** | ~~🔴 Alta~~ ✅ | 005/T041 (y 004/T053) | — |
| DT-02 | ~~La API tiene 3 pools de conexiones (techo real 90, no 30)~~ **RESUELTO 2026-11-24** | ~~🟠 Media~~ ✅ | 001/T082 | — |
| DT-05 | ~~La app no espera el `Retry-After` ni aplica la escalera de reintentos al subir lotes~~ **RESUELTO 2026-11-28** | ~~🔴 Alta~~ ✅ | 008/T131 | — |
| DT-06 | Con 1 núcleo, absorber una ráfaga de 300 000 eventos toma ~30 min | 🟡 Baja | Etapa 2 de escala | 503 de Ingesta (`Retry-After`) fuera de un simulacro, o cola con pendientes de más de 5 min |

## DT-01 · Procesamiento más lento que la llegada (RNF-23)

- **Evidencia:** [carga progresiva](evidencias/carga/2026-11-21-local-progresiva-2000/README.md) y
  [diagnóstico](evidencias/carga/2026-11-22-local-trabajadores-y-pool/README.md). Se procesan 77 eventos/s con
  160 000 reportes en la base y 150 eventos/s con la base vacía. En el pico de RNF-03 llegan ~250 eventos/s.
  004/T053 ya había medido un p95 de 186 ms por evento frente a la meta de 100 ms.
- **Qué NO es:** ni CPU, ni bloqueos entre trabajadores (3 %), ni falta de trabajadores. Con 4 u 8 va **más lento**.
- **Dónde está, por orden de impacto medido:**
  1. **Un commit por evento, y otro aparte para marcarlo.** El 38 % del tiempo se espera al disco (`IO:WalSync`).
     La transacción por evento está en `ProcesarReporteUseCase.cs` (`transaccion.EjecutarAsync`, en el módulo de Anomalías),
     y la marca separada en `backend/src/Modules/KillaUru.Ingesta/Application/Procesamiento/ProcesarLoteUseCase.cs:36` (`MarcarAsync`).
  2. **Historial de 15 días cargado en cada evento.** En `backend/src/Modules/KillaUru.Anomalias/Application/Procesamiento/ProcesarReporteUseCase.cs:58`
     (`reportes.DesdeAsync`). Es la explicación más probable de que el procesamiento se frene al crecer los datos.
     **Sin medir:** primero cronometrar esa consulta con y sin datos.
  3. **Unas 10 idas y vueltas a PostgreSQL por evento**, en serie (contexto, bloqueo, ¿existe?, anterior, más cercana, historial, guardar, marcar).
- **Arreglos propuestos, de menor a mayor impacto en el diseño:**
  1. Medir (2) y, si se confirma, leer solo los agregados que usan las reglas (conteos por día y mediana de severidad) en vez de todas las filas.
  2. Unir `MarcarAsync` a la transacción de Anomalías o marcar el lote entero de una vez: un commit menos por evento.
  3. Procesar varios eventos de un lote en una sola transacción. **Toca decisiones** de la spec 004: Anomalías es dueña
     de su transacción por evento, con idempotencia por `eventoId` y bloqueo de celdas. Requiere un ADR nuevo antes de programar.
- **Descartado:** subir `Ingesta:Trabajadores`. Un caché tampoco ataca la espera de disco, que es la parte mayor.

## DT-02 · Tres pools de conexiones (diseño §3.7) — RESUELTO 2026-11-24

- **Evidencia original:** con `Maximum Pool Size=30` se midieron 35 conexiones de la API ([diagnóstico](evidencias/carga/2026-11-22-local-trabajadores-y-pool/README.md)).
- **Dónde estaba:** cada uno de estos creaba un pool propio con tope 30:
  - `ConfiguracionExtensions.cs`: `NpgsqlDataSource.Create(cadena)` para los chequeos de salud.
  - `AnomaliasModule.cs`: `UseNpgsql(cadena, n => n.UseNetTopologySuite())`; EF creaba su propio origen de datos.
  - Auditoría, Dashboard, Identidad e Ingesta: `UseNpgsql(cadena)` con cadena literal.
- **Arreglo aplicado:** `NpgsqlDataSourceBuilder` + `UseNetTopologySuite()` en `ConfiguracionExtensions`; singleton registrado en DI; los 5 módulos reciben la fuente con `sp.GetRequiredService<NpgsqlDataSource>()`. Un solo pool, techo 30 real.
- **Protección nueva:** `backend/tests/KillaUru.Arquitectura.Tests/UnFuenteConexionesTests.cs` (3 pruebas, verde).

## DT-05 · La app no aplicaba FR-035 ni FR-036 al subir lotes — RESUELTO 2026-11-28

- **Evidencia:** lectura del código al hacer el k6 realista (2026-11-28). `ClienteLotesHttp` sí lee el `Retry-After`,
  pero `EnviarLoteUseCase` solo devuelve el lote a `PENDING` y **sigue con el siguiente lote** en el mismo ciclo;
  `SincronizacionWorker` responde `Result.success()` y el próximo intento llega con el periódico de 15 min.
  `PoliticaReintento` y `EstadoBackoffDataStore` existen y tienen pruebas, pero **nadie los usa**.
- **Qué pasa hoy:** ante un 503, el celular manda igual los lotes que le quedan (hasta 10), todos con 503, y luego
  espera 15 min en vez de `Retry-After` + 0…25 %. En una ráfaga eso multiplica las peticiones rechazadas.
- **Arreglo aplicado (008/T131):** `DecidirReintento` decide tras cada lote; `SincronizarEventosUseCase` para al
  primero que pide esperar y guarda el paso y el «no antes de»; el worker reprograma con `REPLACE` + `setInitialDelay`.
  Pruebas: `DecidirReintentoTest` y `SincronizarConReintentosTest` (12; 3 mutaciones detectadas).
- **Completado después (008/T071, 2026-11-28):** al volver la red la escalera vuelve a 0 y el envío sale en ≤ 60 s
  (RNF-33); un solo envío a la vez; un evento nuevo encola el envío con `KEEP`.
- **Probado con WorkManager real (008/T062, 2026-11-29):** esa prueba halló que la app no tomaba eventos para enviar (`tomarLote` con seudónimo vacío); corregido.
- **Cómo lo mide k6:** el celular simulado ya hace lo que pide la spec (001/T088); cuando la app lo haga igual, k6 la representa.

## DT-06 · Ráfaga del peor caso con 1 núcleo

- **Evidencia:** [picos con el celular realista](evidencias/carga/2026-11-28-local-etapa1/README.md#picos-con-el-celular-realista-001t088):
  600 celulares × una semana sin señal = 300 000 eventos; entran ~170 por segundo; el resto recibe 503 con `Retry-After`.
- **No es un error:** es la defensa de DA-05; no hubo 500 ni pérdidas. Un viaje típico (2 lotes por celular) pasa.
- **Arreglo si llega a pasar en la realidad:** etapa 2 (varias instancias y trabajador aparte, con ADR) o más núcleos (etapa 3).

## Por confirmar en la VM (`killauru-pruebas`)

Medido solo en local, con k6 en la misma máquina. Repetir antes de cerrar 005/T035, 006/T031 y la fase 10 de 001:
- La velocidad de procesamiento de DT-01, porque el disco de la VM puede confirmar commits más rápido que Docker Desktop.
- Las 29 conexiones TCP cortadas con 2 000 usuarios: se atribuyen al reenvío de puertos de Docker Desktop, sin confirmar.

## Resueltos

| Fecha | Problema | Arreglo | Evidencia |
|---|---|---|---|
| 2026-11-28 | DT-05: la app seguía mandando lotes tras un 503 y no usaba `PoliticaReintento` | Para al primer lote que pide esperar, guarda paso y «no antes de» y reprograma con `setInitialDelay` (008/T131) | [DT-05](#dt-05--la-app-no-aplicaba-fr-035-ni-fr-036-al-subir-lotes--resuelto-2026-11-28) |
| 2026-11-24 | DT-01: procesamiento más lento que la llegada (77 eventos/s vs ~250 eventos/s en pico RNF-03) | **Fix A**: `MarcarLoteAsync` une todos los marcados en 1 transacción WAL por lote (antes: N fsyncs); **Fix B**: `DesdeAsync` proyección slim (5 columnas, sin geometría `Posicion`). 9 tests unitarios nuevos en `KillaUru.Ingesta.Tests`; 005/T041 | specs/005-modulo-ingesta/tasks.md T041 |
| 2026-11-23 | DT-03: carrera del *healthcheck* de PostgreSQL (el migrador salía con `exit 2` al crear la VM) | `pg_isready -h 127.0.0.1` en `docker-compose.yml` y `docker-compose.pruebas.yml` + `ChequeoDeSaludPostgresTests`, que revisa todo compose de `deploy/` (001/T083) | [evidencia](evidencias/pruebas/2026-11-23-backend-parte3/README.md) |
| 2026-11-23 | DT-04: prueba intermitente `ConsolaPrivacidadTests` (`chunkLength`) | La causa no era la escritura (ya tenía candado) sino **leer** el `StringWriter` sin candado mientras el host registraba. `SinkDePrueba` guarda el texto privado y solo se lee con `Capturado`, bajo el mismo candado; `SinkDePruebaTests` lo reproducía 3/3 antes y pasa 5/5 después (001/T084) | [evidencia](evidencias/pruebas/2026-11-23-backend-parte3/README.md) |
| 2026-11-23 | `005/RecepcionApiTests.Lote_de_50…` fallaba de vez en cuando | Ya sondeaba; el tope de 15 s era menor que lo medido (11,3 s en la suite, 17 s con carga, por DT-01). Tope de 60 s y mensaje con los pendientes | [evidencia](evidencias/pruebas/2026-11-23-backend-parte3/README.md) |
| 2026-11-22 | Pool sin tope: 500 por error 53300 bajo ráfaga (§3.7, ARQ-22) | `Maximum Pool Size=30` en las cadenas + `PoolDeConexionesTests` | [diagnóstico](evidencias/carga/2026-11-22-local-trabajadores-y-pool/README.md) |
| 2026-11-21 | Cuerpo de más de 256 KB respondía 500 en Kestrel | `LectorCuerpoLote` con tope configurable | `specs/005-modulo-ingesta/cierre.md` |
| 2026-11-21 | `?severidad=4,5` respondía 400 en el mapa | `ParametrosMapaDto` con listas separadas por comas | `specs/006-modulo-consulta-mapa/cierre.md` |
| 2026-11-21 | Ningún script k6 arrancaba (`comun.js`) | Lectura del corredor como `Feature` | `backend/tests/carga/README.md` |
