# Estilo Arquitectónico

> **Proyecto:** KillaUru · **Versión:** 2.2 · **Revisión:** 2026-10-21 · **Estado:** Vigente (alineado con ADR-001…ADR-015)
> **Relacionados:** `arquitectura-inicial.md`, `enfoque-arquitectonico.md`, `componentes-arquitectonicos.md`, `06-driver-arquitectonicos.md`, `07-decisiones-arquitectonicas.md`

## 1. ¿Qué es un estilo arquitectónico?

Un estilo arquitectónico define la forma global en que se organiza y despliega un sistema. No describe qué hace el sistema, sino cómo se estructura y cómo se relacionan sus partes. Condiciona los módulos, las tecnologías, el despliegue y la capacidad de evolución.

## 2. Estilo seleccionado

KillaUru combina **un estilo principal y tres estilos de apoyo**:

| Estilo | Dónde se aplica | Por qué |
|---|---|---|
| **Monolito modular** *(principal)* | Backend: un único proceso ASP.NET Core 10 con 6 módulos (*bounded contexts*) | Una sola persona, 6–8 semanas, recursos mínimos (DA-06, DA-12) |
| **Capas por módulo (Clean Architecture)** | Dentro de cada módulo: Domain, Application, Adapters, Infrastructure | Reglas de negocio independientes de frameworks (ADR-002) |
| **Offline-first con Store-and-Forward** | App Android y protocolo de sincronización | Más del 50 % del corredor no tiene señal (DA-01, DA-02) |
| **Edge AI** | Clasificación en el dispositivo con TFLite | Sin internet y en < 50 ms (DA-03, DA-04) |

> **Capas = organización lógica interna. Monolito = unidad de despliegue.**

Se apoya además en dos mecanismos de comunicación:

- **Cliente-servidor REST/JSON** entre app/panel y la API.
- **Procesamiento asíncrono interno ligero** (tabla de recepción + `Channel` + `BackgroundService`) para absorber ráfagas de sincronización (DA-05). No usa broker externo.

### 2.1 ¿Por qué monolito modular?

| Razón | Explicación |
|---|---|
| **Un solo desarrollador** | No hay equipo que paralelice servicios; la complejidad operacional debe ser mínima (R-09) |
| **Plazo académico** | Con 6 a 8 semanas, un monolito se despliega con un solo comando (R-10, RNF-17) |
| **Presupuesto cero** | Un proceso consume menos memoria en Oracle ARM Free Tier que varios servicios (R-04, DA-08) |
| **Evolución ordenada** | Contratos públicos entre módulos desde el inicio: cada módulo puede extraerse sin reescribir su lógica (DA-09) |

### 2.2 Estilos evaluados y descartados

| Estilo | Motivo del descarte |
|---|---|
| Microservicios | Complejidad operacional inviable para una persona (ADR-001) |
| Monolito tradicional sin módulos | Se vuelve difícil de mantener y no permite evolucionar a servicios |
| Clasificación en el servidor (señal cruda) | Requiere internet permanente y latencia inaceptable (ADR-004) |
| Broker externo (RabbitMQ, Kafka) | Costo y operación inviables; la tabla de recepción cubre la durabilidad (ADR-005) |
| Redis como caché | Un contenedor más que operar; `IMemoryCache` basta con una instancia (ADR-006) |
| App híbrida (Flutter, React Native) | Se requiere acceso directo a sensores a 50 Hz (R-01) |
| *Event sourcing* / CQRS completo | Complejidad desproporcionada; se usan puertos de lectura y escritura separados dentro del mismo proceso |

## 3. Diagrama de estilo (módulos y reglas de dependencia)

