# Panel: diseño 2026-12 de las cinco pantallas

> 2026-12-02, local con la API simulada (MSW). [Volver a evidencias](../../README.md) ·
> [Spec 010](../../../../../specs/010-panel-admin/spec.md) (FR-057, FR-054) · [Tareas T114–T121](../../../../../specs/010-panel-admin/tasks.md)

## 1. Qué pidió el autor

El autor aprobó el prototipo `KillaUru-Panel.html` (con datos reales del sistema) para el «primer mantenimiento» y pidió
implementarlo tal cual. Las reglas:

- Solo el frontend. El backend y los contratos (OpenAPI) **no cambian**.
- Primero la prueba en rojo, después el código (TDD), con el patrón Arrange / Act / Assert.
- Código simple (KISS) y limpio: funciones de 20 líneas como máximo, archivos de menos de 200, comentarios que explican el porqué.
- Es la **v1 para presentar**. Los vacíos que aparezcan se anotan para la v2.

## 2. Qué cambió en cada pantalla

| Pantalla | Antes | Ahora |
|---|---|---|
| Marco | Barra superior con migas y botón de tema | Menú lateral oscuro con búsqueda, estado del servicio, selector «Claro \| Oscuro» y la sesión. Sin barra superior |
| Resumen | Título y tarjetas | Cabecera con un **titular** («Hay 1 anomalía activa. Está en el km 287,4.»), días con botones y «Últimos cambios» con placas km |
| Mapa | Mapa a la izquierda, panel fijo a la derecha, filtros en menús | El mapa ocupa todo; encima flotan los filtros (ruta, periodo, tipo, severidad e **interruptores** de estado con su cantidad), la leyenda y el panel Detalle / Lista |
| Moderación | Dos tablas | **Cola** de casos a la izquierda y el caso elegido a la derecha: reportes por día, datos, historial y la barra «Mantener descartada» / «Reabrir» |
| Usuarios | Aviso arriba de la tabla | Tarjeta «Revisión de privilegios» a la derecha con los administradores y la nota de privacidad (RNF-10) |
| Auditoría | Filtros en desplegables | Tarjeta «Inmutable», categorías con botones y el titular del día |

**El titular nunca inventa.** Es una frase que se arma solo con lo que devuelve la API. Ejemplo: en Moderación,
«2 puntos descartados siguen recibiendo reportes. Empieza por el km 290,5: lo reportaron 5 vehículos en 7 días» sale de
la lista `por-revisar`, eligiendo el caso con más vehículos.

## 3. Piezas nuevas

| Archivo | Para qué |
|---|---|
| `compartido/ui/SelectorTema.tsx` | «Claro \| Oscuro» en el menú; lee el mismo estado que el botón del acceso |
| `compartido/ui/CabeceraPagina.tsx` | «Nombre · descripción», titular y acciones, igual en todas las páginas |
| `compartido/ui/PlacaKm.tsx` | La placa «km 290» de la vía |
| `*/modelo/titular.ts` (Resumen, Moderación, Usuarios, Auditoría) | Reglas puras que arman cada titular |
| `mapa/modelo/interruptores.ts`, `mapa/ui/TarjetaFiltros.tsx` | Encender o apagar un estado y contar cuántas hay |
| `moderacion/modelo/caso.ts`, `ColaCasos`, `CabeceraCaso`, `DetallePorRevisar`, `DetallePendiente` | La cola y el caso elegido |
| `usuarios/ui/TarjetaRevision.tsx` | Revisión de privilegios y nota RNF-10 |
| `estilos/mapa.css`, `estilos/paginas.css` | Estilos nuevos, separados por tema |

Se borraron `BarraSuperior`, `BarraFiltros`, las tablas de Moderación y `AvisoRevision`: el diseño nuevo los reemplaza.

## 4. Resultados

| Comprobación | Resultado |
|---|---|
| Vitest (`npm test`) | **682 pruebas en 105 archivos, todas aprobadas** |
| E2E (`npm run e2e`, Chromium y Edge, build simulado) | **136 aprobadas**, incluida axe sin violaciones en las 5 pantallas y en los diálogos |
| ESLint (`npm run lint`) | 0 errores |
| TypeScript (`tsc -p tsconfig.app.json`) | 0 errores |
| dependency-cruiser (`npm run deps`) | Sin violaciones (381 módulos) |
| Contraste (`contraste.accesibilidad.test.ts`) | Texto ≥ 4,5:1 y gráficos ≥ 3:1 en claro y oscuro, con los tokens nuevos |

