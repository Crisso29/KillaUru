# Panel: modo claro y oscuro con botón

> 2026-11-28, local con la API simulada (MSW). [Volver a evidencias](../../README.md) ·
> [Spec 010](../../../../../specs/010-panel-admin/spec.md) (FR-054) · [Tareas T103–T108](../../../../../specs/010-panel-admin/tasks.md)

## 1. Qué pidió el autor y qué dice la documentación

El autor pidió poder cambiar entre modo claro y oscuro: el panel abría siempre en claro.

| Fuente | Qué dice |
|---|---|
| Prototipo (`referencia/prototipo/killauru-diseno.html`) | Colores para los dos modos y un botón «Tema: sistema / claro / oscuro» que se recuerda |
| Spec 010 (T008, T017) | Tokens claro y oscuro; contraste comprobado en los dos. Hasta hoy, el botón estaba **fuera de alcance**: el panel seguía al sistema |
| `panel/index.html` | Tenía `data-theme="light"` fijo (cambio sin commit), por eso abría siempre en claro |
| Spec 008 (app) | La app también tiene los dos modos y sigue al celular, sin botón |

## 2. Decisiones del autor

- **Primera vez:** el panel sigue al sistema (si la computadora está en oscuro, abre oscuro). El botón cambia y se recuerda.
- **Alcance:** primero el panel. La app Android queda como tarea aparte.

## 3. Qué se hizo

- Interruptor **«Modo oscuro»** (sol o luna) en la barra superior, junto a DEMO, y arriba a la derecha en las pantallas de
  acceso. Es un botón con `aria-pressed`, así el lector de pantalla dice si está encendido. Mide 44 px.
- El cambio es al instante en toda la página, también en los gráficos y en los íconos del mapa (se vuelven a dibujar).
- La elección se aplica en `main.tsx` antes del primer dibujo, para que no parpadee el modo contrario.
- Se quitó el `data-theme="light"` fijo de `index.html`.

| Archivo | Responsabilidad |
|---|---|
| `compartido/tema/modelo/tema.ts` | Reglas puras: qué tema se ve, el opuesto, qué valores guardados valen |
| `compartido/tema/preferencia.ts` | Aplicar, guardar y avisar del cambio (único lugar con `localStorage`) |
| `compartido/ui/BotonTema.tsx` | El interruptor; todos los botones leen el mismo estado (`useSyncExternalStore`) |
| `funcionalidades/mapa/ui/repintarIconos.ts` | Vuelve a dibujar los íconos del mapa con los colores nuevos |

## 4. La regla de `localStorage` (FR-006)

FR-006 prohíbe guardar **datos personales y de sesión** en el navegador, y ESLint prohibía `localStorage` en todo el
panel. Recordar el tema necesita guardar algo, así que se hizo una **excepción acotada**:

- Una sola clave, `ku-tema`, con un solo valor posible: `claro` u `oscuro`. No identifica a nadie ni da acceso.
- ESLint permite `localStorage` solo en `preferencia.ts` y sus dos pruebas; `sessionStorage` e IndexedDB siguen prohibidos.
- Lo guardado se valida al leerlo: cualquier otro texto se ignora.
- La E2E de seguridad sigue exigiendo `localStorage` vacío tras el login, y un caso nuevo comprueba que tras elegir el
  tema solo existe `ku-tema`.
- Si el navegador no deja guardar (modo privado), el cambio vale igual durante la visita.

## 5. Resultados

| Comprobación | Resultado |
|---|---|
| Vitest (`npx vitest run --coverage`) | **575 aprobadas** en 82 archivos (antes 548 en 78); 85,3 % de líneas |
| Pruebas nuevas | 27 de Vitest: `tema` 14, `preferencia` 6, `BotonTema` 4, `repintarIconos` 3; y 4 E2E (3 en `tema.spec.ts`, 1 en `almacenamiento.spec.ts`) |
| TDD | Los 4 archivos de prueba de Vitest se vieron fallar antes de escribir el código |
| `tsc -b`, ESLint, dependency-cruiser | Sin errores |
| `npm run build` | Correcto |
| Playwright, Chromium y Edge, sin reintentos | **134 aprobadas** (67 casos × 2 navegadores), 2,5 min |
| Revisión a ojo en el navegador | Login, Resumen y Mapa en claro y oscuro; sin errores de JavaScript al cambiar en el mapa |

## 6. Capturas (1366 × 768)

| | |
|---|---|
| ![Login en claro](01-login-claro.png) | ![Login en oscuro](02-login-oscuro.png) |
| ![Resumen en oscuro](03-resumen-oscuro.png) | ![Resumen en claro](04-resumen-claro.png) |

Botón en la barra superior: ![Botón en la barra](05-boton-barra.png)

## 7. Límites

- El fondo del mapa base viene del estilo del CDN (008), que es uno solo: en modo oscuro, los íconos y el panel cambian,
  pero las teselas siguen claras. Igual pasaba antes al seguir al sistema.
- La elección vale por navegador, no por cuenta (no se guarda en el servidor).
- La app Android no se tocó: tiene los dos modos y sigue al celular; el botón en Ajustes queda pendiente (spec 008).