```mermaid
flowchart TD
    classDef cliente fill:#1565C0,color:#fff,stroke:#0d47a1
    classDef host fill:#0D47A1,color:#fff,stroke:#082a66
    classDef modulo fill:#A9C9F5,color:#0F2744,stroke:#1565C0
    classDef compartido fill:#E3F2FD,color:#0F2744,stroke:#1565C0,stroke-dasharray: 4 3
    classDef datos fill:#1E88E5,color:#fff,stroke:#0d47a1

    APP["App Android<br/>offline-first · Edge AI"]:::cliente
    PANEL["Panel Admin<br/>SPA"]:::cliente

    subgraph BACKEND["⚙️ BACKEND · Monolito modular (.NET 10)"]
        HOST["API REST (host)<br/>JWT/RBAC · rate limiting · logs · /health/live · /health/ready"]:::host

        subgraph NEGOCIO["Módulos (cada uno con Domain · Application · Adapters · Infrastructure)"]
            ID["Identidad y Accesos"]:::modulo
            ING["Ingesta"]:::modulo
            ANO["Anomalías"]:::modulo
            MAPA["Consulta de Mapa"]:::modulo
            DASH["Dashboard"]:::modulo
            AUD["Auditoría"]:::modulo
        end

        SHARED["Shared<br/>Kernel mínimo · IPublicadorEventos · IMetricas · TimeProvider"]:::compartido
    end

    DB[("PostgreSQL + PostGIS<br/>un solo motor")]:::datos

    APP -- "HTTPS/JSON" --> HOST
    PANEL -- "HTTPS/JSON" --> HOST
    HOST --> ID
    HOST --> ING
    HOST --> ANO
    HOST --> MAPA
    HOST --> DASH
    HOST --> AUD

    ING -- "Contracts" --> ANO
    MAPA -- "Contracts (lectura)" --> ANO
    DASH -- "Contracts (lectura)" --> ANO
    DASH -- "Contracts (lectura)" --> ID
    ID -- "Contracts" --> AUD
    ANO -- "Contracts" --> AUD

    ING --> DB
    ANO --> DB
    ID --> DB
    AUD --> DB
    DASH --> DB
    NEGOCIO -.-> SHARED
```

> Solo el **dueño** de cada tabla escribe en ella (`ING`, `ANO`, `ID`, `AUD`, `DASH`). El módulo que solo lee (`MAPA`) lo hace **a través del contrato** del dueño, no con SQL propio.

## 4. Reglas fundamentales

Estas reglas no son sugerencias: mantienen el sistema ordenado conforme crece. Las 1 a 4 y 12 se verifican con pruebas de arquitectura en cada build (RNF-28).

| # | Regla | Motivo | Cómo se verifica |
|---|---|---|---|
| 1 | **Regla de dependencia hacia adentro.** Adapters → Application → Domain; Infrastructure implementa los puertos de Application y conoce Domain. Los controladores no usan Domain ni exponen entidades. | Orden predecible y testeable | Pruebas de arquitectura |
| 2 | **Aislamiento entre módulos.** Un módulo usa a otro **solo** mediante su carpeta `Contracts/`. | Un cambio interno no rompe a los demás (DA-09) | Pruebas de arquitectura |
| 3 | **Un dueño por tabla.** Un esquema de PostgreSQL y un `DbContext` por módulo; solo el dueño escribe; los demás leen por su contrato; sin llaves foráneas entre esquemas. | Independencia de los datos; extraer un módulo es mover su esquema | Pruebas de arquitectura (RNF-28) |
| 4 | **Sin ciclos entre módulos.** Las dependencias forman un grafo acíclico. | Evita acoplamiento circular (ADR-009 eliminó el de Autenticación ↔ Usuarios) | Pruebas de arquitectura |
| 5 | **Dominio sin dependencias externas.** Nada de ASP.NET, EF Core ni SDKs en `Domain/`. | RN-11 y RN-12 se prueban sin infraestructura | Pruebas de arquitectura |
| 6 | **Despliegue único.** Un proceso API, una BD, `cloudflared` y el agente Grafana Alloy (solo envía telemetría); sin orquestación de múltiples servicios en v1.0. | R-09, RNF-17 | `docker compose up -d` |
| 7 | **Ingesta durable.** El HTTP 200 se responde **solo tras el *commit*** en `evento_recibido`; el procesamiento es asíncrono e idempotente por `eventoId`. | RNF-06, DA-02 | EQ-02, EQ-09 |
| 8 | **El servidor decide el acceso.** RBAC y recorte por rol se aplican en la API; la app no es frontera de seguridad. | R-07, DA-10 | EQ-04, EQ-11 |
| 9 | **Offline-first.** La app nunca depende de la red para detectar, guardar, mostrar el mapa descargado ni alertar. | R-08, DA-01 | EQ-01 |
| 10 | **Privacidad por diseño.** Seudónimo rotativo, purga a 72 h en reportes y copia de recepción, historial solo local, exportación sin seudónimos, `con_sesion` sin guardar quién. | R-06, DA-07 | EQ-04 |
| 11 | **Una integración externa por módulo.** El proveedor de correo se integra solo desde Identidad y Accesos, mediante un adaptador. | Fácil de reemplazar | Revisión de código |
| 12 | **Umbrales por configuración, reloj inyectado.** Ninguna regla de negocio (`09-reglas-de-negocio.md`) usa constantes ni `DateTime.UtcNow`. Todas las ventanas usan la **hora de detección** del evento (RN-05). Día local con desfase fijo UTC−5. | Calibrar con el piloto sin tocar código (S-04) | Pruebas con `FakeTimeProvider` |
| 13 | **Evolución controlada.** Un módulo se extrae como servicio sin tocar a los demás, porque sus contratos ya existen. Candidatos: Ingesta y Consulta de Mapa. | DA-09 | — |

