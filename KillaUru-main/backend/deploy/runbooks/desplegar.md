# Runbook · Desplegar

## Primer despliegue (una sola vez, en la VM)

Se siguió para la demo en AWS (2026-11-29/30; ver «Demo en AWS» y «Lo aprendido al desplegar la demo»).
En la producción de R-04 todavía no se ha ejecutado. Antes de ejecutarlo,
completar las puertas de [preparación de la versión](../../../docs/guias/cierre-y-despliegue.md).
Los comandos siguientes se ejecutan desde `/opt/killauru/KillaUru-main/backend/deploy`
con un checkout del SHA que se va a desplegar.

1. VM Oracle A1 (1 OCPU / 6 GB, arm64, Santiago; R-04) con Docker y el repositorio en `/opt/killauru`.
   La imagen de la API se publica para arm64 y amd64, así que el mismo procedimiento sirve en una VM x86
   (ver «Demo en AWS» abajo).
2. Iniciar sesión en GHCR, que es privado: un token clásico de GitHub solo con `read:packages` y
   `docker login ghcr.io -u <usuario-github> --password-stdin` (pegar el token). Sin esto, `docker compose pull api` falla.
3. Copiar `deploy/.env.example` a `deploy/.env` y llenar los secretos (ver `secretos.md`). Nunca subir `.env`.
4. Construir las imágenes locales: `docker compose build postgres backup`.
5. Levantar solo la base: `docker compose up -d postgres`.
6. Arranque de la base como superusuario: `docker compose run --rm --entrypoint /killauru/deploy/migrar.sh migrador --arranque`.
7. Migraciones: `docker compose run --rm migrador` (hace respaldo previo y aplica V0001…).
8. Todo: `./desplegar.sh <sha>`. Termina bien solo si `/health/ready` responde 200.

> El orden es siempre **arranque → migraciones → levantar** (T-BD01): la API nueva arranca sobre un esquema ya migrado.

## Despliegues normales (automáticos, D10)

- Cada unión a `main` con el CI en verde corre `cd.yml`: imagen amd64 + arm64 → `ghcr.io/<cuenta>/killauru-api:<sha>` → SSH por Cloudflare Access → `desplegar.sh <sha>`.
- Configurar y comprobar la protección de `main` (T070): CI obligatorio, sin uniones directas ni *force-push*. El estado remoto no está acreditado por este archivo. Verificar el nombre del check real en GitHub antes de exigirlo.
- A mano, si hiciera falta: `ssh` por Cloudflare Access y `cd /opt/killauru/KillaUru-main/backend/deploy && ./desplegar.sh <sha>`.

## Demo en AWS (sprint 3, 2026-11-29)

Oracle A1 no tenía capacidad en Santiago, así que la demo corre en una EC2 de AWS: `m7i-flex.large` (2 vCPU,
8 GB, **x86**), Ubuntu 24.04, 30 GB cifrados, Ohio (`us-east-2`), sin puertos abiertos salvo SSH desde la IP del
autor mientras se prepara. Dominio de la demo: `killauru.app` (API en `api.killauru.app` por el túnel).
Es una **demostración**, no la producción de R-04: las mediciones de carga hechas ahí no valen como medición
de la VM de 1 OCPU / 6 GB. El procedimiento es el mismo de arriba.

### Un dominio que se cambia con configuración

El dominio no está fijo en el código: pasar de `killauru.app` a `killauru.pe` es cambiar estos valores, sin recompilar.

| Parte | Dónde se pone el dominio | Demo (`killauru.app`) |
|---|---|---|
| Backend | `KU_DOMINIO` en `deploy/.env`: emisor del token, CORS del panel, enlaces y remitente de los correos (`DominioConfigurableTests`) | `KU_DOMINIO=killauru.app` |
| Panel | Variables de GitHub del entorno `produccion` (`panel-deploy.yml`): `VITE_URL_API`, `VITE_URL_CDN`, `VITE_URL_ESTILO_MAPA`, `VITE_URL_PMTILES`, `PANEL_URL`; la CSP se arma con ellas | `https://api.killauru.app`, `https://cdn.killauru.app`… |
| App Android | Variante fija por dominio (`RedSeguraTest`): `release` → `killauru.pe`, `demo` → `killauru.app`. Ninguna lee propiedades: nadie publica un APK que apunte a otro servidor | `./gradlew assembleDemo` (firmada con la llave de depuración, para instalar a mano) |
| CDN (mapa y modelo) | Variable de repositorio `KU_DOMINIO` en `app-datos-r2.yml` y `publicar-modelo.yml`; sin ella, `killauru.pe` | `KU_DOMINIO=killauru.app` |
| R2 (CORS) | `infra/r2-cors.json` admite los dos paneles | ya incluido |

Quedan con `killauru.pe` a propósito: los `type` de los errores (`https://api.killauru.pe/errores/...`), que son
identificadores del contrato y no se visitan, y los correos de ejemplo de las pruebas.

### APK de la demo (2026-11-30)

`cd KillaUru-main/app && ./gradlew --no-watch-fs assembleDemo` → `app/build/outputs/apk/demo/KillaUru-demo.apk`
(apunta solo a `api.killauru.app` y `cdn.killauru.app`). Se reparte por Google Drive, compartido solo con los
correos invitados, junto a su huella; Play Store queda para cuando la app esté estable.

