# Trazabilidad Checklist: Panel de administración «KillaUru Ops»

> Vigencia documental (2026-11-15): contrastar las marcas con [cierre.md](../cierre.md). Esta checklist de requisitos/trazabilidad no certifica ejecución ni producción.

**Purpose**: Todo lo que docs y las decisiones del autor piden al panel → FR → tarea
**Created**: 2026-10-22
**Actualizado**: 2026-11-24
**Estado**: E2E simulado completo (62 casos, 3 navegadores). Los marcados con _(simulado)_ requieren ejecución contra el entorno desplegado para acreditar tokens, cookies HttpOnly, CORS y tiempos reales.
**Feature**: [spec.md](../spec.md)

> Véase [pruebas.md](../pruebas.md): 15 aserciones vacías detectadas y otros escenarios omitidos. Las marcas conservadas no constituyen una certificación global de seguridad ni despliegue.

## Historias y requisitos funcionales

- [x] CHK001 HU-11 · login del panel, sesión ≤ 8 h sin volver a escribir la contraseña, bloqueo RN-19 → FR-005…FR-010 → T013…T034 _(simulado: T032/T033/T034 E2E en 3 navegadores, 2026-11-24; cookies HttpOnly pendientes de entorno real)_
- [x] CHK002 HU-12 · mapa completo con no confirmadas y filtros tipo, severidad, fecha, estado → FR-021…FR-026 → T035…T050 _(simulado: T050 E2E en 3 navegadores, 2026-11-24)_
- [x] CHK003 HU-13 · 6 indicadores de negocio y acceso a los paneles técnicos → FR-015…FR-020 → T069…T077
- [x] CHK004 HU-14 · crear, editar rol, desactivar; acceso perdido en ≤ 5 min y auditado → FR-031…FR-033 → T051…T058 _(simulado: T058 E2E — invitar, cambiar rol, desactivar, activar, reenviar, revisión mensual; 3 navegadores, 2026-11-24)_
- [x] CHK005 HU-15 · auditoría completa de solo lectura (UTC, actor, acción, contexto) → FR-037…FR-039 → T078…T081 _(simulado: T081 E2E — filtros por categoría, UUID, correo; acciones en lenguaje claro; 3 navegadores, 2026-11-24)_
- [x] CHK006 HU-19 · reparada, descartada, reabrir, mantener descartada, «Por revisar» → FR-027…FR-030 → T063…T068 _(simulado: T068 E2E — 4 acciones + 409; 3 navegadores, 2026-11-24; RN-07 en simulador igual que TablaModeracion.cs)_
- [x] CHK007 HU-20 · CSV y GeoJSON con filtros, sin seudónimos, auditada → FR-035, FR-036 → T082…T085 _(simulado: T085 E2E — cabecera exacta del contrato 002, GeoJSON por tipo, Recientes; 3 navegadores, 2026-11-24)_
- [x] CHK008 HU-25 · «Olvidé mi contraseña» con respuesta idéntica; restablecer por enlace → FR-013, FR-014 → T030, T031, T059…T062 _(simulado: T062 E2E — verificar, enlace vencido, restablecer, invitación; 3 navegadores, 2026-11-24)_
- [x] CHK009 HU-18b · página del enlace de verificación → FR-014 → T059…T062 _(simulado: T062 E2E, 2026-11-24)_
- [x] CHK010 RF-15 · consulta de la auditoría (y las lecturas que la API audita, D15) → FR-037…FR-039, FR-046 → T078…T081, T055 _(simulado: T081 E2E, 2026-11-24)_
- [x] CHK011 RF-16 · acceso de 5 min, sesión de 8 h, bloqueo → FR-005, FR-007, FR-010 → T015, T023, T028…T033 _(simulado: T032/T033 E2E, 2026-11-24; tiempo real pendiente de entorno desplegado)_
- [x] CHK012 RF-17 · mapa del administrador; filtro de estado abre con `Activa` + `PendienteConfirmacion` → FR-022 → T035, T036, T040, T050 _(simulado: T050 E2E, 2026-11-24)_
- [x] CHK013 RF-18 · indicadores en el panel; técnicos en Grafana → FR-015…FR-017 → T069, T073…T076
- [x] CHK014 RF-19 · usuarios y revisión mensual → FR-031…FR-034 → T051…T058 _(simulado: T058 E2E, 2026-11-24)_
- [x] CHK015 RF-20 · exportación sin seudónimos → FR-035 → T082…T085 _(simulado: T085 E2E, 2026-11-24)_
- [x] CHK016 RF-24 · acciones de RN-07 y «Por revisar» con `MantenerDescartada` → FR-027, FR-028 → T063…T067
- [x] CHK017 RF-32 · recuperación con respuesta idéntica → FR-013 → T030, T031
- [x] CHK018 RF-38 (parte panel) · cerrar sesión → FR-009 → T019, T023, T032 _(simulado: T032 E2E, 2026-11-24)_

