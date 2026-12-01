// Genera las fotos quietas del fondo del acceso (noche y día) con el mismo código que la animación.
// Uso, con el panel corriendo en modo desarrollo (npm run dev):  node scripts/generar-fotos-fondo.mjs http://localhost:5173
// Hay que volver a generarlas cada vez que cambie el dibujo de `src/compartido/ui/paisaje/vivo/`.
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:5173'
const destino = 'src/compartido/ui/paisaje/vivo/fotos'
const navegador = await chromium.launch()
const pagina = await navegador.newPage()
// Una ruta sin fondo animado, para que nada más use el estado de la escena mientras se pinta la foto
await pagina.goto(`${base}/foto-del-fondo`)
for (const modo of ['noche', 'dia']) {
  const url = await pagina.evaluate(async (modoFoto) => {
    const { pintarFoto } = await import('/src/compartido/ui/paisaje/vivo/foto.ts')
    return (await pintarFoto(modoFoto, 1920, 1080)).toDataURL('image/webp', 0.62)
  }, modo)
  writeFileSync(`${destino}/${modo}.webp`, Buffer.from(url.split(',')[1], 'base64'))
  process.stdout.write(`${modo}.webp listo\n`)
}
await navegador.close()