## 5. Tácticas por atributo de calidad

| Atributo | Táctica arquitectónica | Dónde vive |
|---|---|---|
| AC-01 Disponibilidad offline | Store-and-Forward, mapa base, polilínea y anomalías locales con bajas incrementales, permiso local (RN-21) | App: Buffer, Mapa, Proximidad, Sesión |
| AC-02 Confiabilidad del dato | Ingesta durable, resultado por evento (un evento malo no rechaza el lote), idempotencia, conciliación aceptados = procesados + descartados + pendientes, defensas por contenido (ADR-015) | Ingesta; tabla `evento_recibido`; Anomalías |
| AC-03 Rendimiento en móvil | Edge AI con modelo cuantizado y medido con RNF-35; ahorro con batería baja que conserva las alertas (RN-22) | App: Detector, Sensores |
| AC-04 Seguridad y privacidad | Seudónimo rotativo, purga a 72 h, RBAC en servidor, caché de borde solo para anónimos, Tunnel, CSP/HSTS, bloqueo progresivo (RN-19), secretos fuera de la VM (RNF-34) | Identidad y Accesos, API REST, Anomalías, Consulta de Mapa |
| AC-05 Mantenibilidad | Módulos aislados, pruebas de arquitectura, umbrales por configuración | Todos los módulos |
| AC-06 Escalabilidad y rendimiento del servidor | Cola por lote, serialización por celda geográfica, caché por celdas, caché de borde con ETag | Ingesta, Anomalías, Consulta de Mapa, Cloudflare |
| AC-07 Observabilidad | `/health/live` y `/health/ready`, OpenTelemetry, logs estructurados; alertas de degradación, disco, tareas programadas y acciones de riesgo | API REST, Grafana Cloud |
| AC-08 Usabilidad | Detección pasiva en servicio en primer plano; alerta sonora que no exige mirar la pantalla (RN-20); indicador de estado (RF-36) | App: Sensores, Proximidad |
| AC-09 Costo operativo | Planes gratuitos, un solo servidor, sin brokers ni Redis, telemetría con muestreo y sin tarjeta, alertas de presupuesto | Toda la infraestructura (ADR-010, ADR-014) |

## 6. Stack tecnológico

