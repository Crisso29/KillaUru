// Fondo vivo del acceso (2026-12-02): con el zoom o una ventana más chica no se vuelve a pintar (eso trababa la
// animación hasta 2 s); se estira lo ya pintado. Y la animación cubre todo el fondo, como la foto, aunque la página baje.
import { test, expect, type Page } from '@playwright/test'
import { abrir } from '../ayudas'

const lienzo = (page: Page) => page.locator('canvas.fondo-vivo-lienzo')

async function abrirConPaisaje(page: Page) {
  await abrir(page, '/login')
  await expect(lienzo(page)).toHaveAttribute('data-listo', 'true', { timeout: 30_000 })
}

/** Cuánto le falta a la animación para cubrir el fondo, como lo cubre la foto (0 = lo cubre entero). */
const faltaCubrir = (page: Page) => lienzo(page).evaluate((nodo) => {
  const caja = nodo.getBoundingClientRect(), fondo = nodo.parentElement!.getBoundingClientRect()
  return Math.max(0, fondo.width - caja.width, fondo.height - caja.height)
})

test('al achicar la ventana el paisaje se estira y no se vuelve a pintar', async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1366, height: 768 })
  await abrirConPaisaje(page)
  const anchoPintado = await lienzo(page).evaluate((nodo) => (nodo as HTMLCanvasElement).width)

  // Act
  await page.setViewportSize({ width: 1200, height: 675 })

  // Assert: el lienzo cambia de tamaño en pantalla, pero sus píxeles son los mismos (no se repintó)
  await expect(lienzo(page)).not.toHaveCSS('width', '1366px')
  expect(await faltaCubrir(page)).toBeLessThan(1)
  expect(await lienzo(page).evaluate((nodo) => (nodo as HTMLCanvasElement).width)).toBe(anchoPintado)
})

test('con zoom alto la página baja, y la animación igual cubre todo el fondo como la foto', async ({ page }) => {
  // Arrange: a 911 × 512 (un portátil al 150 %) la tarjeta no entra y la página baja; antes la animación quedaba
  // del alto de la ventana y se veían dos lunas
  await page.setViewportSize({ width: 911, height: 512 })

  // Act
  await abrirConPaisaje(page)

  // Assert
  expect(await faltaCubrir(page)).toBeLessThan(1)
})

test('mientras se pinta el paisaje, la página nunca se traba más de un cuarto de segundo', async ({ page }) => {
  // Arrange: anota cada tarea que ocupa al navegador más de 50 ms desde que abre la página
  await page.addInitScript(() => {
    const anotadas: number[] = []
    Object.assign(window, { tareasLargas: anotadas })
    new PerformanceObserver((lista) => lista.getEntries().forEach((tarea) => anotadas.push(tarea.duration))).observe({ type: 'longtask', buffered: true })
  })

  // Act: abre el acceso y espera a que el otro tema también esté pintado
  await abrirConPaisaje(page)
  await page.waitForTimeout(4000)

  // Assert: el ayudante pinta aparte; antes había tareas de hasta 0,5 s
  const peor = await page.evaluate(() => Math.max(0, ...(window as unknown as { tareasLargas: number[] }).tareasLargas))
  expect(peor).toBeLessThan(250)
})
