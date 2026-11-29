# Capacidad con 1, 2, 3 y 4 núcleos · local · 2026-11-29

> Pedido del autor: ver hasta cuántos celulares aguanta el sistema con más núcleos y si hace falta la etapa 2 para
> 10 000–15 000 usuarios. [Evidencias](../../README.md) · [Etapa 1](../2026-11-28-local-etapa1/README.md) ·
> [Pruebas de carga](../../../../../backend/tests/carga/README.md)

## Respuesta corta

| Núcleos | Procesa como máximo | Celulares manejando a la vez que aguanta | Frente a 1 núcleo |
|---:|---:|---:|---:|
| 1 | ~120 eventos/s | **~25 000** | — |
| 2 | ~155 eventos/s | **~35 000** | +30 % |
| 3 | ~177 eventos/s | **~40 000** | +48 % |
| 4 | ~196 eventos/s | **~45 000** | +63 % |

- **10 000–15 000 celulares a la vez caben con 1 núcleo**, con margen: con 20 000 la cola sigue vacía, el lote
  responde en 36 ms (p95) y el mapa en 19 ms. Contando usuarios por día (cada uno maneja ~10 h), cabe mucho más.
- **Más núcleos rinden cada vez menos:** el doble de núcleos da +30 %, el cuádruple +63 %. El cuello no es solo la CPU.
- **La RAM no es el límite:** API y base juntas nunca pasaron de 1 GB. Los 12, 18 y 24 GB pedidos no cambian nada
  (además Docker en esta PC solo tiene 11,6 GB; se dieron hasta 10 GB).
- **Al pasarse, el sistema no se cae:** 0 errores 5xx en todas las corridas. Responde 503 con `Retry-After` (DA-05)
  y los celulares esperan. Pero **procesa cada vez más lento mientras más cola tiene** (con 4 núcleos, de 196 a
  75 eventos/s): recibir y procesar compiten por la misma CPU en una sola instancia. Eso es lo que resuelve la etapa 2.

## Cómo se midió

| Campo | Valor |
|---|---|
| Script | [`capacidad.k6.js`](../../../../../backend/tests/carga/capacidad.k6.js): N celulares en ruta, 9 escalones de 3 min (10 000 → 150 000) |
| Un celular | 16 detecciones por hora (diseño §3.6, RN-15) en 4 lotes de 4; mapa cada 15 min con `ETag` (`IntervaloActualizacionAnomaliasMin`) |
| Entorno | `killauru-local` con API y PostgreSQL en los **mismos** N núcleos (`cpuset`), como una VM de N OCPU. Trabajadores de procesamiento = N (los que ve .NET). Base **nueva** en cada corrida |
| Memoria | 1 núcleo: 2 + 2 GB (`shared_buffers` 512 MB, como producción); 2: 4 + 5 GB; 3 y 4: 4 + 6 GB |
| Monitor | Cada 10 s: cola pendiente, retraso de la más vieja, recibidos, CPU y RAM (`monitor.csv` en cada carpeta) |
| Aguanta si | Lote p95 < 300 ms (RNF-02), mapa p95 < 250 ms (RNF-01), 0 errores y **la cola no crece** (retraso ≤ 30 s, RNF-23) |
| Archivos | `N-nucleos/`: `resumen.txt` de k6, `monitor.csv` y `override.yml` (recursos). `correr.sh` y `resumir.py`: cómo se corrió y resumió (rutas de la PC del autor) |

## Cuidado al leer los números

- **Local, misma máquina:** la PC tiene 4 núcleos físicos (8 hilos) y k6 corría en ella. Con 3 y 4 núcleos, k6 y el
  sistema se pelean la CPU: esos dos resultados **subestiman** lo que daría una VM real. Hay que repetirlo en Oracle.
