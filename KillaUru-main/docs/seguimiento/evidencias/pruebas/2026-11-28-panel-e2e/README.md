# Panel E2E: Playwright con Chromium y Edge

> 2026-11-28, local con `npm run build:simulado` + `vite preview`. [Volver a evidencias](../../README.md) ·
> [Spec 010](../../../../../specs/010-panel-admin/pruebas.md) · [README de pruebas del panel](../../../../../panel/pruebas/README.md)

## 1. Resultado

| Medida | Valor |
|---|---|
| Specs E2E | 62 |
| Navegadores | Chromium y Edge (Firefox deshabilitado) |
| Ejecuciones totales | 124 (62 × 2) |
| Aprobadas al primer intento | 123 |
| Flaky (pasan al reintentar) | 1 |
| Fallidas | 0 |
| CI GitHub Actions | ✅ verde (ubuntu-latest, retries: 2) |

Correr desde `panel/`: `npm run e2e -- --project=chromium --project=msedge`

## 2. Arquitectura de la simulación

Los tests E2E corren contra `npm run build:simulado` + `vite preview` (puerto 4173).
Toda la API se simula con `page.route()` en `pruebas/e2e/simEstado.ts` — no hay peticiones reales al backend.

### Por qué `serviceWorkers: 'block'`

MSW activa un Service Worker en Chromium y Edge que intercepta las peticiones **antes** de que lleguen a
la red. Resultado: `page.route()` nunca veía esas peticiones y `simularRespuesta()` no tenía efecto.
Bloqueando el SW (`serviceWorkers: 'block'` en `playwright.config.ts`), todas las peticiones pasan
por `page.route()` en todos los navegadores.

### Por qué Firefox está deshabilitado

MapLibre GL JS requiere WebGL para renderizar el mapa. Firefox headless en Linux (GitHub Actions, sin GPU)
no inicializa el contexto WebGL y todos los tests de `/mapa` agotaban el tiempo de espera.
Chromium y Edge headless sí inicializan WebGL en ese entorno. La decisión está documentada en
`playwright.config.ts` y en `specs/010-panel-admin/pruebas.md`.

## 3. Test flaky: Turnstile en Chromium

Un test de Chromium (relacionado con el flujo de login) es flaky por una condición de carrera en la
simulación del widget Turnstile. El script simulado llama `window.onTurnstileLoad()` inmediatamente,
pero a veces React no ha montado el componente `Turnstile.tsx` cuando el script se ejecuta. El token
no se entrega y el botón «Entrar» queda deshabilitado.

**Impacto:** 0 en el CI (retries: 2 en CI cubren el caso). El test nunca falla definitivamente —
siempre pasa en el segundo o tercer intento. Se registra como pendiente menor para corregir el
orden de inicialización del widget.

> **Corrección posterior (mismo día):** la causa real era otra. La ruta que debía reemplazar el script de Cloudflare no
> aceptaba su consulta (`?render=explicit…`), así que las E2E cargaban el Turnstile real por internet. Además había un
> defecto del panel al montar dos veces el login. Ambos se corrigieron (T101, T102); ver
> [la evidencia de las pantallas de acceso](../2026-11-28-panel-acceso/README.md).

## 4. Cobertura de los 62 specs

| Carpeta | Specs | Qué cubren |
|---|---|---|
| `funcionales/` | ~50 | Login, sesión, mapa, moderación, dashboard, usuarios, auditoría, exportaciones |
| `seguridad/` | ~6 | Almacenamiento local sin tokens, cabeceras |
| `accesibilidad/` | ~3 | Navegación por teclado |
| `rendimiento/` | ~3 | Tiempo de carga del Resumen |
