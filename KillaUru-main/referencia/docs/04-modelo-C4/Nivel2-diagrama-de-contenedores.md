# Nivel 2 · Diagrama de Contenedores

> **Proyecto:** KillaUru · **Modelo:** C4 · Nivel 2 de 4 · **Versión:** 3.2 · **Revisión:** 2026-11-30 · **Estado:** Vigente (alineado con `estilo-arquitectonico.md` y ADR-001…ADR-015; despliegue de la demo del sprint 3 en la sección 7.1)
> **Herramienta:** Mermaid en este documento

## 1. Objetivo

Abrir la caja «KillaUru» y mostrar sus **contenedores**: las aplicaciones y almacenes de datos que se ejecutan o persisten por separado, con su tecnología y cómo se comunican.

| Aspecto | Descripción |
|---|---|
| Pregunta que responde | ¿De qué piezas ejecutables se compone KillaUru y cómo se hablan? |
| Qué es un contenedor | Una aplicación o un almacén de datos que se ejecuta o persiste por separado. **No** es lo mismo que un contenedor Docker |
| Qué **no** muestra | Módulos internos (nivel 3) ni clases (nivel 4) |
| Nivel anterior | [`Nivel1-diagrama-de-contexto.md`](Nivel1-diagrama-de-contexto.md) |
| Siguiente nivel | [`Nivel3-diagrama-de-componentes.md`](Nivel3-diagrama-de-componentes.md) |

## 2. Diagrama
![C2: Diagrama de Contenedores del Sistema KillaUru](../../img/fuentes-svg/C2_Contenedores.svg)
```mermaid
flowchart TB
    classDef persona fill:#0F766E,color:#fff,stroke:#0b5a54
    classDef interno fill:#6D28D9,color:#fff,stroke:#4c1d95
    classDef cont fill:#1565C0,color:#fff,stroke:#0d47a1
    classDef datos fill:#1E88E5,color:#fff,stroke:#0d47a1
    classDef infra fill:#475569,color:#fff,stroke:#334155

    COND["👤 Conductor<br/>(sin cuenta o registrado)"]:::persona
    ADM["👤 Administrador"]:::interno

    subgraph CEL["📱 Celular Android"]
        APP["App KillaUru<br/>[Kotlin · Compose · LiteRT · MapLibre]<br/>Detecta, guarda, sincroniza y alerta sin señal"]:::cont
        LOC[("Base local<br/>[Room / SQLite]<br/>eventos · anomalías · recorridos")]:::datos
    end

    subgraph KU["⚙️ KillaUru · VM en la nube (demo: AWS EC2 Ohio · producción: Oracle Cloud ARM)"]
        API["API KillaUru<br/>[ASP.NET Core 10 · monolito modular]<br/>Recibe lotes, aplica las reglas, sirve el mapa"]:::cont
        DB[("Base de datos<br/>[PostgreSQL + PostGIS]<br/>un esquema por módulo")]:::datos
        BK["Tarea de backup<br/>[pg_dumpall --roles-only + pg_dump cifrado · cron 02:00]"]:::cont
        AL["Grafana Alloy<br/>[agente · solo envía]<br/>VM, logs de Docker y hora del último backup"]:::cont
        TUN["cloudflared<br/>[conector del Tunnel]<br/>única entrada desde internet"]:::cont
    end

    PANEL["Panel Admin<br/>[React · MapLibre GL JS · Cloudflare Pages]"]:::cont

    CF["Cloudflare<br/>[DNS · TLS · proxy · caché · Tunnel]"]:::infra
    R2[("Cloudflare R2<br/>cdn.killauru.app (demo) · bucket de backups")]:::infra
    MAIL["Proveedor de correo"]:::infra
    GRAF["Grafana Cloud"]:::infra
    UR["UptimeRobot"]:::infra
    GH["GitHub Actions + GHCR"]:::infra

    COND -- "Usa" --> APP
    ADM -- "Usa (navegador)" --> PANEL
    APP -- "Lee y escribe" --> LOC
    APP -- "Lotes, mapa, sesión · HTTPS/JSON" --> CF
    PANEL -- "Gestión · HTTPS/JSON con cookie" --> CF
    CF -- "Tunnel (sin puertos abiertos)" --> TUN
    TUN -- "HTTP en la red interna" --> API
    APP -- "PMTiles, polilínea y modelo · HTTPS" --> R2
    PANEL -- "PMTiles por rangos HTTP" --> R2
    API -- "SQL · Npgsql (red interna)" --> DB
    API -- "Correos · HTTPS" --> MAIL
    API -- "Telemetría · OTLP" --> GRAF
    UR -- "GET /health/ready" --> CF
    BK -- "pg_dump" --> DB
    BK -- "Backup cifrado · API S3" --> R2
    BK -. "hora del último backup correcto (.prom)" .-> AL
    AL -- "Métricas y logs · HTTPS" --> GRAF
    GH -- "Imagen amd64 + arm64 y despliegue · SSH por Cloudflare Access" --> TUN
```

