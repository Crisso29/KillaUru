// Escribe src/config/perfilCorredor.ts: la altitud de la PE-28A cada 2 km, para el gráfico del Resumen.
// La vía sale de backend/db/datos/corredor_pe28a.geojson (OpenStreetMap) y la altitud del modelo SRTM de 90 m
// (NASA) que sirve OpenTopoData. Se corre a mano una sola vez: la vía no cambia y así el panel no depende de otro
// servicio en vivo. Uso: node scripts/generar-perfil.mjs
import { readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const VIA = join(import.meta.dirname, '../../backend/db/datos/corredor_pe28a.geojson')
const DESTINO = join(import.meta.dirname, '../src/config/perfilCorredor.ts')
const SERVICIO = 'https://api.opentopodata.org/v1/srtm90m'
const CADA_KM = 2
const RADIO_M = 6371008.8 // el mismo radio con el que el backend midió los 335,073 km
const POR_PEDIDO = 100 // límite del servicio público

/** Distancia entre dos puntos [lon, lat] en km (haversine). */
function distanciaKm([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return (2 * RADIO_M * Math.asin(Math.sqrt(h))) / 1000
}

/** Un punto de la vía cada `CADA_KM`, más el final exacto. */
function muestrear(coordenadas) {
  const muestras = [{ km: 0, punto: coordenadas[0] }]
  let recorrido = 0, siguiente = CADA_KM
  for (let i = 1; i < coordenadas.length; i++) {
    recorrido += distanciaKm(coordenadas[i - 1], coordenadas[i])
    if (recorrido >= siguiente) { muestras.push({ km: siguiente, punto: coordenadas[i] }); siguiente += CADA_KM }
  }
  muestras.push({ km: Math.round(recorrido * 1000) / 1000, punto: coordenadas.at(-1) })
  return muestras
}

async function altitudes(muestras) {
  const resultado = []
  for (let i = 0; i < muestras.length; i += POR_PEDIDO) {
    const lote = muestras.slice(i, i + POR_PEDIDO).map(({ punto: [lon, lat] }) => `${lat},${lon}`).join('|')
    const respuesta = await fetch(`${SERVICIO}?locations=${lote}`).then((r) => r.json())
    if (respuesta.status !== 'OK') throw new Error(JSON.stringify(respuesta))
    resultado.push(...respuesta.results.map((r) => Math.round(r.elevation)))
    await new Promise((listo) => setTimeout(listo, 1100)) // el servicio pide 1 pedido por segundo
  }
  return resultado
}

const via = JSON.parse(readFileSync(VIA, 'utf-8'))
const muestras = muestrear(via.geometry.coordinates) // el archivo es un solo Feature (LineString)
const metros = await altitudes(muestras)
const filas = muestras.map(({ km }, i) => `[${km}, ${metros[i]}]`)
writeFileSync(DESTINO, `// Generado por scripts/generar-perfil.mjs: no editar a mano.
// Altitud de la PE-28A cada ${CADA_KM} km: [km de la vía, metros sobre el mar].
// Vía: OpenStreetMap (ODbL). Altitud: SRTM 90 m (NASA), leída en OpenTopoData. Error típico: unos 16 m.
export const PERFIL_CORREDOR: ReadonlyArray<readonly [number, number]> = [
  ${filas.join(', ')},
]
`)
console.log(`perfil: ${muestras.length} puntos, de ${Math.min(...metros)} a ${Math.max(...metros)} m`)