- **Sin Cloudflare:** todas las consultas del mapa llegan al servidor. En producción Cloudflare responde casi todas.
- **Base nueva:** con meses de datos el procesamiento es algo más lento (etapa 1 midió con 166 000 reportes).
- **Ritmo parejo:** no incluye la ráfaga de muchos celulares que recuperan la señal a la vez (eso es DT-06).
- «Llegan ev/s» baja en los últimos escalones porque el servidor ya responde 503 y los lotes no entran.

## Tablas completas

CPU en % de un núcleo (100 % = 1 núcleo lleno). «Perdidas k6» = peticiones que k6 no alcanzó a lanzar (0 en todas).

#### 1 núcleo

| Celulares | Llegan ev/s | Procesa ev/s | Cola al final | Retraso máx | Lote p95 | Mapa p95 | 5xx | 503 | Perdidas k6 | CPU API+BD | RAM API+BD |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 000 | 42 | 42 | 4 | 2 s | 33 ms | 26 ms | 0,0 % | 0,0 % | 0 | 60 % | 0,3 GB |
| 20 000 | 88 | 88 | 8 | 9 s | 36 ms | 19 ms | 0,0 % | 0,0 % | 0 | 76 % | 0,3 GB |
| 30 000 | 132 | 120 | 2 048 | 15 s | 18 ms | 13 ms | 0,0 % | 0,0 % | 0 | 90 % | 0,4 GB |
| 40 000 | 133 | 107 | 6 792 | 108 s | 20 ms | 15 ms | 0,0 % | 13,0 % | 0 | 89 % | 0,4 GB |
| 60 000 | 113 | 93 | 10 144 | 221 s | 21 ms | 29 ms | 0,0 % | 29,0 % | 0 | 92 % | 0,5 GB |
| 80 000 | 104 | 74 | 15 336 | 401 s | 42 ms | 103 ms | 0,0 % | 35,4 % | 0 | 92 % | 0,6 GB |
| 100 000 | 103 | 60 | 22 904 | 582 s | 66 ms | 161 ms | 0,0 % | 38,5 % | 0 | 93 % | 0,7 GB |
| 120 000 | 95 | 46 | 31 696 | 761 s | 124 ms | 359 ms | 0,0 % | 41,4 % | 0 | 92 % | 0,7 GB |
| 150 000 | 89 | 29 | 42 636 | 945 s | 221 ms | 636 ms | 0,0 % | 44,1 % | 0 | 98 % | 0,8 GB |

Después de k6 (2 min): cola 29 092, retraso 709 s.

#### 2 núcleos

| Celulares | Llegan ev/s | Procesa ev/s | Cola al final | Retraso máx | Lote p95 | Mapa p95 | 5xx | 503 | Perdidas k6 | CPU API+BD | RAM API+BD |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 000 | 43 | 43 | 0 | 0 s | 12 ms | 8 ms | 0,0 % | 0,0 % | 0 | 55 % | 0,3 GB |
| 20 000 | 89 | 89 | 8 | 0 s | 11 ms | 7 ms | 0,0 % | 0,0 % | 0 | 101 % | 0,3 GB |
| 30 000 | 133 | 133 | 8 | 0 s | 14 ms | 10 ms | 0,0 % | 0,0 % | 0 | 139 % | 0,4 GB |
| 40 000 | 178 | 155 | 3 964 | 22 s | 21 ms | 14 ms | 0,0 % | 0,1 % | 0 | 158 % | 0,5 GB |
| 60 000 | 166 | 125 | 11 020 | 173 s | 31 ms | 25 ms | 0,0 % | 19,4 % | 0 | 167 % | 0,6 GB |
| 80 000 | 135 | 98 | 17 284 | 348 s | 46 ms | 69 ms | 0,0 % | 30,8 % | 0 | 176 % | 0,6 GB |
| 100 000 | 158 | 107 | 26 312 | 529 s | 41 ms | 74 ms | 0,0 % | 32,2 % | 0 | 167 % | 0,7 GB |
| 120 000 | 156 | 89 | 37 600 | 704 s | 81 ms | 168 ms | 0,0 % | 35,5 % | 0 | 173 % | 0,8 GB |
| 150 000 | 145 | 59 | 53 700 | 893 s | 156 ms | 354 ms | 0,0 % | 39,4 % | 0 | 192 % | 0,9 GB |