Durante el trabajo, axe encontró tres fallas, ya corregidas: el pie de «Últimos cambios» tenía poco contraste, la
búsqueda de Usuarios usaba los colores del menú oscuro sobre fondo claro, y el enlace de cada cambio se distinguía solo
por el color (ahora va subrayado).

Las pruebas E2E que miraban la interfaz vieja se ajustaron al diseño nuevo, sin quitar ninguna aserción de negocio:
tema (volver a claro con «Modo claro»), mapa y teclado (interruptores), moderación (la cola baja de 2 a 1) y auditoría
(categoría con botón).

## 5. Capturas (1440 × 900)

| Pantalla | Claro | Oscuro |
|---|---|---|
| Resumen | [01](01-resumen-claro.png) | [02](02-resumen-oscuro.png) |
| Mapa | [03](03-mapa-claro.png) | [04](04-mapa-oscuro.png) |
| Moderación | [05](05-moderacion-claro.png) | [06](06-moderacion-oscuro.png) |
| Usuarios | [07](07-usuarios-claro.png) | [08](08-usuarios-oscuro.png) |
| Auditoría | [09](09-auditoria-claro.png) | [10](10-auditoria-oscuro.png) |

En las capturas del mapa el fondo sale vacío: el navegador de captura no carga el mapa base. Con el panel abierto
normalmente, el mapa se ve.

## 6. Ajustes tras la revisión del autor (T122–T123)

El autor revisó el panel con el zoom al 100 % y pidió dos cosas:

1. **Resumen: «el mapita azul por kilómetro» del prototipo.** Ahora la tarjeta muestra la subida de la vía de Pisco
   (74 m) hasta el punto más alto (4 729 m, km 234) y la bajada a Ayacucho. Cada anomalía activa es un punto en su km,
   del color de su severidad. Abajo hay una franja por cada 10 km y las placas km.
   **La altitud no se inventó:** sale del modelo SRTM de 90 m (NASA), leído cada 2 km sobre la vía del GeoJSON con
   `scripts/generar-perfil.mjs`. El panel la guarda en un archivo fijo, así no depende de otro servicio en vivo.
2. **Usuarios: los botones ⋮ se montaban sobre «Revisión de privilegios».** Pasaba en pantallas de unos 1 366 px:
   la tabla no cabía junto a la tarjeta. Ahora, si no caben, la tarjeta baja debajo de la tabla.

| Captura (1366 × 900) | Archivo |
|---|---|
| Resumen con el perfil, claro | [11](11-resumen-perfil-claro.png) |
| Resumen con el perfil, oscuro | [12](12-resumen-perfil-oscuro.png) |
| Usuarios con la revisión debajo | [13](13-usuarios-1366-oscuro.png) |

Resultado: **695 Vitest en 107 archivos y 136 E2E** (Chromium y Edge, axe sin violaciones), ESLint, `tsc`,
dependency-cruiser y presupuesto de tamaño en verde.

## 7. Fondo del acceso más fluido (T124–T125)

El autor notó que el paisaje animado del acceso se trababa al abrir, al cambiar de tema y al hacer zoom. La causa:
pintar las capas (montes, bosque, carretera) ocupa al navegador entre 0,1 y 1,4 s de una vez, y eso se repetía con cada
zoom y con el primer cambio de tema.

Cómo se arregló, con las técnicas de los videojuegos y de los mapas:

- **Estirar en vez de repintar.** Con el zoom, el ancho en píxeles CSS baja y la densidad sube: los píxeles reales casi no
  cambian. Ahora se estira lo ya pintado y solo se repinta si faltan más de un 25 % de píxeles.
- **Preparar antes.** Los dos temas se pintan mientras se ve la foto quieta (que es igual al paisaje), así el cambio de
  tema es inmediato.
- **Un error que ya existía:** con zoom alto la página baja y el fondo es más alto que la ventana. La animación se medía
  con la ventana, quedaba más chica que la foto y se veían dos lunas. Ahora se mide el fondo real (`ResizeObserver`).

Medición (tareas de más de 50 ms; navegador de pruebas a 1366 × 768 y, para el tema, la PC del autor con la versión de
producción):

