const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateEmail(email) {
  if (!email.trim()) return 'E-posta adresi gerekli.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Geçerli bir e-posta adresi girin.'
  return null
}

export function validatePassword(password) {
  if (!password) return 'Şifre gerekli.'
  if (password.length < 8) return 'Şifre en az 8 karakter olmalı.'
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password) || !/\d/.test(password)) {
    return 'Şifre en az bir harf ve bir rakam içermeli.'
  }
  return null
}

export function validateLogin({ email, password }) {
  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError
  if (!password) errors.password = 'Şifre gerekli.'
  return errors
}

export function validateRegister(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = 'Ad veya takma ad gerekli.'
  const emailError = validateEmail(form.email)
  if (emailError) errors.email = emailError
  const passwordError = validatePassword(form.password)
  if (passwordError) errors.password = passwordError
  if (form.passwordConfirm !== form.password) errors.passwordConfirm = 'Şifreler eşleşmiyor.'
  if (form.stylePreferences.length === 0) errors.stylePreferences = 'En az bir stil seçin.'
  if (form.colorPreferences.length === 0) errors.colorPreferences = 'En az bir renk seçin.'
  if (!form.kvkkInformed) errors.kvkkInformed = 'Devam etmek için aydınlatma metnini onaylamalısınız.'
  if (!form.kvkkConsent) errors.kvkkConsent = 'Hesap oluşturmak için açık rıza vermelisiniz.'
  return errors
}

// Hata mesajlarını gösterdikten sonra ilk hatalı alana odaklanır (erişilebilirlik).
export function focusFirstInvalid() {
  requestAnimationFrame(() => {
    document.querySelector('[aria-invalid="true"]')?.focus()
  })
}
