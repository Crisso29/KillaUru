# App: el mapa te sigue y no se pierde al girar

> 2026-11-28, emulador Pixel 7 (API 35) con GPS simulado sobre la PE-28A (km 290, Casacancha).
> [Volver a evidencias](../../README.md) · [Spec 008](../../../../../specs/008-app-android/spec.md) (FR-079, FR-080) ·
> [Tareas T132 y T133](../../../../../specs/008-app-android/tasks.md)

## 1. Qué pidió el autor

- Un punto azul que te sigue, como en un mapa de navegación, y un botón «Mi ubicación».
- Que al girar el celular el mapa no vuelva al inicio. Que funcione bien en vertical y en horizontal.

## 2. Qué se ve

| Captura | Qué muestra |
|---|---|
| [01-siguiendo.png](01-siguiendo.png) | Al abrir, el mapa se acerca a la calle y sigue la flecha del conductor sobre la vía |
| [02-boton-mi-ubicacion.png](02-boton-mi-ubicacion.png) | Al mover el mapa con el dedo deja de seguir y aparece «Mi ubicación» abajo a la derecha |
| [03-horizontal-sin-seguir.png](03-horizontal-sin-seguir.png) | Se giró a horizontal: el mapa queda donde estaba (mismo zoom) y el botón sigue a la vista |
| [04-giro-siguiendo.png](04-giro-siguiendo.png) | Tocar el botón en horizontal vuelve a seguir; al volver a vertical sigue siguiendo |

## 3. Qué se encontró en el camino

- **El punto no se veía** con la gráfica por software del emulador (`-gpu swiftshader`). Con `-gpu host` se ve. No es un
  error de la app.
- **No se acercaba a la calle:** MapLibre ignora el zoom del seguimiento si todavía no llegó ninguna posición del GPS
  (pasa siempre al abrir). Ahora, en ese caso, la app se acerca primero y el seguimiento conserva ese zoom.
- **El botón salía al centro:** la columna de abajo no ocupaba todo el ancho. Ahora va a la derecha.

## 4. Privacidad

La posición solo se dibuja en el celular. No se guarda en Room ni se envía al servidor (FR-079). Sin el permiso de
ubicación precisa no hay punto ni botón, y el mapa se usa igual.

## 5. Pruebas

- `VistaInicialMapaTest` (4), `VistaMapaViewModelTest` (3), `MapaHorizontalUiTest` (4, Robolectric en horizontal).
- 4 mutaciones detectadas (seguir sin permiso, volver a toda la vía al girar, no cortar al mover, botón siempre visible).
- `testDebugUnitTest` 452/452, detekt y Kover en verde. `lintDebug` solo falla por el `local.properties` de esta
  computadora (no está en git ni en CI).
- Falta en campo: verlo con GPS real en marcha (T121).