| Momento | Antes | Ahora |
|---|---|---|
| Zoom al 125 %, 150 % y vuelta al 100 % | 1,0 a 2,4 s de trabones en cada uno | ninguno |
| Primer cambio de tema (PC del autor) | un cuadro congelado de 1,6 s | el peor cuadro, 34 ms |
| Animación visible desde que abre la página (PC del autor) | 3,3 s | 5,1 s, con la foto quieta mientras tanto |

**El precio:** la animación aparece unos 2 s más tarde porque pinta los dos temas. La foto ya es el mismo paisaje, así
que lo único que llega después es el movimiento (el auto y las luciérnagas). El arranque sigue teniendo pausas de hasta
0,3 s mientras se pinta; un hilo aparte (Web Worker) se probó y no las quita (ver 7.1).

**Corrección (T126), tras la revisión del autor:** esos 2 s se notaban: «ahora demora más en fluir». Ahora se pinta solo
el tema actual y la animación aparece como antes (1,8 a 2,2 s). Al cambiar a un tema que aún no está pintado, la
animación se oculta, se ve al instante la foto del tema nuevo y la animación vuelve con su fundido: ya no hay un cuadro
congelado a la vista. El estirado con el zoom se queda.

Pruebas: `vivo/repintado.unitaria.test.ts` (8 casos) y `e2e/funcionales/fondo.spec.ts` (no repinta al achicar la
ventana; la animación cubre todo el fondo con zoom alto). Ambas se vieron en rojo con el motor anterior.
**703 Vitest y 140 E2E en verde.** La prueba «link vencido» de `cuenta.spec.ts` falla de vez en cuando (1 de 32) con el
motor anterior y con el nuevo: no es de este cambio.

> **Revertido (2026-12-02):** tras probarlo, el autor prefirió el login original («se demora mucho, devuélvelo al
> original»). El fondo del acceso volvió a la versión del 2026-11-30 (`e961025`); lo de esta sección queda como
> registro de lo que se probó y se midió.

### 7.1 Se probó un ayudante (Web Worker) y se descartó

Se probaron dos formas de pintar el paisaje en otro hilo y se midieron contra esta versión (mismo equipo, 1366 × 768):

| Versión | La animación aparece | Pausa al aparecer | Fluida desde |
|---|---|---|---|
| Sin ayudante, solo el tema actual (la elegida) | 1,7 a 2,1 s | ~2 s | ~4,2 s |
| El ayudante pinta y la página dibuja (`ImageBitmap`) | 2,7 a 3 s | 0 a 1 cuadro/s durante 5–6 s | 8 a 9 s |
| El ayudante pinta y dibuja (`transferControlToOffscreen`) | 4,7 a 5 s | ~4,5 s | ~9,5 s |

El autor comparó las versiones en su Chrome y eligió la primera.

**De dónde viene la pausa de ~2 s:** con Long Animation Frames se vio que nuestro código usa 6 ms de ese cuadro y la
página está libre; tampoco es Cloudflare (sin su widget, igual). Es la tarjeta gráfica recibiendo las imágenes la primera
vez. Se probó dibujar invisible hasta que fuera suave (10 cuadros seguidos): nunca se ve el tirón, pero la animación
aparece a los ~5 s. El autor comparó las dos y prefirió que aparezca antes. La pausa no viene de quién pinta, sino de la primera vez que la
tarjeta gráfica recibe las capas grandes; llevarla a otro hilo no la acorta. La versión con ayudante se publicó en
`e0432a4` y se revirtió.

## 8. Vacíos para la v2

- **La pausa de ~2 s al aparecer la animación:** viene de subir las capas grandes a la tarjeta gráfica (ver 7.1). Hay
  que achicar lo que se sube: capas más pequeñas o menos capas.

- **Bloqueos de hoy en Auditoría:** se cuentan en la página cargada (50 registros). Un día con más de 50 acciones podría
  quedarse corto. Arreglo posible: un dato de resumen en el contrato 006.
- **Cuentas por rol en Usuarios:** el contrato no da cuántos conductores hay, así que el titular dice «N cuentas y M
  administradores», no «212 conductores» como el prototipo.
- **Esperan confirmación:** el detalle usa solo los datos de la lista (no hay nada que decidir). Si se quiere el
  historial completo, basta pedir el detalle de la anomalía.
- **Filas de Auditoría agrupadas por día:** el prototipo agrupa por día con avatar; la v1 mantiene la tabla accesible.
