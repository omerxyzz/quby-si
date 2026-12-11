# Quby.si — Railway Kurulum Rehberi (adım adım)

Bu rehber, uygulamayı **Railway** üzerinde yayınlayıp **quby.si** alan adını **Cloudflare DDoS korumasıyla** bağlamanın tüm adımlarını içerir. Toplam süre: ~30-40 dakika.

> Hazırlıkları zaten yapıldı: `railway.json` (build/start komutları), Node 22 zorunluluğu, `DATA_DIR` desteği, `.gitignore` ve ilk commit yerinde. Veritabanı + yüklenen dosyalar volume'da kalıcı olur.

---

## 0. Ön koşullar

- **GitHub hesabı** (yoksa github.com'dan ücretsiz aç)
- **Railway hesabı** — railway.app → "Login with GitHub"
- Railway **Hobby planı** (~$5/ay, kredi/banka kartı ister; tek servis için yeterli)
- Cloudflare ücretsiz hesabı (cloudflare.com)
- Hostinger giriş bilgilerin (alan adı + e-posta)

---

## 1. Kodu GitHub'a yükle (5 dk)

1. github.com → sağ üst **+** → **New repository**
2. Ad: `quby-si` · Görünürlük: **Private** → **Create repository**
3. Bilgisayarında **Git Bash** aç ve şunları çalıştır (klasör: `C:\Users\0x0\Desktop\quby.si`):

```bash
cd /c/Users/0x0/Desktop/quby.si
git remote add origin https://github.com/KULLANICI_ADIN/quby-si.git
git branch -M main
git push -u origin main
```

> İlk push'ta GitHub kullanıcı adı + şifre ister: şifre yerine **Personal Access Token** kullanman gerekir (GitHub → Settings → Developer settings → Personal access tokens → Generate). Ya da [GitHub Desktop](https://desktop.github.com) ile sürükle-bırak da olur.

---

## 2. Railway projesi oluştur (5 dk)

1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → `quby-si`'yi seç.
2. Build otomatik başlar (~2-3 dk). Bu aşamada hata verirse önemli değil — önce aşağıdaki ayarları yap, sonra yeniden deploy eder.

---

## 3. Volume ekle — VERİLER KALICI OLSUN (kritik, 1 dk)

Servis → **Settings** → **Volumes** → **New Volume**:
- **Mount path:** `/data`

Bu olmadan veritabanı her deploy'da sıfırlanır!

---

## 4. Ortam değişkenleri (5 dk)

Servis → **Settings** → **Variables** → **Raw Editor** ile şu bloğu yapıştır (değerleri doldur):

```env
APP_ENV=production
APP_URL=https://quby-si-xxxx.up.railway.app   # ADIM 6'daki geçici adres; domain bağlanınca https://quby.si yapılır
DATA_DIR=/data
ADMIN_EMAILS=info@quby.si

ENCRYPTION_KEY=BURAYA_64_KARAKTER_RASTGELE_HEX
EVREN_API_KEY=evren_llm_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=info@quby.si
SMTP_PASS=991301257oK!
MAIL_FROM=Quby.si <info@quby.si>
```

**ENCRYPTION_KEY üretmek için** (Git Bash / PowerShell):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> ⚠️ **ENCRYPTION_KEY'i bir yere kaydet** (密码 yöneticin/notun). Tüm kullanıcı verileri bu anahtarla şifreli — kaybedersen hiçbir veri geri okunamaz. Girmezsen sunucu ilk açılışta otomatik üretir ve volume'a yazar (yine çalışır ama elle belirlemek daha güvenlidir).

Kaydettikten sonra Railway otomatik yeniden deploy eder.

---

## 5. Çalıştığını doğrula (2 dk)

1. Servis → **Settings** → **Networking** → **Generate Domain** → `https://quby-si-xxxx.up.railway.app` benzeri adres gelir.
2. Tarayıcıda aç: landing sayfası görünmeli.
3. `https://...up.railway.app/api/health` → `{"ok":true}` dönüyorsa API ayakta demektir.

**Admin hesabın:** sitede normal şekilde **kayıt ol** (info@quby.si ile). `ADMIN_EMAILS` yüzünden otomatik yönetici olur. Doğrulama e-postası gerçek SMTP ile info@quby.si kutusuna düşer → linke tıkla → giriş yap.

---

## 6. quby.si'yi bağla + Cloudflare DDoS koruması (15 dk)

### 6a. Alan adını Cloudflare'e al
1. [cloudflare.com](https://cloudflare.com) → ücretsiz hesap → **Add a site** → `quby.si` → **Free** planı.
2. Cloudflare sana 2 nameserver verir (ör. `xxx.ns.cloudflare.com`).
3. **Hostinger hPanel** → Domainler → quby.si → **Nameserver** bölümü → mevcut Hostinger NS'leri Cloudflare'inkilerle değiştir.
4. (Yayılım 5 dk - 1 saat. Hostinger'deki e-posta DNS kayıtları otomatik Cloudflare'e kopyalanır; MX kayıtları göründüğünden emin ol.)

### 6b. Railway'e özel alan adı ekle
1. Railway servis → **Settings** → **Networking** → **Custom Domain** → `quby.si` yaz.
2. Railway sana bir **CNAME hedefi** verir (ör. `zzzz.up.railway.app`).
3. Cloudflare → DNS → **Kayıt ekle**: Tür `CNAME` · Ad `@` · Hedef: Railway'in verdiği adres · **Proxy durumu: TURUNCU (açık)** ← DDoS koruması budur.
4. Cloudflare → **SSL/TLS** → mod: **Full** (Strict değil; Railway kendi sertifikasını yenilediği için Full yeterli ve sorun çıkarmaz).
5. Railway Variables'a dön: `APP_URL=https://quby.si` olarak güncelle (e-posta linkleri ve cookie'ler doğru olsun).

### 6c. Ek Cloudflare ayarları (önerilir)
- **Security → Bots**: Bot Fight Mode açık.
- **Security → Settings**: Security Level "Medium".
- **Rules → Rate Limiting**: ücretsiz planda 1 kural — `quby.si/api/auth/*` için 10 istek/10 sn "Block" iyi bir başlangıç.

---

## 7. Bütçe notu

Hobby plan $5/ay: içinde $5 kullanım kredisi var; tek küçük servis + 1 GB volume aylık ~$3-5 tüketir. Kullanım artarsa (kullanıcı sayısı) Railway uyarır; o noktada plan yükseltir veya VPS'e taşırsın (veritabanı dosyasını kopyalayarak, yarım saatlik iş).

---

## 8. Sorun giderme

| Belirti | Çözüm |
|---|---|
| Deploy başarısız | Deployments → ilgili deploy → **View Logs**. `tsx not found` görürsen Variables'a `NIXPACKS_NODE_VERSION=22` ekle |
| Site açılıyor, giriş çalışmıyor | `APP_URL` ile gerçek adres farklı olabilir → Variables'ta eşitle |
| Veritabanı boşaldı | Volume bağlı mı? (Settings → Volumes, `/data`) + `DATA_DIR=/data` var mı? |
| E-posta gitmiyor | SMTP_* değişkenleri; yine de gitmezse `/data/outbox` içine düşer (Railway terminal: servis → Settings → "Railway CLI" ya da View → shell) |
| Logları görmek | Servis → **Deployments** → en üstteki → **View Logs** (canlı akış) |
| Yeni sürüm çıkarmak | Git Bash: `git add -A && git commit -m "..." && git push` → Railway otomatik deploy eder |

---

## Yayın sonrası kontrol listesi

- [ ] `https://quby.si` açılıyor, kayıt/giriş çalışıyor
- [ ] `https://quby.si/api/health` → `{"ok":true}`
- [ ] Doğrulama e-postası geliyor
- [ ] Sesli plan / sohbet / fotoğraftan not / çalışma kartları denendi
- [ ] Yüklenen dosya (Hızlı Notlar → fotoğraf) indirilebiliyor
- [ ] Cloudflare paneli → Security → Events'te trafik görünüyor