## Reglas de negocio

- [x] CHK019 RN-07 · tabla de acciones del administrador (solo ayuda, decide la API) → FR-027, FR-002 → T063, T064
- [x] CHK020 RN-08 · filtro inicial del administrador y tramo demo km 268–335.073 → FR-022, FR-025 → T035, T037
- [x] CHK021 RN-19 · mensaje de bloqueo del panel (423) → FR-005 → T028, T029

## Calidad, decisiones y escenarios

- [ ] CHK022 RNF-08 · HSTS en `panel` → FR-011 → T020, T027, T091 (TLS y SSL Labs de la zona: H-06)
- [ ] CHK023 RNF-09 · HSTS, CSP, X-Frame-Options, X-Content-Type-Options en el panel → FR-011 → T020, T027, T091, T093
- [x] CHK024 RNF-10 · nada en el navegador que vincule cuentas; sin analítica → FR-006, FR-050 → T003, T034 _(simulado: T034 E2E — localStorage, sessionStorage, IndexedDB y cookie vacíos, 2026-11-24)_
- [x] CHK025 RNF-13 · Chrome, Firefox, Edge → FR-004 → T012, T033 _(simulado: T033 E2E ejecutado en Chromium, Firefox y Edge, 2026-11-24)_
- [x] CHK026 RNF-14 · tiempo relativo legible → FR-045 → T014, T047
- [x] CHK027 RNF-26 · aviso «pierde el acceso en máximo 5 minutos»; renovación que respeta la revocación → FR-007, FR-033 → T016, T053
- [x] CHK028 RNF-29 · reconstruir quién hizo qué desde la auditoría → FR-037 → T081 _(simulado: T081 E2E — actor, acción y contexto en lenguaje claro, 2026-11-24)_
- [x] CHK029 RNF-30 · revisión mensual de privilegios visible con su vencimiento → FR-034, FR-018 → T054, T057, T071
- [x] CHK030 ADR-009 · cookie `HttpOnly; Secure; SameSite=Strict`, renovación silenciosa, anti-bot → FR-005…FR-007 → T016, T023, T031
- [ ] CHK031 ADR-010 · Cloudflare Pages y enlace a Grafana → FR-001, FR-017, FR-049 → T076, T091
- [ ] CHK032 ADR-011 · MapLibre GL JS, mismo PMTiles y estilo que la app, por rangos desde R2, atribución OSM → FR-021 → T045, T089
- [x] CHK033 EQ-04 · acceso al panel sin token, expirado o por fuerza bruta → FR-005, FR-007, FR-008 → T016, T032, T033 _(simulado: T032/T033 E2E, 2026-11-24; revocación real pendiente de entorno desplegado)_
- [x] CHK034 `componentes-arquitectonicos.md` §5.1 · 7 pantallas sin lógica de negocio → FR-002 y fases 3–10 → T025, T053, T064

## Decisiones del autor y hallazgos

