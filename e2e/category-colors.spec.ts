import { expect, test } from '@playwright/test'
import { mockAuthenticatedSession } from './fixtures/auth'
import { sampleAnalytics, sampleDashboard } from './fixtures/mocks'

const color = '#e879f9'
const category = { ...sampleAnalytics.categoryBreakdown[0]!.category, color, iconKey: 'food' }

for (const dark of [false, true]) {
  test(`category colors stay consistent in ${dark ? 'dark' : 'light'} mode`, async ({ page }) => {
    await mockAuthenticatedSession(page, {
      dashboard: { ...sampleDashboard, categoryBreakdown: [{ ...sampleDashboard.categoryBreakdown[0]!, category }] },
      analytics: {
        ...sampleAnalytics,
        categoryBreakdown: [{ ...sampleAnalytics.categoryBreakdown[0]!, category }],
        categoryChanges: {
          ...sampleAnalytics.categoryChanges,
          increased: [{ ...sampleAnalytics.categoryChanges.increased[0]!, category }],
        },
      },
    })
    await page.goto('/')
    await page.evaluate((isDark) => document.documentElement.classList.toggle('dark', isDark), dark)
    const slice = page.locator('[data-chart="category-share"] .recharts-pie-sector path').first()
    await expect(slice).toHaveAttribute('fill', color)
    await expect(page.locator('[data-chart="category-share"] li > span').first()).toHaveCSS('background-color', 'rgb(232, 121, 249)')
    await page.goto('/reports')
    await page.evaluate((isDark) => document.documentElement.classList.toggle('dark', isDark), dark)
    await expect(slice).toHaveAttribute('fill', color)
    const bars = page.locator('[data-chart="category-changes"] .recharts-bar-rectangle path')
    await expect(bars.first()).toHaveAttribute('fill', color)
    await expect(bars.first()).toHaveAttribute('fill-opacity', '0.3')
    await expect(bars.nth(2)).toHaveAttribute('fill', color)
    await expect(page.locator('td').filter({ hasText: 'Food' }).first().locator('svg')).toBeVisible()
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true)
    await page.screenshot({ path: `/tmp/expense-category-colors-${dark ? 'dark' : 'light'}.png`, fullPage: true })
  })
}
