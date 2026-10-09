# Quby.si — KVKK / Gizlilik Veri Akışı Analizi

Bu belge, Quby.si'nin kişisel verileri nasıl işlediğini, nerede sakladığını ve
hangi kanallarla iletildiğini şeffaf biçimde listeler (KVKK Aydınlatma Yükümlülüğü
kapsamında teknik temel).

## 1. Toplanan kişisel veriler

| Veri | Nerede | Koruma |
| --- | --- | --- |
| E-posta adresi | `users.email` | AES-256-GCM ile **şifreli**; arama için yalnızca HMAC-SHA256 kör indeksi (`email_hmac`) kullanılır |
| Ad | `users.name` | AES-256-GCM şifreli |
| Görev/not/etkinlik/alışkanlık/ders/sınav/gelen kutusu **içerikleri** | ilgili tablolar | AES-256-GCM şifreli (başlık + içerik alanları) |
| Yüklenen fotoğraflar | `server/uploads/<userId>/` | Diskte **AES-256-GCM** ile şifreli; yalnızca sahibi indirebilir |
| Şifre | `users.password_hash` | scrypt (N=32768) + tuz — **hiçbir yerde düz metin tutulmaz** |
| Oturum token'ı | cookie + `sessions` | Cookie `HttpOnly`; DB'de yalnızca SHA-256 özeti |
| E-posta doğrulama token'ı | `email_tokens` | Yalnızca SHA-256 özeti; 24 saat; tek kullanımlık |

Şifreleme anahtarı: `ENCRYPTION_KEY` ortam değişkeni (yoksa ilk açılışta
`server/data/.enc.key` dosyasına üretilir). Anahtar veritabanıyla birlikte
yedeklenmemelidir.

**Doğrulama (raw sorgu):** `SELECT email FROM users` → `enc:v1:...` döner;
düz metin yalnızca API katmanında, sahibinin oturumuyla çözülür.

## 2. GET isteklerinde özel bilgi taşımayan tasarım (denetim)

Tüm GET uç noktaları incelendi — **hiçbir GET sorgu parametresinde e-posta, ad
veya içerik taşımaz**:

- `GET /api/dashboard?date=YYYY-MM-DD` → yalnızca tarih (kişisel değil)
- `GET /api/events?from&to` → yalnızca tarih aralığı
- `GET /api/tasks`, `/notes`, `/inbox`, … → parametresiz; kullanıcı cookie ile belirlenir
- `GET /api/attachments/:id` → rastgele UUID; yalnızca sahibine 200
- Kimlik bilgisi **asla URL'de taşınmaz**; doğrulama bağlantısı `/#/verify?token=…`
  biçimindedir — `#` sonrası tarayıcı tarafından sunucuya **hiç gönderilmez**
  (URL fragment). Token POST gövdesiyle iletilir.
- Sunucu erişim günlüklerinde (log) tam sorgu satırı yazılmaz; console çıktısı
  yalnızca hata mesajıdır.

## 3. Üçüncü taraflar

- **Yok (varsayılan):** Fontlar (`@fontsource`) self-host — Google Fonts isteği
  kaldırıldı; CSP `font-src 'self'`. Analitik/izleme/reklam komutu yoktur.
- **Google OAuth (yalnızca kullanıcı tıklarsa):** Giriş sayfasındaki Google
  düğmesine basıldığında tarayıcı `accounts.google.com`'a yönelir; ad + e-posta +
  profil kimliği paylaşılır. Yapılandırma kapalıysa düğme hiç görünmez.

## 4. IP adresi ve olay günlükleri (güvenlik istisnası)

KVKK m.5/2-ç kapsamında siber güvenlik amaçlı olarak şu olaylar IP ile
`sistem_günlükleri` tablosuna yazılır: kayıt, e-posta doğrulama, başarılı/başarısız
giriş, çıkış, şifre değişimi, Google girişi, plan limiti aşımları, dosya yükleme
(boyut/mime; **içerik yazılmaz**), yönetici işlemleri. Günlükler yönetim
panelinden izlenebilir; içerik verisi günlüğe asla yazılmaz.

## 5. Saklama ve silme

- Hesap silme (yönetim paneli → "Sil"): `ON DELETE CASCADE` ile tüm görev, not,
  etkinlik, alışkanlık, ders, sınav, gelen kutusu, oturum ve token kayıtları;
  kullanıcının şifreli dosya klasörü diskten fiziksel silinir (KVKK silme hakkı).
- Oturumlar 7 gün sonra otomatik süresiz kalır; çıkışta anında geçersiz.

## 6. Konum/izleme politikası

Dil tercihi tarayıcının sistem dili (`navigator.languages`) ile **cihazda**
belirlenir; harici bir coğrafi konum/IP konum servisi **kullanılmaz**. Tercih
yalnızca `localStorage`'da saklanır (TR/EN/DE).
