// Verifica las cabeceras de seguridad del panel publicado (PANEL_URL; por defecto, producción).
// Reintenta hasta 1 minuto: justo después de subir, Cloudflare aún puede servir la versión anterior.
import { cabecerasFaltantes } from './esperar-cabeceras.mjs'

const URL_PANEL = process.env.PANEL_URL ?? 'https://panel.killauru.pe'

const faltan = await cabecerasFaltantes({
  consultar: async () => (await fetch(URL_PANEL, { method: 'HEAD', cache: 'no-store' })).headers,
  esperar: (ms) => new Promise((listo) => setTimeout(listo, ms)),
})

if (faltan.length > 0) {
  console.error('Faltan cabeceras:', faltan)
  process.exit(1)
}

console.log('✓ Cabeceras de seguridad correctas')
