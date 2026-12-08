import { expect, test } from '@playwright/test'
import { registerUser, seedWardrobeData } from './helpers'

// Ortak bileşenlerin diğer ekranlarla (Gardırop, Kombin İste) uyumu
test.describe('Ortak bileşenler diğer ekranlarda', () => {
  test('gardıropta kıyafet düzenleme penceresi açılır ve kıyafet silinebilir', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 2, outfits: 0, feedback: 0 })
    await page.goto('/gardirop')

    const cards = page.locator('.cloth-card')
    await expect(cards).toHaveCount(2)
    await cards.first().click()
    const dialog = page.getByRole('dialog', { name: 'Kıyafeti düzenle' })
    await expect(dialog).toBeVisible()
    // Pencere içeriği yatayda taşmaz (mobil dahil)
    const overflow = await dialog.locator('.modal__body').evaluate((el) => el.scrollWidth - el.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    await dialog.getByRole('button', { name: 'Sil' }).click()
    await dialog.getByRole('button', { name: 'Evet, sil' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(cards).toHaveCount(1)
  })

  test('boş gardıropta kombin istenince eksik parça uyarısı gösterilir', async ({ page }) => {
    await registerUser(page)
    await page.getByRole('button', { name: /Ofis/ }).click()
    await page.getByRole('button', { name: 'Kombin öner' }).click()
    await expect(page.getByRole('heading', { name: 'Gardırobunda eksik parça var' })).toBeVisible()
  })
})
