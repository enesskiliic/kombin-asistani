import { expect, test } from '@playwright/test'
import { navLink, registerUser } from './helpers'

test.describe('Ortak bileşenler: menü ve yükleme göstergesi', () => {
  test('menü bağlantıları doğru sayfalara gider ve etkin sayfa işaretlenir', async ({ page }) => {
    await registerUser(page)
    const pages = [
      { href: '/gardirop', heading: 'Gardırobum' },
      { href: '/kiyafet-ekle', heading: 'Kıyafet ekle' },
      { href: '/hesap', heading: 'Hesap Ayarları' },
      { href: '/kombin', heading: 'Bugün ne giysem?' },
    ]
    for (const target of pages) {
      await navLink(page, target.href).click()
      await expect(page).toHaveURL(new RegExp(`${target.href}$`))
      await expect(page.getByRole('heading', { level: 1, name: target.heading })).toBeVisible()
      await expect(navLink(page, target.href)).toHaveAttribute('aria-current', 'page')
    }
  })

  test('giriş yapılmadan menü gösterilmez', async ({ page }) => {
    await page.goto('/giris')
    await expect(page.getByRole('navigation')).toHaveCount(0)
  })

  test('kök adres kombin sayfasına yönlendirir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/')
    await expect(page).toHaveURL(/\/kombin$/)
  })

  test('sayfa yenilenirken oturum kontrolü için yükleme göstergesi gösterilir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/hesap')
    await expect(page.getByTestId('page-loader')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Oturum kontrol ediliyor…' })).toBeAttached()
    await expect(page.getByRole('heading', { name: 'Hesap Ayarları' })).toBeVisible()
    await expect(page.getByTestId('page-loader')).toHaveCount(0)
  })

  test('bilinmeyen adreste "Sayfa bulunamadı" gösterilir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/olmayan-sayfa')
    await expect(page.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeVisible()
  })

  test('düğmeler dokunmatik kullanım için en az 44px yüksekliğindedir (KG-06)', async ({ page }) => {
    await page.goto('/giris')
    const box = await page.getByRole('button', { name: 'Giriş Yap' }).boundingBox()
    expect(box.height).toBeGreaterThanOrEqual(44)
  })
})

test.describe('Duyarlı menü', () => {
  test('dar ekranda alt sekme çubuğu, geniş ekranda üst menü gösterilir', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await registerUser(page)
    const top = page.getByRole('navigation', { name: 'Ana menü' })
    const bottom = page.getByRole('navigation', { name: 'Alt menü' })
    await expect(bottom).toBeVisible()
    await expect(top).toBeHidden()
    // Çıkış düğmesi mobilde de üst çubukta erişilebilir.
    await expect(page.getByRole('banner').getByRole('button', { name: 'Çıkış Yap' })).toBeVisible()

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(top).toBeVisible()
    await expect(bottom).toBeHidden()
  })

  test('alt sekme çubuğu içeriğin son öğesini örtmez', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await registerUser(page)
    await page.goto('/hesap')
    const deleteButton = page.getByRole('button', { name: 'Hesabımı Sil' })
    await deleteButton.scrollIntoViewIfNeeded()
    await deleteButton.click() // örtülü olsaydı tıklama başarısız olurdu
    await expect(page.getByRole('dialog', { name: 'Hesabın kalıcı olarak silinsin mi?' })).toBeVisible()
  })
})