## 3. Contenedores

| Contenedor | Tecnología | Responsabilidad | Datos que maneja |
|---|---|---|---|
| **App KillaUru** | Kotlin · Jetpack Compose · LiteRT (MLP cuantizado) · MapLibre Native · WorkManager · Hilt · Retrofit · `minSdk` 26 | Sensores a 50 Hz solo con vehículo liviano en movimiento (RN-03, RN-18); clasifica en < 50 ms; guarda y sincroniza (Store-and-Forward); alerta a lo largo de la vía sin señal (RN-16); términos, permisos e indicador de estado | Base local; tokens y permiso local en DataStore cifrado; archivos verificados (PMTiles, polilínea, modelo) |
| **Base local** | Room (SQLite, modo WAL) | Persistencia del celular | `evento` (estados locales), `anomalia` (con su km sobre la vía), `recorrido` (6 meses) |
| **Panel Admin** | SPA React + MapLibre GL JS, estáticos en Cloudflare Pages | Interfaz del administrador. **Sin reglas de negocio**: todo se decide en la API | Solo estado de pantalla; sesión en cookie `HttpOnly; Secure; SameSite=Strict` |
| **API KillaUru** | ASP.NET Core 10 · EF Core + NetTopologySuite · `Channel` · HybridCache (sobre `IMemoryCache`) · OpenTelemetry · Serilog | **Un solo proceso** con 6 módulos (C3): recibe lotes de forma durable e idempotente, aplica las reglas de `09`, sirve el mapa por rol con caché y ETag, gestiona identidad y auditoría | Ninguno propio persistente; caché en memoria por celda y rol |
| **Base de datos** | PostgreSQL + PostGIS | Persistencia y consultas espaciales. Esquemas `identidad`, `ingesta`, `anomalias`, `auditoria`, `dashboard` | Ver `diseño-interno-de-modulos.md`, sección 3 |
| **Tarea de backup** | Contenedor con `pg_dumpall --roles-only` + `pg_dump` + cifrado, programado a diario (02:00); al terminar bien escribe la hora en un archivo `.prom` que lee Alloy | Backup cifrado fuera de la VM (RNF-07) y `pg_dump` antes de cada migración (RNF-18) | Ninguno propio |

> **La caché no es un contenedor:** vive dentro del proceso de la API. Si hubiera más de una instancia (S-03), Redis aparecería como contenedor y como nivel 2 de HybridCache, sin cambiar el código.

## 4. Sistemas externos

| Sistema | Uso | Desde |
|---|---|---|
| **Cloudflare** | DNS, TLS (HSTS en todos los subdominios), proxy, caché de borde **solo para respuestas anónimas**, Tunnel, Pages | App y panel → API |
| **Cloudflare R2** | `cdn.<dominio>` (demo: `cdn.killauru.app`): PMTiles, polilínea, modelos TFLite y sus manifiestos con SHA-256; *bucket* privado de backups | App, panel y tarea de backup |
| **Proveedor de correo** | Verificación y recuperación | Solo la API (módulo Identidad y Accesos) |
| **Grafana Cloud** | Telemetría y alertas (plan gratuito, sin tarjeta): disco > 80 %, tarea > 26 h | API y Grafana Alloy |
| **GitHub Actions + GHCR** | CI en cada PR; al unir a `main`, imagen amd64 + arm64 `ghcr.io/<cuenta>/killauru-api:<sha>` y despliegue automático (`desplegar.sh <sha>`) | Repositorio y VM |
| **UptimeRobot** | Monitoreo y página de estado pública | Hacia la API |

## 5. Relaciones

| Origen | Destino | Qué viaja | Protocolo |
|---|---|---|---|
| App | API | `POST /api/v1/anomalies/batch` (≤ 50 eventos), `GET /api/v1/anomalies` (mapa, `updatedSince`), sesión | HTTPS/JSON a través de Cloudflare |
| App | R2 | Mapa base, polilínea y modelo (solo Wi-Fi o con permiso del usuario) | HTTPS, descarga reanudable |
| Panel | API | Gestión, mapa con filtros, moderación, exportación, auditoría | HTTPS/JSON con cookie |
| API | Base de datos | Lecturas y escrituras por módulo | TCP 5432 en la red interna de Docker |
| API | Proveedor de correo | Correos transaccionales | HTTPS |
| API | Grafana Cloud | Métricas, trazas y logs | OTLP/HTTPS |
| Grafana Alloy | Grafana Cloud | Métricas de la VM, logs de Docker y métrica del backup | HTTPS |
| UptimeRobot | API | `GET /health/ready` | HTTPS |
| Tarea de backup | BD y R2 | `pg_dump` cifrado | Red interna y API S3 |

