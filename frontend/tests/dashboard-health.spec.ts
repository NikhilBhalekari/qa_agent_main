import { test, expect } from '@playwright/test'

test('health endpoint and dashboard navigation render live catalog metrics', async ({ page, request }) => {
  const health = await request.get('/api/health')
  expect(health.ok()).toBeTruthy()
  expect(await health.json()).toMatchObject({ status: 'ok', service: 'backend' })

  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Catalog' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()

  await page.getByRole('link', { name: 'Products' }).click()
  await expect(page).toHaveURL(/\/products/)
  await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible()

  await page.getByRole('link', { name: 'Suites' }).click()
  await expect(page).toHaveURL(/\/suites/)
  await expect(page.getByRole('heading', { name: 'Suites' })).toBeVisible()
})
