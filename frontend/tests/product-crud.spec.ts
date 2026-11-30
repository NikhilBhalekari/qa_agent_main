import { test, expect } from '@playwright/test'

test('product create, edit, search, read-back, and delete', async ({ page, request }) => {
  const unique = `Runtime Product ${Date.now()}`
  const edited = `${unique} Edited`

  await page.goto('/products')
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible()

  await page.getByRole('button', { name: 'Create Product' }).click()
  await page.getByPlaceholder('Product name').fill(unique)
  await page.getByPlaceholder('e.g. my-product').fill(`runtime-${Date.now()}`)
  await page.getByPlaceholder('Short description').fill('Created by runtime validation')
  await page.locator('form').getByRole('button', { name: 'Create Product', exact: true }).click()

  await expect(page.getByText(unique, { exact: true })).toBeVisible()
  await page.getByPlaceholder('Name or slug…').fill(unique)
  await expect(page.getByText(unique, { exact: true })).toBeVisible()

  const row = page.getByRole('row').filter({ hasText: unique })
  await row.getByRole('button').nth(1).click()
  await page.getByPlaceholder('Product name').fill(edited)
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText(edited, { exact: true })).toBeVisible()

  const readBack = await request.get('/api/products')
  expect(readBack.ok()).toBeTruthy()
  expect((await readBack.json()).some((product: { name: string }) => product.name === edited)).toBeTruthy()

  const editedRow = page.getByRole('row').filter({ hasText: edited })
  page.once('dialog', dialog => dialog.accept())
  await editedRow.getByRole('button').last().click()
  await expect(page.getByText(edited, { exact: true })).toHaveCount(0)
})
