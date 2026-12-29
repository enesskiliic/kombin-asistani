import { crc32, deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { registerUser, seedWardrobeData } from './helpers'

// Tek renkli, geçerli bir PNG dosyası üretir (renk tahmininin sınanması için).
function solidPng([r, g, b], size = 64) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const len = Buffer.alloc(4)
    len.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(crc32(body))
    return Buffer.concat([len, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit derinliği
  header[9] = 2 // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(size).fill([r, g, b]).flat())])
  const pixels = Buffer.concat(Array(size).fill(row))
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const RED = [200, 48, 44]
const photo = (name, rgb = RED) => ({ name, mimeType: 'image/png', buffer: solidPng(rgb) })
const galleryInput = (page) => page.locator('input[type="file"][multiple]')

test.describe('Kıyafet Ekle ekranı', () => {
  test.beforeEach(async ({ page }) => {
    await registerUser(page)
    await page.goto('/kiyafet-ekle')
  })

  test('fotoğraf yüklenir, renk tahmin edilir, etiket düzeltilip gardıroba eklenir', async ({ page }) => {
    await galleryInput(page).setInputFiles(photo('kazak.png'))
    await expect(page.getByText('Etiketleri kontrol et')).toBeVisible({ timeout: 10_000 })

    // Kırmızı fotoğrafın rengi kırmızı olarak tahmin edilir
    await expect(page.getByRole('button', { name: 'Kırmızı' })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Seçili: Kırmızı')).toBeVisible()

    // Kullanıcı kategoriyi değiştirir; tahminden farklı olduğu için "düzeltildi" görünür
    const category = page.getByRole('group', { name: /Kategori/ })
    const current = await category.locator('[aria-pressed="true"]').innerText()
    const target = current.includes('Üst giyim') ? 'Alt giyim' : 'Üst giyim'
    await category.getByRole('button', { name: target }).click()
    await expect(category.getByText('düzeltildi')).toBeVisible()
    // Sahte modelin desen tahmini dosya adına bağlı; sonucu sabitlemek için düz seçilir
    await page.getByLabel(/Desen/).selectOption('duz')

    await page.getByRole('button', { name: 'Onayla ve ekle' }).click()
    await expect(page.getByText('Gardıroba eklendi')).toBeVisible()
    await expect(page.getByText('1/1 kıyafet eklendi')).toBeVisible()

    await page.getByRole('link', { name: 'Gardıroba git' }).click()
    await expect(page.getByRole('button', { name: `Kırmızı düz ${target.toLocaleLowerCase('tr')} — düzenle` })).toBeVisible()
  })

  test('desteklenmeyen ve çok büyük dosyalar reddedilir', async ({ page }) => {
    await galleryInput(page).setInputFiles([
      { name: 'notlar.txt', mimeType: 'text/plain', buffer: Buffer.from('metin') },
      { name: 'buyuk.png', mimeType: 'image/png', buffer: Buffer.alloc(11 * 1024 * 1024) },
    ])
    await expect(page.getByText('"notlar.txt" desteklenmiyor')).toBeVisible()
    await expect(page.getByText(/"buyuk\.png" çok büyük/)).toBeVisible()
    await expect(page.locator('.upload-item')).toHaveCount(0)
  })

  test('birden çok fotoğraf tek seferde onaylanabilir', async ({ page }) => {
    await galleryInput(page).setInputFiles([photo('bir.png'), photo('iki.png', [31, 42, 90])])
    const confirmAll = page.getByRole('button', { name: 'Tümünü onayla (2)' })
    await expect(confirmAll).toBeVisible({ timeout: 10_000 })
    await confirmAll.click()
    await expect(page.getByText('2/2 kıyafet eklendi')).toBeVisible()
  })

  test('vazgeçilen fotoğraf listeden kaldırılır ve kaydedilmez', async ({ page }) => {
    await galleryInput(page).setInputFiles(photo('vazgec.png'))
    await expect(page.getByText('Etiketleri kontrol et')).toBeVisible({ timeout: 10_000 })
    await page.getByRole('button', { name: 'Vazgeç' }).click()
    await expect(page.locator('.upload-item')).toHaveCount(0)
    await page.goto('/gardirop')
    await expect(page.getByRole('heading', { name: 'Gardırobun henüz boş' })).toBeVisible()
  })
})

test.describe('Gardırop ekranı', () => {
  test('boş gardıropta yönlendirici boş durum gösterilir', async ({ page }) => {
    await registerUser(page)
    await page.goto('/gardirop')
    await expect(page.getByRole('heading', { name: 'Gardırobun henüz boş' })).toBeVisible()
    await page.getByRole('link', { name: 'İlk kıyafetini ekle' }).click()
    await expect(page).toHaveURL(/\/kiyafet-ekle$/)
  })

  test('kategori sekmeleri sayıları gösterir ve listeyi süzer', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 3, outfits: 0, feedback: 0 })
    await page.goto('/gardirop')

    const tabs = page.getByRole('tablist', { name: 'Kategori filtresi' })
    await expect(tabs.getByRole('tab', { name: /Tümü/ })).toContainText('3')
    await expect(tabs.getByRole('tab', { name: /Ayakkabı/ })).toContainText('1')
    await expect(page.locator('.cloth-card')).toHaveCount(3)

    await tabs.getByRole('tab', { name: /Ayakkabı/ }).click()
    await expect(tabs.getByRole('tab', { name: /Ayakkabı/ })).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('.cloth-card')).toHaveCount(1)

    await tabs.getByRole('tab', { name: /Dış giyim/ }).click()
    await expect(page.getByRole('heading', { name: 'Dış giyim kategorisinde kıyafet yok' })).toBeVisible()
  })

  test('kıyafetin etiketleri düzenlenip kaydedilir', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 1, outfits: 0, feedback: 0 })
    await page.goto('/gardirop')

    await page.getByRole('button', { name: 'Siyah düz üst giyim — düzenle' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kıyafeti düzenle' })
    await dialog.getByRole('button', { name: 'Kırmızı' }).click()
    await dialog.getByLabel('Desen').selectOption('cizgili')
    await dialog.getByRole('button', { name: 'Kaydet' }).click()
    await expect(dialog).toHaveCount(0)

    await expect(page.getByRole('button', { name: 'Kırmızı çizgili üst giyim — düzenle' })).toBeVisible()
    // Değişiklik kalıcıdır
    await page.reload()
    await expect(page.getByRole('button', { name: 'Kırmızı çizgili üst giyim — düzenle' })).toBeVisible()
  })

  test('düzenleme iptal edilince değişiklik kaydedilmez', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 1, outfits: 0, feedback: 0 })
    await page.goto('/gardirop')

    await page.getByRole('button', { name: 'Siyah düz üst giyim — düzenle' }).click()
    const dialog = page.getByRole('dialog', { name: 'Kıyafeti düzenle' })
    await dialog.getByRole('button', { name: 'Kırmızı' }).click()
    await dialog.getByRole('button', { name: 'İptal' }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Siyah düz üst giyim — düzenle' })).toBeVisible()
  })
})