- [x] CHK035 D6 · el panel abre con «Activa + PendienteConfirmacion» → FR-022 → T035, T050 (SC-001) _(simulado: T050 E2E intercepta la primera petición sin parámetros, 2026-11-24)_
- [x] CHK036 D13 · «Eventos válidos (ayer)»; `kmVia` en lista, franja y detalle → FR-015, FR-019, FR-024 → T069, T070, T040
- [x] CHK037 D14 · «eventos válidos» en indicador y gráfico → FR-015, FR-016 → T069, T073
- [x] CHK038 D15 · lecturas auditadas agrupadas y sin refresco automático → FR-031, FR-039, FR-046 → T022, T055, T079
- [x] CHK039 D16 · rutas de R2 que fija 008 → FR-021 → T007, T045 (H-04)
- [x] CHK040 PO-09 · km en el mapa del panel → FR-024 → T040
- [x] CHK041 PO-12 · filas exportadas en «Recientes» → FR-036 → T083
- [x] CHK042 PO-19 · «Qué pasó» derivado; «por revisar» no es transición → FR-020 → T072
- [x] CHK043 PO-20 · filtro de auditoría por correo → FR-038 → T078, T079
- [x] CHK044 PO-21 · disponibilidad solo como enlace a UptimeRobot → FR-018 → T073
- [x] CHK045 SEG-07 · CSP y X-Frame-Options del panel en `_headers` → FR-011 → T020, T027
- [x] CHK046 SEG-21 · CSRF: JSON + `SameSite`; `Origin` en el servidor → FR-012 → T016 (H-01)

- [x] CHK051 Mejora de acceso 2026-11-28 · ver la contraseña → FR-051 → T097, T098
- [x] CHK052 003 D13 · requisitos con check iguales a los del servidor y recomendaciones que no bloquean → FR-052 → T095, T097, T099
- [x] CHK055 Pedido del autor 2026-11-28 · modo claro y oscuro con botón, sigue al sistema y se recuerda → FR-054, FR-006 → T103–T108
- [x] CHK056 Pedido del autor 2026-11-28 · el mapa vuela a la anomalía elegida y junta las cercanas en grupos con la cantidad → FR-055, FR-056, FR-024 → T109, T110
- [x] CHK057 Pedido del autor 2026-12-02 · implementar el diseño aprobado de las cinco pantallas, sin tocar backend ni contratos → FR-057, FR-054 → T114–T121; ajustes tras la revisión del autor (perfil de altitud del Resumen, Usuarios a 1 366 px) → FR-019, FR-031 → T122–T123; fondo del acceso fluido con zoom y cambio de tema → FR-053 → T124–T126; mapa completo sin que lo tapen las tarjetas → FR-021 → T127; formulario y Cloudflare antes que el paisaje, paisaje fijo de 1280 × 720 → FR-053 → T128
- [x] CHK054 Hallazgo 2026-11-28 · Turnstile al montaje vigente y E2E sin salir a Cloudflare → FR-005, FR-050 → T101, T102
- [x] CHK053 Mejora de acceso 2026-11-28 · tarjeta amplia y paisaje sin imágenes externas → FR-053, FR-050 → T096, T100; fondo animado con foto quieta propia (2026-11-30) → T111–T113

## Constitución (adaptada, propuesta en `research.md`)

- [ ] CHK047 VII · pruebas antes del código; cobertura de `modelo/` ≥ 90 %; CI en cada PR → FR-049 → T009, T090
- [x] CHK048 VIII · archivos < 200 líneas y reloj inyectado → FR-047 → T003, T005
- [ ] CHK049 IX · tipos generados desde los YAML y datos simulados validados → FR-048 → T006, T011, T090
- [ ] CHK050 X · costo cero (Pages, Actions, Turnstile, librerías libres) → FR-049, FR-050 → T091

## Conciliación de seguimiento (2026-11-15)

Se reabrieron 5 marcas que referencian tareas todavía abiertas. Esto no elimina implementación: evita presentar un requisito completo mientras una de sus comprobaciones o entregables sigue pendiente. Véase [cierre.md](../cierre.md).
