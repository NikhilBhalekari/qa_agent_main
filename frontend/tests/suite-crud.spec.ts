import { test, expect } from '@playwright/test'

test('suite create and persist under a product, read-back, and delete', async ({ page, request }) => {
  const suffix = Date.now()
  const productName = `Runtime Suite Product ${suffix}`
  const suiteName = `Runtime Suite ${suffix}`

  const productResponse = await request.post('/api/products', {
    data: { name: productName, slug: `runtime-suite-${suffix}`, description: 'Suite test setup' },
  })
  expect(productResponse.ok()).toBeTruthy()
  const product = await productResponse.json()

  await page.goto('/suites')
  await expect(page.getByRole('heading', { name: 'Suites' })).toBeVisible()
  await page.getByRole('button', { name: 'Create Suite' }).click()
  await page.locator('form').locator('select').selectOption(String(product.id))
  await page.getByPlaceholder('Suite name').fill(suiteName)
  await page.getByPlaceholder('Short description').fill('Created by runtime validation')
  await page.locator('form').getByRole('button', { name: 'Create Suite', exact: true }).click()

  await expect(page.getByText(suiteName, { exact: true })).toBeVisible()
  const suitesResponse = await request.get(`/api/suites?product_id=${product.id}`)
  expect(suitesResponse.ok()).toBeTruthy()
  expect((await suitesResponse.json()).some((suite: { name: string }) => suite.name === suiteName)).toBeTruthy()

  const row = page.getByRole('row').filter({ hasText: suiteName })
  page.once('dialog', dialog => dialog.accept())
  await row.getByRole('button').filter({ has: page.locator('svg') }).last().click()
  await expect(page.getByText(suiteName, { exact: true })).toHaveCount(0)

  await request.delete(`/api/products/${product.id}`)
})
