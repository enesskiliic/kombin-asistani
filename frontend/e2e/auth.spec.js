import { expect, test } from '@playwright/test'
import { fillRegisterForm, login, logout, newUser, registerUser } from './helpers'

test.describe('Kayıt (İG-01, İG-02)', () => {
  test('giriş yapmadan korunan sayfaya gidilince giriş ekranına yönlendirir', async ({ page }) => {
    await page.goto('/hesap')
    await expect(page).toHaveURL(/\/giris$/)
    await expect(page.getByRole('heading', { name: 'Giriş Yap' })).toBeVisible()
  })

  test('boş form gönderilince tüm alan hataları gösterilir', async ({ page }) => {
    await page.goto('/kayit')
    await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()

    await expect(page.getByText('Ad veya takma ad gerekli.')).toBeVisible()
    await expect(page.getByText('E-posta adresi gerekli.')).toBeVisible()
    await expect(page.getByText('Şifre gerekli.')).toBeVisible()
    await expect(page.getByText('En az bir stil seçin.')).toBeVisible()
    await expect(page.getByText('En az bir renk seçin.')).toBeVisible()
    await expect(page.getByText('Devam etmek için aydınlatma metnini onaylamalısınız.')).toBeVisible()
    await expect(page.getByText('Hesap oluşturmak için açık rıza vermelisiniz.')).toBeVisible()
    // İlk hatalı alana odaklanılır.
    await expect(page.getByLabel('Ad veya takma ad')).toBeFocused()
    await expect(page).toHaveURL(/\/kayit$/)
  })

  test('KVKK açık rızası verilmeden hesap oluşturulamaz', async ({ page }) => {
    await page.goto('/kayit')
    await fillRegisterForm(page, newUser(), { kvkk: false })
    await page.getByLabel(/Aydınlatma Metni'ni okudum/).check()
    await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()

    await expect(page.getByText('Hesap oluşturmak için açık rıza vermelisiniz.')).toBeVisible()
    await expect(page).toHaveURL(/\/kayit$/)
  })

  test('geçersiz e-posta, zayıf şifre ve uyuşmayan şifre tekrarı reddedilir', async ({ page }) => {
    await page.goto('/kayit')
    await fillRegisterForm(page, newUser({ email: 'gecersiz-eposta', password: 'kisa', passwordConfirm: 'farkli' }))
    await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()

    await expect(page.getByText('Geçerli bir e-posta adresi girin.')).toBeVisible()
    await expect(page.getByText('Şifre en az 8 karakter olmalı.')).toBeVisible()
    await expect(page.getByText('Şifreler eşleşmiyor.')).toBeVisible()
  })

  test('aydınlatma metni açılıp "Okudum" ile onaylanabilir', async ({ page }) => {
    await page.goto('/kayit')
    await page.getByRole('button', { name: 'KVKK Aydınlatma Metni' }).click()
    const dialog = page.getByRole('dialog', { name: 'KVKK Aydınlatma Metni' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('Vücut ölçüleriniz ve yüz fotoğrafınız toplanmaz.')).toBeVisible()
    await dialog.getByRole('button', { name: 'Okudum, anladım' }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByLabel(/Aydınlatma Metni'ni okudum/)).toBeChecked()
  })

  test('başarılı kayıtta yükleme göstergesi görünür, kullanıcı tercihleriyle karşılanır', async ({ page }) => {
    const user = newUser()
    await page.goto('/kayit')
    await fillRegisterForm(page, user)
    await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()

    // İstek sürerken düğme kilitlenir ve yükleme göstergesi görünür.
    const busyButton = page.locator('button[aria-busy="true"]')
    await expect(busyButton).toContainText('Hesap oluşturuluyor…')
    await expect(busyButton).toBeDisabled()

    await expect(page).toHaveURL(/\/kombin$/)
    await expect(page.getByText(`Hoş geldin, ${user.name}!`)).toBeVisible()
    await expect(page.getByText('Tarzın: Günlük, Minimal')).toBeVisible()
    await expect(page.getByText('Renklerin: Siyah, Lacivert')).toBeVisible()
  })

  test('aynı e-posta ile ikinci kez kayıt olunamaz', async ({ page }) => {
    const user = await registerUser(page)
    await logout(page)

    await page.goto('/kayit')
    await fillRegisterForm(page, { ...user, name: 'Başka Biri' })
    await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()
    await expect(page.getByRole('alert')).toHaveText('Bu e-posta adresiyle kayıtlı bir hesap zaten var.')
  })
})

test.describe('Giriş ve çıkış (İG-03)', () => {
  test('çıkış yapılıp tekrar giriş yapılabilir', async ({ page }) => {
    const user = await registerUser(page)
    await logout(page)
    await expect(page.getByText('Çıkış yaptın. Görüşmek üzere!')).toBeVisible()

    await login(page, user)
    await expect(page).toHaveURL(/\/kombin$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Bugün ne giysem?' })).toBeVisible()
    // Karşılama yalnızca kayıttan hemen sonra gösterilir.
    await expect(page.getByText(`Hoş geldin, ${user.name}!`)).toHaveCount(0)
  })

  test('hatalı şifre ile giriş yapılamaz', async ({ page }) => {
    const user = await registerUser(page)
    await logout(page)

    await login(page, { email: user.email, password: 'YanlisSifre1' })
    await expect(page.getByRole('alert')).toHaveText('E-posta adresi veya şifre hatalı.')
    await expect(page).toHaveURL(/\/giris$/)
  })

  test('art arda başarısız denemelerden sonra giriş geçici olarak engellenir (GG-08)', async ({ page }) => {
    const user = await registerUser(page)
    await logout(page)

    await page.getByLabel('E-posta').fill(user.email)
    await page.getByLabel('Şifre').fill('YanlisSifre1')
    const submit = page.getByRole('button', { name: 'Giriş Yap' })
    for (let i = 0; i < 5; i += 1) {
      await submit.click()
      await expect(page.getByRole('alert')).toHaveText('E-posta adresi veya şifre hatalı.')
    }
    await submit.click()
    await expect(page.getByRole('alert')).toHaveText(/Çok fazla başarısız deneme/)
  })

  test('oturum sayfa yenilendiğinde korunur', async ({ page }) => {
    const user = await registerUser(page)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Bugün ne giysem?' })).toBeVisible()
    await expect(page.getByTestId('navbar-username')).toHaveText(user.name)
  })

  test('girişten sonra kullanıcı başta istediği sayfaya döner', async ({ page }) => {
    const user = await registerUser(page)
    await logout(page)

    await page.goto('/hesap')
    await expect(page).toHaveURL(/\/giris$/)
    await page.getByLabel('E-posta').fill(user.email)
    await page.getByLabel('Şifre').fill(user.password)
    await page.getByRole('button', { name: 'Giriş Yap' }).click()
    await expect(page).toHaveURL(/\/hesap$/)
  })

  test('giriş yapmış kullanıcı kayıt ekranına gidince uygulamaya yönlendirilir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/kayit')
    await expect(page).toHaveURL(/\/kombin$/)
  })
})