## 6. Flujo principal: del sensor al mapa

1. La **App** detecta una ventana con el modelo local y guarda el evento en la **Base local** como `PENDING`, con la hora del GPS.
2. Con señal, envía hasta 50 eventos, los más antiguos primero.
3. La **API** evalúa cada evento con las reglas de recepción (RN-11), guarda los aceptados en `evento_recibido` con **un solo `INSERT`** y recién entonces responde 200 con el resultado por evento.
4. Los trabajadores de la API procesan cada evento en su propia transacción, con bloqueo por celda: plausibilidad, agrupación, confirmación y clasificación (RN-05…RN-15).
5. Después del *commit* se publica `AnomaliaCambiada`; la caché del mapa invalida esa celda.
6. La App pide `updatedSince` y recibe altas y **bajas**; actualiza su copia y su `km` sobre la vía para las alertas.

## 7. Despliegue

| Nodo | Contenido | Notas |
|---|---|---|
| **VM Oracle Cloud ARM (Always Free, Santiago)** | `docker compose` de producción: `api`, `postgres` (volumen persistente), `cloudflared`, `backup`, `alloy` (imagen oficial `grafana/alloy`, fija por versión); `restart: unless-stopped`, `healthcheck`, límites por contenedor y rotación de logs (`json-file`, `max-size: 10m`, `max-file: 3`). VM A1 de 1 OCPU / 6 GB (R-04) | Sin puertos abiertos: todo entra por el Tunnel (ADR-010) |
| Misma VM, bajo demanda | `docker compose` de pruebas («killauru-pruebas»): BD propia, volumen aparte y datos sintéticos, con límites (`cpus: 2`, `mem_limit: 6g` para API + BD) | Simulacros y pruebas de carga y estrés (k6 corre fuera de la VM, en horario de poco tráfico); se apaga al terminar (R-11) |
| **Cloudflare** | Pages (panel), R2 (archivos y backups), caché de borde | Plan gratuito |
| **Celular** | APK de la app | Sin Play Store en el MVP (S-02) |

### 7.1 Despliegue de la demo del sprint 3 (2026-11-30)

Oracle A1 no tenía capacidad en Santiago, así que la demo corre en **AWS** con el mismo `docker compose`
(la imagen de la API se publica para amd64 y arm64). Es una **demostración**: la producción de R-04 sigue
prevista en Oracle con el dominio `killauru.pe`. Cambiar de dominio es configuración (`KU_DOMINIO`), no código.

```mermaid
flowchart LR
    classDef nodo fill:#1565C0,color:#fff,stroke:#0d47a1
    classDef infra fill:#475569,color:#fff,stroke:#334155
    classDef persona fill:#0F766E,color:#fff,stroke:#0b5a54

    ADM["👤 Administrador<br/>(navegador)"]:::persona
    CEL["📱 Celular<br/>APK variante demo"]:::persona

    subgraph CFL["Cloudflare · dominio killauru.app"]
        PAGES["Pages<br/>panel.killauru.app"]:::infra
        EDGE["DNS · TLS · Tunnel<br/>api.killauru.app"]:::infra
        ACC["Access<br/>ssh.killauru.app (solo token de servicio)"]:::infra
        CDN[("R2 killauru-cdn<br/>cdn.killauru.app")]:::infra
        RES[("R2 killauru-respaldos<br/>privado")]:::infra
        TS["Turnstile<br/>anti-robots del login"]:::infra
    end

    subgraph AWS["AWS EC2 · Ohio (us-east-2) · m7i-flex.large · Ubuntu 24.04"]
        direction TB
        CFD["cloudflared"]:::nodo
        API2["api (.NET 10)"]:::nodo
        PG[("postgres + PostGIS")]:::nodo
        BK2["backup"]:::nodo
        AL2["alloy"]:::nodo
    end

    GH2["GitHub Actions + GHCR"]:::infra
    GRAF2["Grafana Cloud"]:::infra

    ADM --> PAGES
    ADM -- "HTTPS/JSON con cookie" --> EDGE
    CEL -- "HTTPS/JSON" --> EDGE
    ADM -- "mapa por rangos" --> CDN
    CEL -- "mapa y modelo" --> CDN
    EDGE --> CFD
    CFD --> API2
    API2 --> PG
    BK2 --> PG
    BK2 -- "pg_dump cifrado" --> RES
    AL2 --> GRAF2
    API2 -- "OTLP" --> GRAF2
    GH2 -- "despliegue por SSH" --> ACC
    ACC --> CFD
    GH2 -- "panel estático" --> PAGES
    GH2 -- "mapa base" --> CDN
```

