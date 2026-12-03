# Validación del instrumento (celular + Grabador)

**Para qué.** El modelo aprende de lo que miden los celulares. Si un celular mide mal, el dataset sale malo y el
modelo también («basura entra, basura sale»). Por eso cada celular pasa esta prueba **antes** de grabar dataset, y la
repite cada 90 días o si se cae, se actualiza Android o cambia de soporte.

Es como pesar una pesa conocida antes de usar una balanza: aquí la «pesa conocida» es la gravedad del lugar y una
vuelta completa sobre la mesa.

## Qué se necesita

- Una mesa firme y plana, **al aire libre** o con cielo a la vista (para el GPS). Nadie toca la mesa durante la prueba.
- Un libro grueso o una caja para apoyar el celular de canto y parado: solo no se sostiene. No hace falta que quede derecho; sí que quede quieto.
- El celular cargado, con el Grabador instalado y el permiso de ubicación dado.
- 3 minutos y medio, con el volumen alto.

## Cómo se hace

1. En el Grabador llena **Celular** (C1, C2…), soporte y año del celular, como para grabar.
2. Pulsa **Prueba del instrumento (3½ min)** y luego **Empezar**.
3. Haz lo que dice la voz (boca abajo no se ve la pantalla). Cada paso da **8 s para acomodar** el celular; con el **pitido** empieza la medición
   y no se toca hasta el siguiente pitido.

| Paso | Qué hacer | Mide |
|---|---|---|
| quieto (60 s) | Boca arriba, sin tocar | gravedad, ruido, sesgo del giroscopio |
| z-arriba / z-abajo (10 s c/u) | Boca arriba / boca abajo | sesgo y escala del eje z |
| x-arriba / x-abajo (10 s c/u) | De canto, apoyado en el libro: borde derecho / izquierdo arriba | sesgo y escala del eje x |
| y-arriba / y-abajo (10 s c/u) | Parado sobre su base / de cabeza, apoyado en el libro | sesgo y escala del eje y |
| giro (15 s) | Boca arriba, girarlo sin levantarlo, como un volante, una vuelta completa | escala del giroscopio |

4. Al terminar, el Grabador se detiene solo. La carpeta se llama `AAAAMMDD-R00-Cx` (R00 = prueba; **nunca entra
   al dataset**).
5. En la computadora, desde `ml/`:

```bash
python -m killauru_ml validar-instrumento <carpeta> --registrar
```

Imprime un renglón por criterio (APTO / NO APTO, valor, límite y norma), deja `validacion-instrumento.json` en la
carpeta y, con `--registrar`, anota el resultado en `datos/instrumentos.csv`.

## Criterios (límites en `config/instrumento.yaml`)

| Criterio | Cómo se calcula | Límite | Respaldo |
|---|---|---|---|
| Frecuencia de muestreo | muestras / duración, del sensor que peor muestrea | ≥ 45 Hz | FR-007, R-002 |
| Huecos | tiempo en saltos > 200 ms | ≤ 1 % | FR-007 |
| Gravedad en reposo | \| \|a\| medida − g local \| en «quieto» | ≤ 0,30 m/s² (≈ 3 %) | WGS84 (Somigliana) + aire libre |
| Ruido del acelerómetro | desviación estándar por eje en «quieto» | ≤ 0,05 m/s² | IEEE Std 1293 |
| Sesgo del giroscopio | media por eje en «quieto» | ≤ 0,02 rad/s | IEEE Std 1431 |
| Ruido del giroscopio | desviación estándar por eje en «quieto» | ≤ 0,01 rad/s | IEEE Std 1431 |
| Quietud en las posiciones | desviación estándar en los 3 s más quietos de cada posición, la peor | ≤ 0,10 m/s² | IEEE Std 1293 (multiposición) |
| Direcciones cubiertas | posiciones con ±x, ±y, ±z a ≤ 60° de la vertical | 6 de 6 | IEEE Std 1293 (multiposición) |
| Sesgo por eje | b del ajuste por módulo, el peor eje | ≤ 0,25 m/s² | IEEE Std 1293 (multiposición) |
| Escala por eje | s del ajuste por módulo, el peor eje | error ≤ 2 % | IEEE Std 1293 (multiposición) |
| Escala del giroscopio | ∫ω_z dt en «giro» contra 2π | error ≤ 3 % | IEEE Std 1431 (giro de 360°) |
| Precisión GPS | mediana de `precision_m` | ≤ 20 m | RN-11 |
| Dispersión GPS (95 %) | 95 % de los fixes alrededor de la mediana | ≤ 20 m | RN-11 |

**g local.** Fórmula de gravedad normal de Somigliana con las constantes WGS84, con la latitud que da el GPS, menos
0,3086 mGal por metro de altitud (`AltitudReferenciaM`, 2761 m en Huamanga). Para Huamanga da ≈ 9,7745 m/s².

**Los 3 s más quietos.** De cada posición se usan solo sus 3 segundos seguidos más quietos (detector de reposo): si el celular se acomodó o resbaló al principio y luego quedó quieto, la prueba sigue sirviendo.

**Ajuste por módulo.** Quieto, un acelerómetro ideal marca solo la gravedad, esté como esté puesto. Con las seis posiciones se buscan el sesgo b y la escala s de cada eje tales que |(medida − b) / s| = g en todas (mínimos cuadrados). Por eso el celular puede quedar inclinado contra el libro: con posiciones exactas da lo mismo que la fórmula clásica (arriba ± abajo) / 2.

**Calibración.** El informe trae, por eje, el sesgo (m/s²) y la escala medidos. No se corrigen los datos con ellos;
quedan como evidencia y para estudiar diferencias entre celulares.

## Regla del dataset

`ingerir` deja `NoApta` una grabación si:

- es una prueba del instrumento (recorrido R00) → motivo `PruebaInstrumento`;
- su celular (alias + marca y modelo del `meta.json`) no tiene, en `datos/instrumentos.csv`, una prueba hecha el
  mismo día o antes cuya **última** salió APTO y tiene ≤ 90 días → motivo `InstrumentoSinValidar`.

## Golpe de sincronización (varios celulares)

Cada celular tiene su propio reloj. Para ponerlos en la misma línea de tiempo, con el vehículo **detenido** y los
celulares ya grabando, el copiloto da **tres golpes secos con los nudillos** en el tablero, separados medio segundo,
dentro de los primeros 2 minutos. Luego, en la computadora:

```bash
python -m killauru_ml sincronizar <carpeta-C1> <carpeta-C2> <carpeta-C3>
```

Da el desfase de cada celular respecto al primero. Es APTO si los tres golpes dan el mismo desfase con ±20 ms
(una muestra a 50 Hz); si falta el golpe en un celular o no coinciden, sale con error.

## Lo que esta prueba no cubre todavía

- **Repetibilidad en la vía** (ISO 5725): pasar varias veces por un bache conocido con cada celular y comparar picos.
  Necesita salidas a la vía; queda para después de las primeras grabaciones.
