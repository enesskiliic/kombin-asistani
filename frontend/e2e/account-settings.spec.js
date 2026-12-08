import { expect, test } from '@playwright/test'
import { login, registerUser, seedWardrobeData } from './helpers'

test.describe('Hesap Ayarları', () => {
  test('stil ve renk tercihleri güncellenir ve kalıcı olur', async ({ page }) => {
    await registerUser(page)
    await page.goto('/hesap')

    const save = page.getByRole('button', { name: 'Değişiklikleri Kaydet' })
    await expect(save).toBeDisabled() // değişiklik yokken

    await page.getByTestId('style-picker').getByRole('checkbox', { name: /Spor/ }).check()
    await page.getByTestId('color-picker').getByRole('checkbox', { name: 'Siyah' }).uncheck()
    await page.getByTestId('color-picker').getByRole('checkbox', { name: 'Bej' }).check()
    await save.click()
    await expect(page.getByText('Değişiklikler kaydedildi.')).toBeVisible()

    await page.reload()
    const styles = page.getByTestId('style-picker')
    await expect(styles.getByRole('checkbox', { name: /Spor/ })).toBeChecked()
    await expect(page.getByTestId('color-picker').getByRole('checkbox', { name: 'Siyah' })).not.toBeChecked()
    await expect(page.getByTestId('color-picker').getByRole('checkbox', { name: 'Bej' })).toBeChecked()
  })

  test('tüm stiller kaldırılırsa kaydedilmez', async ({ page }) => {
    await registerUser(page)
    await page.goto('/hesap')
    const styles = page.getByTestId('style-picker')
    await styles.getByRole('checkbox', { name: /Günlük/ }).uncheck()
    await styles.getByRole('checkbox', { name: /Minimal/ }).uncheck()
    await page.getByRole('button', { name: 'Değişiklikleri Kaydet' }).click()
    await expect(page.getByText('En az bir stil seçin.')).toBeVisible()
  })

  test('fotoğrafların model eğitiminde kullanılma izni verilip geri alınabilir (VG-08)', async ({ page }) => {
    await registerUser(page)
    await page.goto('/hesap')
    const status = page.getByTestId('photo-consent-status')
    await expect(status).toHaveText('İzin verilmedi')
    await page.getByRole('button', { name: 'İzin ver' }).click()
    await expect(status).toHaveText('İzin verildi')
    await page.getByRole('button', { name: 'İzni geri al' }).click()
    await expect(status).toHaveText('İzin verilmedi')
  })
})

test.describe('Veri silme (İG-15, VG-09)', () => {
  test('gardırop verileri silinir, hesap korunur', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email)
    await page.goto('/hesap')

    await expect(page.getByTestId('count-clothes')).toHaveText('12')
    await page.getByRole('button', { name: 'Gardırop Verilerimi Sil' }).click()
    const dialog = page.getByRole('dialog', { name: 'Gardırop verileri silinsin mi?' })
    await dialog.getByRole('button', { name: 'Evet, Verilerimi Sil' }).click()

    await expect(page.getByText('Gardırop, kombin ve geri bildirim verilerin silindi.')).toBeVisible()
    await expect(page.getByTestId('count-clothes')).toHaveText('0')
    await expect(page.getByTestId('count-outfits')).toHaveText('0')
    await expect(page.getByTestId('count-feedback')).toHaveText('0')
    await expect(page.getByRole('button', { name: 'Gardırop Verilerimi Sil' })).toBeDisabled()

    // Hesap hâlâ duruyor.
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Hesap Ayarları' })).toBeVisible()
  })

  test('"Vazgeç" ile veri silme iptal edilir', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email)
    await page.goto('/hesap')

    await page.getByRole('button', { name: 'Gardırop Verilerimi Sil' }).click()
    const dialog = page.getByRole('dialog', { name: 'Gardırop verileri silinsin mi?' })
    await dialog.getByRole('button', { name: 'Vazgeç' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByTestId('count-clothes')).toHaveText('12')
  })
})

test.describe('Hesap silme (İG-15, GG-07)', () => {
  test('onay kutusu işaretlenmeden silme düğmesi pasiftir; yanlış şifre reddedilir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/hesap')
    await page.getByRole('button', { name: 'Hesabımı Sil' }).click()

    const dialog = page.getByRole('dialog', { name: 'Hesabın kalıcı olarak silinsin mi?' })
    const confirm = dialog.getByRole('button', { name: 'Hesabımı Kalıcı Olarak Sil' })
    await expect(confirm).toBeDisabled()

    await dialog.getByLabel('Onaylamak için şifreni gir').fill('YanlisSifre1')
    await dialog.getByLabel(/geri alınamaz şekilde silineceğini anlıyorum/).check()
    await confirm.click()
    await expect(dialog.getByRole('alert')).toHaveText('Şifre hatalı. Hesap silinmedi.')
    await expect(page).toHaveURL(/\/hesap$/)
  })

  test('hesap silinince giriş ekranına dönülür ve aynı bilgilerle giriş yapılamaz', async ({ page }) => {
    const user = await registerUser(page)
    await page.goto('/hesap')
    await page.getByRole('button', { name: 'Hesabımı Sil' }).click()

    const dialog = page.getByRole('dialog', { name: 'Hesabın kalıcı olarak silinsin mi?' })
    await dialog.getByLabel('Onaylamak için şifreni gir').fill(user.password)
    await dialog.getByLabel(/geri alınamaz şekilde silineceğini anlıyorum/).check()
    await dialog.getByRole('button', { name: 'Hesabımı Kalıcı Olarak Sil' }).click()

    await expect(page).toHaveURL(/\/giris$/)
    await expect(page.getByText('Hesabın ve tüm verilerin kalıcı olarak silindi.')).toBeVisible()

    await login(page, user)
    await expect(page.getByRole('alert')).toHaveText('E-posta adresi veya şifre hatalı.')
  })
})