test.describe('Kombin İste ekranı', () => {
  test('etkinlik seçilmeden kombin istenemez', async ({ page }) => {
    await registerUser(page)
    await page.goto('/kombin')
    await expect(page.getByRole('button', { name: 'Kombin öner' })).toBeDisabled()
    await expect(page.getByText('Önce etkinlik türünü seç.')).toBeVisible()
    await page.getByRole('button', { name: /Ders/ }).click()
    await expect(page.getByRole('button', { name: /Ders/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('button', { name: 'Kombin öner' })).toBeEnabled()
  })

  test('eksik kategoriler adıyla listelenir', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 1, outfits: 0, feedback: 0 }) // yalnızca üst giyim
    await page.goto('/kombin')
    await page.getByRole('button', { name: /Ofis/ }).click()
    await page.getByRole('button', { name: 'Kombin öner' }).click()
    await expect(page.getByRole('heading', { name: 'Gardırobunda eksik parça var' })).toBeVisible()
    await expect(page.getByText(/en az bir alt giyim, ayakkabı eklemelisin/)).toBeVisible()
  })

  test('hava durumu ve gerekçeli üç kombin gösterilir, beğeni kaydedilir', async ({ page }) => {
    const user = await registerUser(page)
    await seedWardrobeData(page, user.email, { clothes: 12, outfits: 0, feedback: 0 })
    await page.goto('/kombin')

    await page.getByLabel('Şehir').selectOption('Ankara')
    await page.getByRole('button', { name: /Buluşma/ }).click()
    await page.getByRole('button', { name: 'Kombin öner' }).click()

    await expect(page.locator('.weather-bar')).toContainText('Ankara', { timeout: 10_000 })
    await expect(page.locator('.weather-bar')).toContainText('Buluşma')
    const cards = page.getByRole('article', { name: /Kombin önerisi/ })
    await expect(cards).toHaveCount(3)
    for (const card of await cards.all()) {
      await expect(card.getByText('Neden bu kombin?')).toBeVisible()
      await expect(card.locator('.reason p')).not.toBeEmpty()
    }

    const first = cards.first()
    await first.getByRole('button', { name: /Beğendim/ }).click()
    await expect(first.getByRole('button', { name: /Beğendim/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(first.getByText('Teşekkürler, sonraki önerilerde dikkate alınacak.')).toBeVisible()
    // Fikir değiştirilebilir
    await first.getByRole('button', { name: /Beğenmedim/ }).click()
    await expect(first.getByRole('button', { name: /Beğenmedim/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(first.getByRole('button', { name: /Beğendim/ })).toHaveAttribute('aria-pressed', 'false')

    // Seçilen şehir bir sonraki ziyarette hatırlanır
    await page.reload()
    await expect(page.getByLabel('Şehir')).toHaveValue('Ankara')
  })
})
