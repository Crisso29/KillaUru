# Formato de una grabación (salida del grabador, entrada de `ingerir`)

Una carpeta por celular y recorrido: `<AAAAMMDD>-<recorrido>-<celular>/`; si ya existe una ese día, la nueva lleva `-2`, `-3`… (nunca se sobrescribe). Texto UTF-8, separador coma, punto decimal, encabezado en la primera línea. El grabador escribe por bloques de ~1 s (lo que entrega el lote de sensores) y hace `flush` en cada bloque.

## `meta.json`

```json
{
  "grabacionId": "20261026-R03-C2", "recorrido": "R03", "grabadorVersion": "1.0.0",
  "celular": { "alias": "C2", "marcaModelo": "Samsung Galaxy A34", "ramGb": 4, "anioLanzamiento": 2023, "android": "14" },
  "vehiculo": { "alias": "V1", "categoria": "Liviano" },
  "soporte": { "tipo": "rejilla", "posicion": "centro-tablero" },
  "tramo": { "kmInicio": 268.0, "kmFin": 335.073, "sentido": "VinchosAyacucho" },
  "fecha": "2026-10-26", "esCelularVideo": false,
  "sensores": {
    "acelerometro": { "nombre": "LSM6DSO Accelerometer", "fabricante": "STMicroelectronics", "resolucion": 0.0024, "rangoMaximo": 78.45, "retardoMinimoUs": 2000 },
    "giroscopio": { "nombre": "LSM6DSO Gyroscope", "fabricante": "STMicroelectronics", "resolucion": 0.0012, "rangoMaximo": 34.9, "retardoMinimoUs": 2000 }
  },
  "parametros": { "samplingPeriodUs": 20000, "maxReportLatencyUs": 1000000, "gpsIntervaloMs": 1000, "gpsProveedor": "fused" }
}
```

`categoria` solo admite `Liviano` (RN-18, S-06); `soporte.tipo` ∈ {`rejilla`, `parabrisas`, `tablero`, `cd`}. No hay campos para nombres, placas ni identificadores del aparato (FR-005). `sensores` es la ficha del chip (`Sensor.getName/getVendor/getResolution/getMaximumRange/getMinDelay`), no identifica al celular. `gpsProveedor` ∈ {`fused` (Play Services, como la app), `gps`}. El recorrido `R00` es la prueba del instrumento (`ml/protocolo/validacion-instrumento.md`).

## Archivos de datos

| Archivo | Encabezado | Unidades |
|---|---|---|
| `acelerometro.csv` | `t_ns,x,y,z` | ns (`elapsedRealtimeNanos`), m/s² con gravedad (`TYPE_ACCELEROMETER`) |
| `giroscopio.csv` | `t_ns,x,y,z` | ns, rad/s (`TYPE_GYROSCOPE`) |
| `gps.csv` | `t_ns,utc_ms,lat,lon,precision_m,velocidad_ms,rumbo,altitud_m,precision_altitud_m` | `utc_ms` = `Location.time` (hora del GPS, RF-03); `altitud_m` (WGS84) y `precision_altitud_m` desde el Grabador 1.2.0, vacías si el GPS no las da; se guardan para trabajos futuros, el modelo no las usa |
| `marcas.csv` | `t_ns,origen` | `copiloto`, `sincronizacion` o `prueba-<paso>` (inicio de cada medición de la prueba del instrumento) |
| `video.mp4`, `video.json` | `{ "t_ns_primer_cuadro": …, "fps": 30 }` | solo con `esCelularVideo = true` |

## Envío

El Grabador (1.2.0) dice al abrir si el celular **cumple** (acelerómetro y giroscopio a 50 Hz, GPS) y comprime una grabación en `<grabacionId>.zip` con la carpeta adentro, para mandarla por WhatsApp, Drive o correo. Al recibirla se descomprime en `ml/crudos/` y se corre `ingerir`. Cada celular del equipo usa un alias distinto (C1…C9).

## Verificaciones de `ingerir` (FR-007)

1. Están los cinco archivos (y los dos de video si `esCelularVideo`); `meta.json` cumple este formato.
2. `t_ns` crece en cada archivo; frecuencia efectiva ≥ 45 Hz; huecos > 200 ms en ≤ 1 % del tiempo.
3. Hay GPS con `precision_m` ≤ 20 m (RN-11) en ≥ 80 % del tiempo en marcha; si no → `SinGps`.
4. El celular tiene una prueba del instrumento APTO vigente y no es una prueba (R00); si no → `InstrumentoSinValidar` o `PruebaInstrumento`.
5. El golpe de sincronización (tres golpes en los primeros 2 min) lo busca `sincronizar`, aparte de `ingerir`.
6. Se calcula el SHA-256 del `.tar` sin video y se escribe la fila del catálogo.
