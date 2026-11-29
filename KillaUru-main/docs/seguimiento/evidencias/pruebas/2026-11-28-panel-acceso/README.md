# Panel: mejora de las pantallas de acceso

> 2026-11-28, local con la API simulada (MSW). [Volver a evidencias](../../README.md) ·
> [Spec 010](../../../../../specs/010-panel-admin/spec.md) (FR-051…FR-053) · [Tareas T095–T102](../../../../../specs/010-panel-admin/tasks.md)

## 1. Qué pidió el autor y qué se hizo

| Pedido | Antes | Ahora |
|---|---|---|
| La tarjeta del login es muy pequeña | 377 px de ancho, letra de 13–14 px, campos de 40 px | 480 px, título de 34 px, letra de 17 px, campos de 52 px y botón de 54 px |
| El fondo tiene que ser más realista | Una línea amarilla sobre curvas de nivel grises | Paisaje del corredor: cuatro cordilleras con perspectiva aérea, nieve en las cumbres, neblina, la luna (Killa) y la carretera que serpentea y se pierde tras la loma |
| No se puede ver la contraseña | Sin opción | Botón con un ojo dentro del campo, en el login y en la nueva contraseña |
| Requisitos de contraseña segura con check | Solo un mensaje de error al enviar | Lista en vivo con check y un medidor de fuerza |

Se aplica a las cuatro pantallas públicas: iniciar sesión, recuperar, verificar correo y nueva contraseña
(restablecer e invitación). Una sola pieza, `PaginaAcceso`, hace que se vean iguales.

## 2. Decisión sobre los requisitos de contraseña

El servidor exige 10 a 128 caracteres (003 D13, NIST SP 800-63B, que desaconseja obligar mayúsculas o símbolos).
El autor eligió, entre tres opciones, **«checks + medidor»**:

- **Obligatorios (bloquean):** «Entre 10 y 128 caracteres» y «Las dos contraseñas coinciden». Son los mismos del servidor:
  el panel no inventa reglas que el backend no aplica (constitución VI, el servidor decide).
- **Recomendados (no bloquean):** mayúsculas y minúsculas, un número, un símbolo o un espacio (para premiar las frases).
- **Medidor:** de «Aún no cumple los requisitos» a «Fuerte». Se lee en texto (`role="meter"` con `aria-valuetext`),
  no solo con color (WCAG 1.4.1). Una frase larga de minúsculas sale «Muy buena», porque el largo pesa más.

El botón «Guardar contraseña» sigue activo: si falta algo, al pulsarlo se explica qué falta. Un botón desactivado no
dice por qué.

## 3. El fondo, sin imágenes

El paisaje se calcula en el navegador con funciones puras y probadas (`compartido/ui/paisaje/`):

| Archivo | Responsabilidad |
|---|---|
| `relieve.ts` | Perfil de cada cordillera por desplazamiento del punto medio con semilla fija: siempre el mismo dibujo. La `aspereza` va de lomas suaves a crestas de alta montaña |
| `calzada.ts` | Carretera en perspectiva: ancha junto al observador y angosta al alejarse; eje por una curva de Bézier |
| `escena.ts` | Composición: capas, colores y el punto de la cresta donde la vía se pierde (calculado, no a ojo) |
| `FondoAndes.tsx` | Dibujo SVG decorativo (`aria-hidden`) con los colores `--paisaje-*` de `acceso.css` |

No se descarga ninguna imagen (FR-050, RNF-16 costo cero, CSP sin cambios). El tema oscuro muestra la misma vía de noche.

## 4. Resultados

| Comprobación | Resultado |
|---|---|
| Vitest (`npx vitest run --coverage`) | **548 aprobadas** en 78 archivos (antes 499 en 72); 85,2 % de líneas (antes 84,1 %) |
| Pruebas nuevas | 49: `requisitos` 18, `fuerza` 8, `relieve` 8, `calzada` 5, `CampoContrasena` 4, `Turnstile` 3, `PaginaFijarContrasena` 2, `FormularioLogin` 1; y 1 E2E de guardia |
| TDD | Cada prueba nueva se vio fallar antes de implementar (7 archivos en rojo; después, la aspereza y la cresta, 2 + 2 más) |
| `tsc -b`, ESLint (funciones ≤ 20 líneas, nombres), dependency-cruiser | Sin errores |
| `npm run build` | Correcto |
| Playwright, Chromium y Edge, sin reintentos (`--retries=0`) | **126 aprobadas** (63 casos × 2 navegadores), 2,4 min |

Dos selectores de prueba se hicieron exactos porque el botón del ojo también nombra la contraseña: `FormularioLogin`
(`getByLabelText('Contraseña')`) y `pruebas/e2e/ayudas.ts` (`getByLabel('Contraseña', { exact: true })`).

### Dos defectos de Turnstile que aparecieron al correr las E2E (T101, T102)

1. **En el panel (T101).** Si el login se montaba de nuevo mientras cargaba el script de Turnstile, el aviso de carga
   iba al montaje viejo, que ya no estaba en pantalla: el widget no se dibujaba y «Entrar» no se activaba nunca.
   Ahora el aviso apunta siempre al montaje vigente (`Turnstile.tsx`). Prueba nueva: `Turnstile.componente.test.tsx`
   (3 pruebas; la del segundo montaje se vio fallar antes del arreglo).
2. **En la simulación de las E2E (T102).** La ruta que reemplaza el script de Cloudflare no aceptaba la consulta
   `?render=explicit&onload=onTurnstileLoad`, así que las E2E cargaban el **Turnstile real por internet**. Esa era la
   causa del caso inestable que se atribuyó a una carrera de React en [la evidencia anterior](../2026-11-28-panel-e2e/README.md).
   Ahora la ruta es una expresión regular (`URL_SCRIPT_TURNSTILE` en `pruebas/e2e/simEstado.ts`) y una prueba de
   guardia en `login.spec.ts` comprueba que el login no pide nada más a Cloudflare (se vio fallar sin el arreglo).

## 5. Capturas (1366 × 768 y 375 × 812)

| | |
|---|---|
| ![Login](01-login-escritorio.png) | ![Contraseña visible](02-login-contrasena-visible.png) |
| ![Requisitos pendientes](03-requisitos-pendientes.png) | ![Requisitos cumplidos](04-requisitos-cumplidos.png) |
| ![Login en modo oscuro](05-login-oscuro.png) | ![Login en el celular](06-login-movil.png) |

## 6. Límites

- Todo corrió contra la API simulada. El login real usa además Turnstile, que suma unos 65 px a la tarjeta: en una
  pantalla de 640 px de alto la página baja un poco.
- El cambio es solo del panel: el backend, sus contratos y la app Android no se tocaron.
- El `data-theme="light"` fijo de `panel/index.html` se quitó después, con el botón de modo claro y oscuro
  ([evidencia](../2026-11-28-panel-tema/README.md)).