| Pieza | Proveedor y servicio | Dirección o detalle |
|---|---|---|
| Servidor | AWS EC2 `m7i-flex.large` (2 vCPU, 8 GB, x86), Ubuntu 24.04, 30 GB cifrados, Ohio | Sin puertos abiertos a internet: todo entra por el Tunnel |
| API + base de datos + respaldos + telemetría | `docker compose` en la VM: `api`, `postgres`, `backup`, `alloy`, `cloudflared` | `https://api.killauru.app` (`/health/ready`) |
| Panel de administración | Cloudflare Pages | `https://panel.killauru.app` |
| Mapa base y corredor | Cloudflare R2 + dominio propio | `https://cdn.killauru.app/mapa/manifiesto.json` |
| Respaldos | Cloudflare R2, bucket privado `killauru-respaldos` | Cifrados con `age`; la llave privada nunca está en la VM |
| Acceso para desplegar | Cloudflare Access (token de servicio) + Tunnel | `ssh.killauru.app` |
| CI/CD | GitHub Actions + GitHub Container Registry | CI en cada cambio; al unir a `main`, imagen y despliegue automático |
| Telemetría | Grafana Cloud (plan gratuito) | Métricas, trazas y logs |

Procedimiento paso a paso y lo aprendido: `KillaUru-main/backend/deploy/runbooks/desplegar.md`.

Pasos de un despliegue (automático desde GitHub Actions al unir a `main`, con `desplegar.sh <sha>`): `pg_dump` → migraciones (rol `killauru_migrador`, `ON_ERROR_STOP`) → `docker compose up -d` con el nuevo *tag* → espera `/health/ready`. El primer despliegue corre antes `V0000__arranque.sql` como superusuario. El rollback es `desplegar.sh <sha-anterior>`, porque las migraciones son en dos fases (RNF-18).

## 8. Seguridad entre contenedores

| Frontera | Control |
|---|---|
| Internet → API | Cloudflare Tunnel, TLS, HSTS; límite de tasa con la IP real (`CF-Connecting-IP`) (RNF-11) |
| App → API | JWT de 5 min; `con_sesion` la decide el servidor por el token; el alcance por rol lo recorta el servidor (RNF-27) |
| Panel → API | Cookie `HttpOnly; Secure; SameSite=Strict`, CSP (RNF-09) |
| API → BD | Red interna; rol `killauru_app` sin permisos de DDL ni de borrar la auditoría |
| Secretos | Variables de entorno fuera del repositorio, con copia cifrada fuera de la VM (RNF-34) |

## 9. Atributos de calidad y su contenedor responsable

| Atributo | Meta | Contenedor | Táctica |
|---|---|---|---|
| Offline (AC-01) | 5 h sin señal, 7 días de pendientes | App + Base local | Store-and-Forward, copia local con bajas |
| Confiabilidad (AC-02) | Ningún evento aceptado perdido | API + BD | 200 tras el *commit*, idempotencia, barredor |
| Rendimiento móvil (AC-03) | < 50 ms, ≤ 5 %/h | App | Prefiltro de energía, sensores en lote |
| Seguridad (AC-04) | Recorte por rol al 100 % | API + Cloudflare | RBAC, caché por rol, Tunnel |
| Escalabilidad (AC-06) | 300 dispositivos, p95 < 250 ms | API + BD | Cola acotada, trabajadores, índices parciales, caché con ETag |
| Observabilidad (AC-07) | Alertas antes que los usuarios | API + Grafana + UptimeRobot | `/health/live` y `/health/ready`, OTLP |
| Costo (AC-09) | ≤ US$ 10/mes | Todos | Planes gratuitos, una VM |

## 10. Leyenda

| Elemento | Color | Hex |
|---|---|---|
| Usuario externo | Verde azulado | `#0F766E` |
| Personal interno | Violeta | `#6D28D9` |
| Contenedor | Azul | `#1565C0` |
| Almacén de datos | Azul claro (cilindro) | `#1E88E5` |
| Sistema externo | Gris pizarra | `#475569` |

## 11. Trazabilidad

- **Jira:** `KU-xx` — Diagrama y documentación C2 *(completar con el ID real)*
- **Épica:** `[EPIC-04] Documentación: Modelo C4`
- **Fuentes:** `arquitectura-inicial.md`, `estilo-arquitectonico.md`, ADR-003, ADR-005, ADR-006, ADR-010, ADR-011, ADR-014
