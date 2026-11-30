# Runbook · Inventario de secretos (RNF-34)

Inventario de configuración requerido; su provisión y rotación externas no se verificaron en esta revisión. Ningún secreto debe vivir en el repositorio. Los de la VM están en `deploy/.env` (permisos 600); los de GitHub, en el entorno `produccion`. Todos deben tener una **copia cifrada fuera de la VM** (gestor de contraseñas del autor) y se rotan al menos una vez al año o ante cualquier sospecha.

| Secreto | Dónde | Para qué | Cómo se rota |
|---|---|---|---|
| `KU_PG_SUPERUSUARIO` | `.env` | arranque de la base y respaldo | `ALTER ROLE postgres PASSWORD …` + `.env` |
| `KU_DB_MIGRADOR_PASSWORD` | `.env` | migraciones | `ALTER ROLE killauru_migrador …` |
| `KU_DB_APP_PASSWORD` | `.env` | la API | `ALTER ROLE killauru_app …` + reiniciar la API |
| `KU_JWT_CLAVE_FIRMA` | `.env` | firmar tokens (≥ 32 bytes) | cambiar y reiniciar: todos reinician sesión (también al restaurar, D9) |
| `KU_CORREO_API_KEY` | `.env` | correo transaccional (003) | panel del proveedor |
| `KU_R2_ACCESS_KEY_ID` / `KU_R2_SECRET_ACCESS_KEY` | `.env` | subir respaldos | panel de Cloudflare R2 |
| `KU_BACKUP_CLAVE_PUBLICA` | `.env` | cifrar respaldos | nuevo par con `age-keygen`; la **privada** solo fuera de la VM |
| `KU_GRAFANA_*` | `.env` | telemetría y Alloy | Grafana Cloud → Access Policies |
| `KU_TUNEL_TOKEN` | `.env` | túnel de Cloudflare | Cloudflare Zero Trust → Tunnels |
| `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` | GitHub `produccion` | SSH del despliegue (D10) | Cloudflare Zero Trust → Service Auth |
| `SSH_PRIVATE_KEY` | GitHub `produccion` | SSH del despliegue | nueva llave + `authorized_keys` del usuario `killauru` |
| `KU_URL_PRUEBAS` | GitHub | `carga.yml` | — |

## Cloudflare Access para el SSH del despliegue (T072)

1. Zero Trust → Access → Applications → *Self-hosted* `ssh.<dominio>` (`ssh.killauru.pe`; en la demo, `ssh.killauru.app`) con política **Service Auth** que solo acepta el token de servicio del despliegue.
2. En el túnel, una ruta `ssh.<dominio>` → `ssh://172.30.0.1:22`. La VM sigue sin puertos abiertos.
   *Corregido el 2026-11-29:* antes decía `ssh://localhost:22`, pero `cloudflared` corre en un contenedor y ahí
   `localhost` es el propio contenedor, que no tiene SSH. `172.30.0.1` es la VM vista desde la red `interna` de
   Docker (puerta de enlace de `172.30.0.0/24`, fijada en `docker-compose.yml`); `sshd` de Ubuntu escucha en todas
   las interfaces, así que no hace falta abrir el puerto 22 hacia internet.
3. Usuario `killauru` en la VM, sin contraseña, con la llave pública de `SSH_PRIVATE_KEY` y permiso solo sobre Docker.

## Secretos añadidos por Identidad (003)

- `KU_IDENTIDAD_CLAVE_ROTACION`: mínimo 32 bytes aleatorios, independiente de JWT; deriva sucesores refresh.
- `KU_TURNSTILE_SECRETO`: clave privada del widget del panel, nunca enviada al navegador.
- `KU_CORREO_API_KEY`: API key de Resend con permiso de envío restringido al dominio verificado.

Compose los mapea a Identidad__ClaveRotacion, Identidad__TurnstileSecreto e Identidad__CorreoApiKey.
Rotar la clave HMAC requiere revocar las sesiones existentes; de otro modo no se puede reconstruir el
sucesor de una rotación previa durante la gracia. Tras restaurar, revocar sesiones y rotar siempre JWT.
Conservar las nuevas claves en la copia cifrada del inventario y validar entrega/anti-bot según correo.md.

## Nombres vigentes en GitHub Actions

En la demo (`killauru.app`, 2026-11-30) estos secretos de GitHub se guardaron a nivel de repositorio, no en el entorno `produccion`; los workflows los leen igual.

`cd.yml` lee `SSH_PRIVATE_KEY`, `VM_HOSTNAME`, `VM_USER`, `CF_ACCESS_CLIENT_ID` y `CF_ACCESS_CLIENT_SECRET`. Los nombres con prefijo `KU_CF_ACCESS_*` y `KU_DEPLOY_SSH_KEY` de la planificación inicial no son leídos por ese workflow. Conciliar esa diferencia en el cierre de 001; configurar solo los nombres antiguos no habilita el despliegue. No se cambiaron secretos externos.
