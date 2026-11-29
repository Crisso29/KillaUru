# Etapa 1 de escala: mapa y procesamiento · local · 2026-11-28

> Evidencia de rendimiento (RNF-01, RNF-23; AC-06). [Evidencias](../../README.md) · [Estado del proyecto](../../../estado-implementacion.md) · [Pruebas de carga](../../../../../backend/tests/carga/README.md)

| Campo | Valor |
|---|---|
| Objetivo | Saber cuánto aguanta la VM real y optimizar sin cambiar la arquitectura (etapa 1 de 3) |
| VM real | Oracle A1 de **1 OCPU / 6 GB** (R-04 actualizado este día: Oracle redujo su capa gratuita en 2026) |
| Entorno | `killauru-local`: API y PostgreSQL fijadas al **mismo núcleo** (`cpuset`), 2 GB cada una, `shared_buffers=512MB`. Antes de este día tenía 1,25 + 0,75 CPU (2 núcleos) |
| Datos | Base con lo acumulado por corridas anteriores (~166 000 reportes, 3 648 anomalías activas, 848 en el tramo demo) |
| Máquina | PC del autor, k6 v2.0.0-rc1 en la **misma máquina**: los números sirven para comparar antes y después, no como medida de producción |
| Scripts | `backend/tests/carga/mapa-solo.k6.js` (mapa) y `progresiva-2000.k6.js` con `ESCALONES=600 SUBIDA_S=10 MANTENER_S=30` (ráfaga de lotes) |

## Qué se encontró

1. **El mapa era el que tumbaba la API.** Cada consulta anónima arma un GeoJSON de ~300 KB. Con 600 usuarios
   (ráfaga de 1 200 en 2 núcleos, [`rafaga-1200-dos-nucleos-antes.txt`](rafaga-1200-dos-nucleos-antes.txt)) se descargaron
   1,4 GB en 2 minutos, el mapa llegó a p95 6,45 s y arrastró a los lotes (p95 3,7 s).
2. **Causa principal: `CorredorMapa` se creaba en cada petición** y volvía a clasificar miles de celdas contra el
   polígono demo (~5 ms de CPU por consulta), aunque su comentario decía «una vez». Arreglo: 006/T034.
3. **El procesamiento esperaba al disco en cada reporte** y marcaba el lote con 50 instrucciones. Arreglos: 005/T042 y 004/T060.
4. **El compose de producción no cabía en la VM real** (pedía 4,5 CPU y 13,75 GB). Arreglo y prueba: `RecursosVmProduccionTests`.

## Mapa (`mapa-solo.k6.js`, 50 usuarios sin pausa, 30 s)

| Caso | Al empezar (2 núcleos) | Con T034 (2 núcleos) | Con T034 (1 núcleo) |
|---|---:|---:|---:|
| Respuesta completa | 115 consultas/s, p95 583 ms | 236 consultas/s, p95 300 ms | **374 consultas/s, p95 217 ms** |
| `304` (el mapa no cambió) | 208 consultas/s, p95 376 ms | 1 186–1 863 consultas/s | **1 051 consultas/s, p95 93 ms** |

Con un núcleo rinde más que con 1,25. No se midió la causa; la hipótesis es que .NET usa un recolector de memoria
más liviano con un solo núcleo. La variación del `304` entre corridas se debe a que k6 comparte la máquina.

## Procesamiento (ráfaga de lotes, luego se mide el vaciado de la cola durante ~60 s)

| Momento | Eventos procesados por segundo | Archivo de k6 |
|---|---:|---|
| Inicio, 1 núcleo | 113 | [`rafaga-600-un-nucleo-inicio.txt`](rafaga-600-un-nucleo-inicio.txt) |
| + marcar el lote con una instrucción (005/T042) | 117 (dentro del ruido) | [`rafaga-600-un-nucleo-T042.txt`](rafaga-600-un-nucleo-T042.txt) |
| + confirmar cada reporte sin esperar al disco (004/T060) | **166** | [`rafaga-600-un-nucleo-T060.txt`](rafaga-600-un-nucleo-T060.txt) |

