// T107 — E2E modo claro y oscuro (FR-054): sigue al sistema, el botón cambia y la elección se recuerda
import { test, expect } from '@playwright/test'
import { abrir, iniciarSesion } from '../ayudas'

const atributoTema = (page: import('@playwright/test').Page) => page.locator('html').getAttribute('data-theme')

test('sin elección, el panel sigue al modo oscuro del sistema', async ({ page }) => {
  // Arrange
  await page.emulateMedia({ colorScheme: 'dark' })

  // Act
  await abrir(page, '/login')

  // Assert
  await expect(page.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'true')
  expect(await atributoTema(page)).toBeNull()
})

test('elegir modo oscuro en el login se mantiene al entrar y al recargar', async ({ page }) => {
  // Arrange
  await page.emulateMedia({ colorScheme: 'light' })
  await abrir(page, '/login')

  // Act
  await page.getByRole('button', { name: 'Modo oscuro' }).click()
  await iniciarSesion(page)
  await page.reload()

  // Assert
  expect(await atributoTema(page)).toBe('dark')
  await expect(page.getByRole('button', { name: 'Modo oscuro' })).toHaveAttribute('aria-pressed', 'true')
})

test('desde el menú lateral se vuelve a modo claro', async ({ page }) => {
  // Arrange
  await page.emulateMedia({ colorScheme: 'dark' })
  await iniciarSesion(page)

  // Act — diseño 2026-12: el selector «Claro | Oscuro» del menú lateral (ya no hay barra superior)
  await page.getByRole('button', { name: 'Modo claro' }).click()

  // Assert
  expect(await atributoTema(page)).toBe('light')
})
