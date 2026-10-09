# Quby.si — Takvim ve Verimlilik Uygulaması

> Bu sürüm: SQL'de tam şifreleme (KVKK), yönetici paneli, plan/abonelik sistemi,
> landing + fiyatlandırma, TR/EN/DE çoklu dil.

Quby.si; takvim, görev yönetimi, hızlı yakalama (gelen kutusu), notlar, çalışma
planı ve alışkanlık takibini tek hesap altında birleştiren tam çalışır kişisel
verimlilik uygulamasıdır. Frontend React + TypeScript + Vite + Tailwind, backend
Node.js (Express) + SQLite (`node:sqlite`, tamamen parametreli sorgular) ile yazılmıştır.

## Çalıştırma (geliştirme)

```bash
npm install                # frontend bağımlılıkları
cd server && npm install   # backend bağımlılıkları
```

İki terminal:

```bash
npm run dev                                        # frontend → http://localhost:5174
cd server && cp .env.example .env && npm run dev   # API → http://localhost:4000
```

Frontend, `/api` isteklerini otomatik olarak 4000 portuna yönlendirir (Vite proxy).

## Üretim (tek süreç)

```bash
npm run build                 # frontend → dist/
cd server
APP_ENV=production APP_URL=https://alanadiniz.com npm run start
```

Express, `dist/` içeriğini aynı origin'den servis eder (SPA fallback dahil) —
cookie/CORS karmaşası olmaz. VPS/Hostinger Node.js barındırmada `npm run start`
için bir süreç yöneticisi (pm2/systemd) önerilir.

## Ortam değişkenleri (`server/.env`)

| Değişken | Açıklama |
| --- | --- |
| `PORT` | API portu (varsayılan 4000) |
| `APP_ENV` | `production` → Secure cookie + genel hata mesajları |
| `APP_URL` | Uygulamanın kök adresi (e-posta bağlantıları ve OAuth yönlendirmesi) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth (aşağıda kurulum) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `MAIL_FROM` | E-posta gönderimi |

Boş bırakılan değerlerde uygulama "güvenli varsayılanla" çalışır: SMTP yoksa
e-postalar `server/outbox/*.eml` dosyalarına yazılır, Google kapalıysa giriş
sayfasındaki Google düğmesi gizlenir.

## Google ile giriş kurulumu

1. https://console.cloud.google.com → yeni proje → *APIs & Services → OAuth consent screen* (External) → uygulama adı.
2. *Credentials → Create credentials → OAuth client ID → Web application*.
3. **Authorized redirect URI:** `https://alanadiniz.com/api/auth/google/callback`
   (geliştirmede `http://localhost:5174/api/auth/google/callback`).
4. Client ID/Secret değerlerini `server/.env`'e yaz, sunucuyu yeniden başlat.

Akış: `/api/auth/google` → Google onayı → `/api/auth/google/callback`
(state + nonce doğrulaması, id_token `iss`/`aud`/`exp` kontrolleri) → oturum.
Aynı e-postalı şifreli hesap varsa hesap birleştirilir; Google e-postaları
doğrulanmış sayılır.

## Hostinger e-postası ile doğrulama postaları

Hostinger domain posta kutuları SMTP ile çalışır:

1. hPanel → *E-posta hesapları* → kutu oluştur (ör. `no-reply@sizinalaniniz.com`).
2. `server/.env`:
   ```
   SMTP_HOST=smtp.hostinger.com
   SMTP_PORT=465
   SMTP_USER=no-reply@sizinalaniniz.com
   SMTP_PASS=kutu-şifresi
   MAIL_FROM="Quby.si <no-reply@sizinalaniniz.com>"
   ```
3. Sunucuyu yeniden başlat. Kayıtta gönderilen doğrulama bağlantısı 24 saat
   geçerli ve tek kullanımlıktır; doğrulanmamış hesaplarla giriş engellenir.

## Güvenlik katmanı

- **SQL:** Tüm sorgular parametreli (`?`); string birleştirme yok. SQLite dosyası `server/data/`.
- **Şifreler:** scrypt (N=32768) + kullanıcı başına tuz, timing-safe karşılaştırma.
- **Oturumlar:** Sunucu tarafında DB'de tutulan, SHA-256 özeti saklanan 256-bit
  token'lar; `HttpOnly + SameSite=Strict` cookie (üretime `Secure`). Çıkışta geçersiz kalır.
- **CSRF:** State-değiştiren API çağrıları `X-Requested-With: fetch` başlığı ister + SameSite=Strict.
- **Hız limitleri:** genel 400/5dk, giriş 10/15dk, kayıt 5/sa, doğrulama yeniden gönderme 3/sa, yükleme 30/sa.
- **Dosya yükleme:** Sadece bellekte kabul → **magic-byte** doğrulaması (JPG/PNG/WEBP)
  → rastgele isimle kullanıcı klasörüne yazım; 5 MB üst limit; indirme yalnızca
  sahibine, `nosniff` + doğrulanmış Content-Type ile.