| Componente | Tecnología | Justificación |
|---|---|---|
| App móvil | Kotlin + corrutinas · **Jetpack Compose** · **Room** (SQLite) · **WorkManager** · servicio en primer plano (tipo `location`) · **Hilt** · **Retrofit + OkHttp** con kotlinx.serialization · **LiteRT** (antes TensorFlow Lite, MLP cuantizado) · **MapLibre Native** con PMTiles · **DataStore + Android Keystore** · `minSdk` 26 (Android 8.0) | Stack oficial de Google y gratuito; sensores a 50 Hz, inferencia local < 50 ms, sincronización resistente a reinicios y mapa offline en celulares de gama baja (R-01, ADR-003, ADR-004, ADR-011) |
| Backend | ASP.NET Core 10 · .NET Channels · HybridCache (nivel 1 `IMemoryCache`) · rate limiting integrado · `TimeProvider` | Tecnología del autor (R-02) y procesamiento asíncrono nativo |
| Acceso a datos | EF Core + NetTopologySuite · Npgsql | Una sola ruta de datos (ADR-012) |
| Persistencia (ADR-014) | SQL relacional (PostgreSQL) · documental (`JSONB`) · SQL embebido (SQLite en el celular) · objetos (R2) · clave-valor (`IMemoryCache`) | Cada dato en el almacén que mejor encaja, sin servicios nuevos |
| Base de datos | PostgreSQL + PostGIS · columna `geography(Point, 4326)` · índice GiST · bloqueos consultivos por celda | Consultas espaciales y serialización por zona (R-03) |
| Panel web | React · **MapLibre GL JS** con el mismo PMTiles y estilo que la app | Un solo mapa base y una sola librería de mapas en todo el sistema (ADR-011) |
| Hosting del panel y mapa base | Cloudflare Pages (panel) y **Cloudflare R2** para el mapa base PMTiles (Pages no admite archivos de más de 25 MiB) | Costo cero y sin servidor propio (ADR-010, ADR-011) |
| Infraestructura | Docker Compose en Oracle Cloud ARM (A1 de 1 OCPU / 6 GB, Always Free, con límites por contenedor; R-04) · `cloudflared` | Un comando levanta todo; origen sin puertos abiertos |
| CI/CD | **GitHub Actions**: en cada PR, build, pruebas y cobertura ≥ 90 % del dominio; al unir a `main`, imagen arm64 en **GitHub Container Registry (GHCR)** con etiqueta = commit y despliegue automático a la VM por SSH a través de Cloudflare Access (respaldo → migraciones → `docker compose up -d`); volver atrás = desplegar la etiqueta anterior | Despliegue repetible sin abrir puertos (RNF-17, RNF-18, RNF-28) |
| Borde | Cloudflare Free: DNS, TLS, proxy, caché de borde, Tunnel | TLS, A+ en SSL Labs y origen oculto (RNF-08) |
| Observabilidad | OpenTelemetry (.NET 10) · Serilog (JSON) · **Grafana Cloud, plan gratuito, sin tarjeta** · contenedor **Grafana Alloy** (disco, CPU y memoria de la VM, logs de Docker con rotación y hora del último backup correcto) · UptimeRobot Free con su página de estado pública · `/health/live` y `/health/ready` | Métricas, trazas, logs y alertas sin código hecho a mano y con costo cero (RNF-20…22, RNF-32) |
| Backups | `pg_dumpall --roles-only` + `pg_dump` cifrados a Cloudflare R2 (fuera de la VM), retención de 30 días; `pg_dump` adicional antes de cada migración; clave de cifrado guardada fuera (RNF-34); simulacros en el entorno de pruebas (R-11) | RNF-07, RNF-18, RNF-24 |
| Correo transaccional | Proveedor con plan gratuito o costo marginal (p. ej. Amazon SES, Brevo o Resend), detrás del adaptador `IEnviadorCorreo` | Verificación de correo y recuperación de contraseña en v1.0 (HU-18b, HU-25); el plan gratuito de SendGrid ya no existe (RS-04) |
| Pruebas | xUnit · NSubstitute · `FakeTimeProvider` · Testcontainers (PostgreSQL + PostGIS) · `WebApplicationFactory` · NetArchTest · coverlet · BannedApiAnalyzers · **k6** (carga, picos, estrés, resistencia y caos, fuera de la VM contra el entorno de pruebas) | Estrategia por capas (ver `enfoque-arquitectonico.md`) |

> **Riesgos de la infraestructura gratuita:** ver RS-01…RS-06 en `05-restricciones.md` (y los riesgos del dominio RS-07 y RS-08). En particular, comprobar que PostGIS tenga imagen arm64 y confirmar las condiciones vigentes de Oracle, UptimeRobot y del proveedor de correo.

## 7. Camino de evolución

| Disparador | Cambio | Qué no cambia |
|---|---|---|
| Más de una instancia del backend (supuesto S-03) | Migrar la caché a Redis y la cola a un mecanismo compartido | Contratos y reglas de dominio |
| Carga de lectura del mapa creciente | Extraer **Consulta de Mapa** como servicio de solo lectura | Resto de módulos |
| Carga de escritura creciente | Extraer **Ingesta** (con su tabla de recepción) | Anomalías |
| Empresas y Autoridad Vial (v1.5+/v2.0+) | Nuevos roles y una *fachada* de API comercial de **analítica de tramos** (histórico de 2 años, RN-10) | Módulos existentes |
| Vehículos pesados y motos | Otro modelo entrenado con sus datos, distribuido por el canal de RF-33 (S-06) | Contrato de ingesta y reglas del servidor |
| Notificaciones desde el servidor (v1.5+) | Nuevo adaptador de salida (patrón *Observer*) | Alertas locales de la app |
| Reglas distintas por versión de modelo | Umbrales por `modeloVersion` | Contrato de ingesta |