En las tres ráfagas: 0 errores 5xx y 0 respuestas 503. El vaciado se midió contando
`ingesta.evento_recibido` con `estado = 0` cada ~10 s.

## Lectura

- 10 000 conductores reales generan unos **44 eventos/s** (16 por hora cada uno, diseño §3.6): la VM de 1 núcleo
  procesa hoy casi 4 veces eso. Las ráfagas al recuperar señal se absorben con la cola y el 503 con `Retry-After` (DA-05).
- **Pendiente** en la etapa 1: un k6 que imite a la app (reintentos, `ETag`, velocidad creíble) y repetir en una
  VM A1 temporal con k6 fuera de ella (R-11).

## Picos con el celular realista (001/T088)

600 celulares recuperan la señal en el mismo minuto (esperan 0…60 s) y suben sus lotes como la app.
Desde una base vacía de pendientes, 1 núcleo:

| Caso | Eventos | Lotes 200 | 503 con `Retry-After` | Otros 5xx | Lote p95 | Descartados por velocidad | Archivo |
|---|---:|---:|---:|---:|---:|---:|---|
| Viaje típico (`LOTES=2`, ~6 h a ~16 por hora) | 60 000 | 1 200 (100 %) | 0 | 0 | 252 ms | 0 | [`picos-600x2-celular-realista.txt`](picos-600x2-celular-realista.txt) |
| Peor caso (`LOTES=10`, una semana sin señal) | 300 000 | 1 712 en 5 min | 4 723 | 0 | — | 0 | [`picos-600x10-celular-realista.txt`](picos-600x10-celular-realista.txt) |

Lectura:

- **Viaje típico: pasa** todos los umbrales (0 errores, 0 429, lote p95 < 300 ms). Los 60 000 eventos llegan en
  1 minuto (~1 000 por segundo) y el procesamiento (~170 por segundo) termina ~4 min después: la cola los absorbe.
- **Peor caso: la defensa funciona** (DA-05): con la cola llena, el servidor responde 503 con `Retry-After: 30`, los
  celulares esperan 30–37,5 s y reenvían el mismo lote; ningún 500 y nada perdido. En 5 min entró el 29 %;
  absorber 300 000 eventos con 1 núcleo toma ~30 min (DT-06). Por eso este caso **no pasa** el umbral de
  `http_req_failed < 1 %`: es un hallazgo de capacidad, no se relajó el umbral.
- En ambos casos, **0 eventos descartados** por `VelocidadImposible` (antes, ~1 % con el recorrido de vértices sueltos).

## Mapa en frío (006/T035)

Con la caché vacía, cada petición hacía una consulta por celda del corredor. Ahora lo que falta se lee en una.
Medido reiniciando la API antes de cada caso (`docker restart`, misma base):

| Caso | Antes | Con T035 |
|---|---:|---:|
| Primera consulta del mapa tras reiniciar | 0,68–0,76 s | 0,45–0,54 s |
| La misma, con la app ya caliente (otra petición antes) | no medido | **0,02 s** |
| 50 consultas a la vez tras reiniciar (peor caso) | 1,26 s | 1,06–1,34 s |
| `mapa-solo.k6.js` (caché caliente, 1 núcleo) | 374 consultas/s, p95 217 ms | 486 consultas/s, p95 154 ms (*) |

(*) Con la caché caliente T035 no cambia el camino: la diferencia es variación entre corridas (k6 en la misma máquina).

Lectura: lo que queda del primer segundo es el **arranque de .NET y EF** (compilar código y armar el modelo la
primera vez), no el mapa; pasa una vez por reinicio. Las 50 a la vez arman el mismo mapa cada una; juntarlas en una
sola o precalentar al arrancar quedan como opciones si el despliegue con usuarios conectados lo pide.