- **Doğrulama:** Tüm girdiler zod şemasından geçer (enum, biçim, uzunluk, gerçek takvim tarihi).
- **Başlıklar:** helmet (CSP, HSTS, nosniff, frame-ancestors none, referrer-policy same-origin).
- **Hesap sayımı önleme:** Kayıt her zaman aynı yanıtı döner; varolan e-postaya
  sahibine bilgi postası gider. Giriş hataları tek tip mesaj.
- **IDOR:** Her sorgu `user_id` ile kapsamlı; UUID anahtarlar tahmin dirençli.

## Test raporları (subagent ekipleriyle)

- **Fonksiyonel test ekibi:** 12/12 senaryo geçti (kayıt→doğrulama→giriş→çıkış,
  tüm modüllerde CRUD, dashboard tutarlılığı, kullanıcı izolasyonu).
- **Entegrasyon test ekibi:** statik servis, SPA fallback, güvenlik başlıkları,
  kimlik kapısı (401), CSRF (403), bozuk JSON (400) — 9/10 tam, 1 koşullu.
- **Saldırı ekibi 1 (enjeksiyon/Yetki):** SQLi, IDOR, XSS, token replay,
  doğrulama atlama, enumeration — **hepsi GÜVENLİ**; 1 düşük bulgu (imkânsız tarih
  kabulü) düzeltildi ve doğrulandı.
- **Saldırı ekibi 2 (upload/hız limiti):** sahte uzantı, content-type spoofing,
  yol geçişi, büyük dosya, hibrit dosya, login patlaması, flood — **10/10 GÜVENLİ**.

Bulgulardan düzeltilenler: doğrulanmamış e-postayla giriş artık engelli (403),
`dueDate` artık gerçek takvim günü olmak zorunda.

## Sayfalar

`#/dashboard` `#/calendar` `#/tasks` `#/inbox` `#/notes` `#/study` `#/habits`
`#/settings` + `#/login` `#/register` `#/verify`. Oturum açmadan uygulama
sayfalarına erişilemez; giriş sonrası veriler kullanıcıya aittir (yeni hesaba
realist başlangıç verisi yüklenir, hepsi silinebilir).


## Şifreleme (veri istirahat hâlinde — KVKK)

Tüm kişisel içerik alanları (e-posta, ad, görev/not/etkinlik/alışkanlık/ders/sınav
içerikleri) **AES-256-GCM** ile şifrelenir (`enc:v1:...`). E-posta aramaları
HMAC-SHA256 **kör indeksi** ile yapılır. Yüklenen fotoğraflar diskte şifreli
tutulur ve yalnızca sahibi çözer. Anahtar: `ENCRYPTION_KEY` (yoksa ilk açılışta
`server/data/.enc.key` üretilir). Ayrıntılı veri akışı analizi: [PRIVACY.md](PRIVACY.md).

## Yönetici paneli

- `#/admin` (yalnızca yöneticiler; kenar çubuğunda kalkan simgesi)
- Üye listesi (e-posta/ad çözülür), plan değiştirme, KVKK tam silme,
  sistem günlükleri (kayıt/giriş/şifre/yükleme/limit olayları), istatistikler ve
  14 günlük kayıt grafiği.
- Yönetici atama: `server/.env` → `ADMIN_EMAILS=eposta@ornek.com` (girişte otomatik
  yükseltilir) veya `cd server && npm run make-admin -- eposta@ornek.com`.

## Planlar ve limitler (sunucu tarafında uygulanır)

| | Bedava | Pro | Max |
|---|---|---|---|
| Görev | 100 | 50.000 | Sınırsız |
| Not | 20 | 5.000 | Sınırsız |
| Ders | 3 | 20 | Sınırsız |
| Alışkanlık | 5 | 25 | Sınırsız |
| Gelen kutusu / fotoğraf | 25 / 10 | 1.000 / 500 | Sınırsız |

`.edu` / `.edu.tr` uzantılı e-postayla kayıt → **Pro 3 ay ücretsiz** (otomatik).
Limit aşımı: `403 {code:"plan_limit"}`.

## Landing ve çoklu dil

- `#/` → tek sayfa landing (hero, özellikler, Bedava/Pro/Max fiyatlandırma, edu bandı).
  Oturum açanlar doğrudan panele yönlenir.
- Dil: sistem dili otomatik algılanır (TR/EN/DE); seçici başlıkta ve landing'de.
  Tercih tarayıcıda saklanır. Fontlar self-host (dış CDN isteği yok).

## Bilinen notlar

- `GET /api/admin/users?search=` arama terimini URL'de taşır (yöneticiya özel,
  HTTPS altında önerilir) — PRIVACY.md'de belgelendi.
- Ödeme entegrasyonu yoktur; plan değişikliği yönetici panelindendir.
