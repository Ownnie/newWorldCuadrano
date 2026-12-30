import { expect, test } from '@playwright/test'
import path from 'node:path'

const origins = path.resolve(process.cwd(), 'origins')

async function importVerification(
  page: import('@playwright/test').Page,
  name: string,
  files: { pedidos: string; entregas: string; facturas: string },
) {
  await page.goto('/verifications/new')
  await page.getByLabel('Nombre').fill(name)
  await page.getByLabel('Pedidos').setInputFiles(files.pedidos)
  await page.getByLabel('Entregas').setInputFiles(files.entregas)
  await page.getByLabel('Facturas').setInputFiles(files.facturas)
  await page.getByRole('button', { name: 'Importar verificación' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

test('importa, cierra una diferencia y conserva el historial al recargar', async ({ page }) => {
  const name = `Playwright parcial ${Date.now()}`
  await importVerification(page, name, {
    pedidos: path.join(origins, 'sent/entrega-parcial.csv'),
    entregas: path.join(origins, 'received/entrega-parcial.csv'),
    facturas: path.join(origins, 'invoices/entrega-parcial.csv'),
  })

  await page.getByRole('link', { name: 'PED-200' }).click()
  await expect(page.getByRole('heading', { name: 'PED-200' })).toBeVisible()
  await page.getByLabel('Explicación').fill('La entrega parcial ya fue revisada.')
  await page.getByRole('button', { name: 'Cerrar caso' }).click()
  await expect(page.getByRole('button', { name: 'Reabrir caso' })).toBeVisible()
  await expect(page.getByText('La entrega parcial ya fue revisada.')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Reabrir caso' })).toBeVisible()
  await expect(page.getByRole('list').getByText('Cerrado')).toBeVisible()
  await expect(page.getByText('La entrega parcial ya fue revisada.')).toBeVisible()
})

test('revierte un cierre optimista y conserva la explicación', async ({ page }) => {
  const name = `Playwright reversion ${Date.now()}`
  await importVerification(page, name, {
    pedidos: path.join(origins, 'sent/cantidad-distinta.csv'),
    entregas: path.join(origins, 'received/cantidad-distinta.csv'),
    facturas: path.join(origins, 'invoices/cantidad-distinta.csv'),
  })

  await page.getByRole('link', { name: 'PED-300' }).click()
  await page.getByLabel('Simular fallo al guardar (solo desarrollo)').check()
  await page.getByLabel('Explicación').fill('Intento de cierre para demostrar la reversión.')
  await page.getByRole('button', { name: 'Cerrar caso' }).click()
  await expect(page.getByText('Cerrado', { exact: true })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText('Fallo de demostración.')
  await expect(page.getByText('Abierto', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Explicación')).toHaveValue(
    'Intento de cierre para demostrar la reversión.',
  )

  await page.getByLabel('Simular fallo al guardar (solo desarrollo)').uncheck()
  await page.getByRole('button', { name: 'Cerrar caso' }).click()
  await expect(page.getByRole('button', { name: 'Reabrir caso' })).toBeVisible()
})

test('una búsqueda antigua no pisa el resultado vigente', async ({ page }) => {
  const name = `Playwright busqueda ${Date.now()}`
  await importVerification(page, name, {
    pedidos: path.join(origins, 'sent/mayusculas.csv'),
    entregas: path.join(origins, 'received/mayusculas.csv'),
    facturas: path.join(origins, 'invoices/mayusculas.csv'),
  })

  await page.route('**/api/verifications/*/cases?*', async (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get('search') === 'PED') {
      await new Promise((resolve) => {
        setTimeout(resolve, 1500)
      })
    }
    await route.continue()
  })

  const search = page.getByLabel('Buscar pedido')
  await search.fill('PED')
  await page.waitForTimeout(400)
  await search.fill('ped-600')
  await expect(page.getByRole('link', { name: 'ped-600', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'PED-600', exact: true })).toHaveCount(0)
  await page.waitForTimeout(1800)
  await expect(page.getByLabel('Buscar pedido')).toHaveValue('ped-600')
  await expect(page.getByRole('link', { name: 'ped-600', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'PED-600', exact: true })).toHaveCount(0)
})