Después de k6 (2 min): cola 37 740, retraso 696 s.

#### 3 núcleos

| Celulares | Llegan ev/s | Procesa ev/s | Cola al final | Retraso máx | Lote p95 | Mapa p95 | 5xx | 503 | Perdidas k6 | CPU API+BD | RAM API+BD |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 000 | 43 | 43 | 0 | 0 s | 13 ms | 8 ms | 0,0 % | 0,0 % | 0 | 64 % | 0,3 GB |
| 20 000 | 89 | 89 | 4 | 0 s | 10 ms | 8 ms | 0,0 % | 0,0 % | 0 | 112 % | 0,4 GB |
| 30 000 | 134 | 134 | 4 | 0 s | 16 ms | 10 ms | 0,0 % | 0,0 % | 0 | 163 % | 0,4 GB |
| 40 000 | 177 | 177 | 16 | 0 s | 22 ms | 14 ms | 0,0 % | 0,0 % | 0 | 217 % | 0,5 GB |
| 60 000 | 226 | 173 | 9 076 | 103 s | 30 ms | 19 ms | 0,0 % | 8,1 % | 0 | 236 % | 0,6 GB |
| 80 000 | 182 | 141 | 16 060 | 276 s | 41 ms | 41 ms | 0,0 % | 24,3 % | 0 | 243 % | 0,7 GB |
| 100 000 | 172 | 108 | 27 884 | 464 s | 80 ms | 114 ms | 0,0 % | 30,6 % | 0 | 252 % | 0,8 GB |
| 120 000 | 164 | 80 | 41 880 | 633 s | 154 ms | 237 ms | 0,0 % | 34,6 % | 0 | 275 % | 0,9 GB |
| 150 000 | 161 | 49 | 61 596 | 814 s | 266 ms | 436 ms | 0,0 % | 37,0 % | 0 | 283 % | 1,0 GB |

Después de k6 (2 min): cola 45 612, retraso 644 s.

#### 4 núcleos

| Celulares | Llegan ev/s | Procesa ev/s | Cola al final | Retraso máx | Lote p95 | Mapa p95 | 5xx | 503 | Perdidas k6 | CPU API+BD | RAM API+BD |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 000 | 43 | 43 | 0 | 0 s | 14 ms | 8 ms | 0,0 % | 0,0 % | 0 | 64 % | 0,4 GB |
| 20 000 | 89 | 88 | 4 | 0 s | 9 ms | 7 ms | 0,0 % | 0,0 % | 0 | 114 % | 0,4 GB |
| 30 000 | 131 | 131 | 8 | 0 s | 14 ms | 9 ms | 0,0 % | 0,0 % | 0 | 171 % | 0,4 GB |
| 40 000 | 178 | 178 | 12 | 0 s | 21 ms | 14 ms | 0,0 % | 0,0 % | 0 | 240 % | 0,5 GB |
| 60 000 | 249 | 196 | 8 572 | 74 s | 49 ms | 23 ms | 0,0 % | 3,8 % | 0 | 305 % | 0,7 GB |
| 80 000 | 202 | 158 | 16 476 | 235 s | 53 ms | 45 ms | 0,0 % | 21,4 % | 0 | 322 % | 0,7 GB |
| 100 000 | 211 | 140 | 28 372 | 407 s | 65 ms | 56 ms | 0,0 % | 26,3 % | 0 | 327 % | 0,8 GB |
| 120 000 | 212 | 118 | 44 900 | 585 s | 105 ms | 125 ms | 0,0 % | 30,2 % | 0 | 347 % | 0,9 GB |
| 150 000 | 206 | 75 | 67 384 | 759 s | 229 ms | 349 ms | 0,0 % | 33,3 % | 0 | 365 % | 1,0 GB |

Después de k6 (2 min): cola 53 548, retraso 667 s.
