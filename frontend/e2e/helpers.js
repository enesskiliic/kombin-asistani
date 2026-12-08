import { expect } from '@playwright/test'

let counter = 0

export function newUser(overrides = {}) {
  counter += 1
  return {
    name: 'Deneme Kullanıcı',
    email: `test${Date.now()}${counter}@ornek.com`,
    password: 'Sifre1234',
    styles: ['Günlük', 'Minimal'],
    colors: ['Siyah', 'Lacivert'],
    ...overrides,
  }
}

export async function fillRegisterForm(page, user, { kvkk = true } = {}) {
  await page.getByLabel('Ad veya takma ad').fill(user.name)
  await page.getByLabel('E-posta').fill(user.email)
  await page.getByLabel('Şifre', { exact: true }).fill(user.password)
  await page.getByLabel('Şifre (tekrar)').fill(user.passwordConfirm ?? user.password)
  for (const style of user.styles) {
    await page.getByTestId('style-picker').getByRole('checkbox', { name: style }).check()
  }
  for (const color of user.colors) {
    await page.getByTestId('color-picker').getByRole('checkbox', { name: color, exact: true }).check()
  }
  if (kvkk) {
    await page.getByLabel(/Aydınlatma Metni'ni okudum/).check()
    await page.getByLabel(/açık rıza veriyorum/).check()
  }
}

// Ekranda görünen menü bağlantısı: masaüstünde üst menü, mobilde alt sekme çubuğu.
export function navLink(page, href) {
  return page.locator(`nav a[href="${href}"]:visible`)
}

export async function registerUser(page, user = newUser()) {
  await page.goto('/kayit')
  await fillRegisterForm(page, user)
  await page.getByRole('button', { name: 'Hesabımı Oluştur' }).click()
  await expect(page.getByText(`Hoş geldin, ${user.name}!`)).toBeVisible()
  return user
}

export async function logout(page) {
  await page.getByRole('banner').getByRole('button', { name: 'Çıkış Yap' }).click()
  await expect(page).toHaveURL(/\/giris$/)
}

export async function login(page, { email, password }) {
  await page.goto('/giris')
  await page.getByLabel('E-posta').fill(email)
  await page.getByLabel('Şifre').fill(password)
  await page.getByRole('button', { name: 'Giriş Yap' }).click()
}

// Sahte veritabanına gardırop verisi ekler: kıyafetler, kombinler ve (beğeni ile) geri bildirimler.
export async function seedWardrobeData(page, email, data = { clothes: 12, outfits: 5, feedback: 3 }) {
  await page.evaluate(
    ({ email, data }) => {
      const db = JSON.parse(localStorage.getItem('ka_mock_db'))
      const user = db.users.find((u) => u.email === email)
      const categories = ['ust_giyim', 'alt_giyim', 'ayakkabi', 'dis_giyim']
      for (let i = 0; i < data.clothes; i += 1) {
        db.clothes.push({
          id: `seed-c${i}`, user_id: user.id, category: categories[i % 4],
          color: 'siyah', pattern: 'duz', season: 'dort_mevsim', photo_url: null,
          created_at: new Date().toISOString(),
        })
      }
      for (let i = 0; i < data.outfits; i += 1) {
        db.outfits.push({
          id: `seed-o${i}`, user_id: user.id, item_ids: [], reason: '',
          liked: i < data.feedback ? true : null, created_at: new Date().toISOString(),
        })
      }
      localStorage.setItem('ka_mock_db', JSON.stringify(db))
    },
    { email, data },
  )
}