| Versión | Archivo | SHA-256 del APK |
|---|---|---|
| 1.0.0 (versionCode 1) | `KillaUru-demo-1.0.0.apk` (84 MB) | `c6f58d37611ed2c7491b6e1e26e3e89da25fc9b9ab04cd5f2c8ce8c76adacedb` |
| 1.0.1 (versionCode 2) · GPS de Google en alta precisión y «Estado del servicio» con UptimeRobot | `KillaUru-demo-1.0.1.apk` (85 MB) | `2cf60f5052819c4039fdb12b3a3f57f3b4bace5ebcda3c236d576dbcbd2dfec9` |
| 1.0.2 (versionCode 3) · Ajustes muestra el mapa y el modelo en uso; «Términos y privacidad» se abre | `KillaUru-demo-1.0.2.apk` (85 MB) | `c9c29efeaf6c53ac89bf30e31ecda2a8f0c2f5764d70947445d28cb5c5d5aedb` |

- Comprobar antes de instalar (PowerShell): `(Get-FileHash .\KillaUru-demo-1.0.2.apk -Algorithm SHA256).Hash`; debe
  coincidir con la tabla (sin importar mayúsculas).
- Firma: llave de depuración de la PC del autor (certificado SHA-256
  `3b18043cbd1ed8b5df8ef14ca84edae17a3846173d697dda0ec04c43391b8d9e`). Una versión nueva firmada desde otra PC no
  se instala encima: hay que desinstalar la anterior. Para Play Store hará falta una llave de publicación propia.
- Cada versión nueva sube `versionCode` y agrega su fila aquí.

### Lo aprendido al desplegar la demo (2026-11-30)

- **El primer despliegue va a mano** (paso 8 de arriba, en la VM). El túnel de Cloudflare corre dentro del
  compose: mientras no se levanta, `cd.yml` no tiene por dónde entrar y falla con `websocket: bad handshake`.
  Después del primer `./desplegar.sh <sha>` manual, volver a correr el CD y ya despliega solo.
- **Panel Deploy solo publica si lo dispara un Panel CI que vino de un `push`.** Para volver a publicar sin
  cambiar código, abrir en Actions una corrida de Panel CI hecha por *push* y pulsar *Re-run*; lanzar Panel CI a
  mano (*Run workflow*) no publica. Tras publicar, la revisión de cabeceras reintenta hasta 1 minuto, porque
  Cloudflare tarda en servir la versión nueva.
- **Las compilaciones diarias de Protomaps se borran a los pocos días.** Al correr `app-datos-r2.yml` hay que
  poner una fecha reciente en `compilacion` (`AAAAMMDD`); con una vieja falla con 404 (la demo usó `20261128`).
- **Las llaves de R2 se copian enteras.** El ID de acceso tiene 32 caracteres; si rclone dice «length 31»,
  faltó uno al pegar. La llave de respaldos de la VM solo escribe objetos, por eso `respaldar.sh` sube sin revisar
  el bucket (`RCLONE_CONFIG_R2_NO_CHECK_BUCKET`).
- **Secretos y variables de GitHub:** en la demo se pusieron a nivel de repositorio (12 secretos y 9 variables,
  nombres en `secretos.md`), no en el entorno `produccion`.
- **Correo (Resend), arreglado el 2026-11-30.** La demo arrancó con una `KU_CORREO_API_KEY` de relleno y sin
  dominio en Resend: los correos de verificación no salían, sin error visible en la app. Se agregó `killauru.app`
  en Resend (us-east-1, Return-Path `send`, sin seguimiento de clics ni aperturas, que romperían el enlace con
  `#token`) con «Auto configure» de Cloudflare (CNAME `send`, CNAME `rsend`, TXT `resend._domainkey`), se creó una
  clave «Sending access» solo para ese dominio, se puso en `.env` y se reinició solo la API:
  `KU_VERSION=$(docker inspect -f '{{.Config.Image}}' $(docker compose ps -q api) | cut -d: -f2) docker compose up -d api`.
  Los primeros correos de un dominio nuevo pueden caer en Spam.
- **Entrar a la VM sin la IP de casa:** «Conexión de la instancia EC2» desde la consola entra desde
  `3.16.146.0/29` (Ohio); hay que agregar esa regla SSH al grupo de seguridad y quitarla al terminar.
- **Reenviar la verificación:** la app solo ofrece «Reenviar el correo» justo después de registrarse; después se
  hace desde el panel (Usuarios → menú de la fila → «Reenviar verificación»).

## Reglas de migraciones (RNF-18)

- Cada script `V####__descripcion.sql` lleva en su primera línea `-- V#### · descripcion · fase 1|2`.
- Fase 1 = agregar (columnas, tablas, índices). Fase 2 = borrar, **en un despliegue posterior** a la versión que dejó de usarlo. Así la versión anterior siempre funciona con el esquema nuevo y la vuelta atrás es solo cambiar la imagen.

## Identidad: primer administrador (003)

Aplicar V0003 antes de arrancar esta versión y configurar los secretos de Identidad. Generar dos claves
independientes para firma JWT y rotación HMAC. No copiar sus valores a Git, terminal compartida ni tickets.

Validar la composición y ejecutar desde una terminal privada:

```sh
docker compose -f docker-compose.yml -f docker-compose.semilla.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.semilla.yml run --rm --no-deps api crear-admin admin@killauru.pe
```

El override usa `logging.driver=none` para que la consola con el enlace no alimente Docker ni Alloy.
No usar `tee`, redirección a archivos ni una sesión grabada. Canjear la invitación de 24 h en el panel.
El comando no inicia HTTP ni manda correo; audita UsuarioCreado con actor Sistema. Rechaza la ejecución
si ya existe cualquier administrador, incluso invitado o desactivado. No es un mecanismo de recuperación.
La página que canjea el enlace pertenece a 010; en pruebas se usa POST /api/v1/auth/fijar-contrasena.
