// KVKK Aydınlatma Metni (6698 sayılı Kanun m.10). TASLAK: yayına almadan önce danışmanla gözden geçirilmeli.

export function KvkkText() {
  return (
    <div className="kvkk-text">
      <p>
        Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun 10. maddesi uyarınca,
        Yapay Zeka Destekli Moda Önerisi Sistemi'ni kullanırken işlenen kişisel verileriniz
        hakkında sizi bilgilendirmek amacıyla hazırlanmıştır.
      </p>
      <h3>1. Veri sorumlusu</h3>
      <p>
        Eskişehir Osmangazi Üniversitesi Bilgisayar Mühendisliği Bölümü, Tasarım Süreçleri dersi
        B Grubu proje ekibi.
      </p>
      <h3>2. İşlenen kişisel veriler</h3>
      <ul>
        <li>Kimlik ve iletişim: ad veya takma ad, e-posta adresi</li>
        <li>Hesap güvenliği: şifrenizin geri döndürülemez özeti (şifreniz düz metin olarak saklanmaz)</li>
        <li>Tercihler: seçtiğiniz stil ve renk tercihleri</li>
        <li>Gardırop: yüklediğiniz kıyafet fotoğrafları ve bunlardan çıkarılan tür, renk ve desen etiketleri</li>
        <li>Kullanım: istediğiniz kombinler, seçtiğiniz şehir ve etkinlik, beğen / beğenme geri bildirimleriniz</li>
      </ul>
      <p>Vücut ölçüleriniz ve yüz fotoğrafınız toplanmaz.</p>
      <h3>3. İşleme amaçları</h3>
      <p>
        Hesabınızın oluşturulması ve güvenliği, kıyafetlerinizin otomatik etiketlenmesi, hava
        durumu ve etkinliğe göre size özel kombin önerisi üretilmesi ve önerilerin geri
        bildirimlerinize göre iyileştirilmesi.
      </p>
      <h3>4. Aktarım</h3>
      <p>
        Verileriniz Amazon Web Services (AWS) bulut sunucularında şifreli olarak saklanır.
        Kombin gerekçesi üretmek için Google Gemini hizmetine yalnızca kimliğinizle
        ilişkilendirilemeyen kıyafet etiketleri ile hava ve etkinlik bilgisi gönderilir; adınız,
        e-postanız ve fotoğraflarınız gönderilmez.
      </p>
      <h3>5. Saklama süresi</h3>
      <p>
        Verileriniz siz silene kadar saklanır. Hesap Ayarları ekranından gardırop verilerinizi
        veya hesabınızı tüm verileriyle birlikte istediğiniz zaman silebilirsiniz.
      </p>
      <h3>6. Haklarınız (KVKK m.11)</h3>
      <p>
        Kişisel verilerinizin işlenip işlenmediğini öğrenme, bilgi talep etme, düzeltilmesini
        veya silinmesini isteme ve verdiğiniz açık rızayı geri alma haklarına sahipsiniz.
      </p>
      <h3>7. Fotoğrafların model eğitiminde kullanılması</h3>
      <p>
        Fotoğraflarınız, ayrıca izin vermediğiniz sürece yapay zeka modelinin eğitiminde
        kullanılmaz. Bu izni isteğe bağlı olarak verebilir, Hesap Ayarları'ndan geri alabilirsiniz.
      </p>
    </div>
  )
}
