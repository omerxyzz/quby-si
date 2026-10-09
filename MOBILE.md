# Quby.si Mobil Uygulama (iOS + Android)

**Expo / React Native** tabanlı gerçek native arayüz (WebView DEĞİL). Tek kod tabanı, her iki platform.
API olarak quby.si'nin kendi sunucusunu kullanır (Bearer token ile, token cihazda güvenli depoda `expo-secure-store` ile saklanır).

## Durum (v1 temel)
- ✅ Giriş / Kayıt / Şifremi unuttum (API'ye bağlı, gerçek)
- ✅ Pano: bugünün etkinlikleri + görevleri
- ✅ Görevler: listele, ekle, tamamla (çek-yenile)
- ✅ Çalışma Kartları: desteler + karta dokun-çevir
- ✅ Ayarlar: hesap bilgisi, **hesabımı sil** (Apple 5.1.1 şartı), çıkış
- ⏭ Sıradaki: takvim görünümü, notlar, sesli plan (mikrofon kaydı), bildirimler (expo-notifications + push)

## Geliştirme
```bash
cd mobile
npm install
npm start            # Expo DevTools açılır; telefonunda Expo Go ile QR okut
```
Yerel API'ye bağlamak için `app.json → extra.apiUrl` değerini `http://BILGISAYAR_IP:4000` yap (telefon aynı ağda).

## Mağaza derlemesi (EAS Build — Mac'siz iOS derlemesi dahil)
```bash
npm install -g eas-cli
eas login             # expo.dev hesabı (ücretsiz)
eas build --platform android --profile production   # .aab (Play Store)
eas build --platform ios --profile production       # .ipa (App Store)
```
İlk derlemede Android keystore / iOS sertifikası EAS otomatik üretir ve saklar.

## Yayınlama
- **Google Play** ($25, tek seferlik): play.console.google.com → Uygulama oluştur → .aab yükle → İç test → Üretim. Veri güvenliği formu + gizlilik politikası (quby.si/privacy) gerekir.
- **App Store** ($99/yıl): appstoreconnect.apple.com → Yeni uygulama → .ipa yükle (EAS submit ile otomatik: `eas submit --platform ios`). TestFlight'ta kendinde test et → incelemeye gönder.

## İnceleme reddi önleme (önemli!)
1. **Uygulama içi hesap silme** → Ayarlar'da VAR ✅ (Apple 5.1.1(v) zorunlu).
2. **Ödeme kuralı:** Dijital ürün (Pro/Max) satışını uygulama İÇİNDE Stripe/iyzico ile yapma → reddedilir. Ya In-App Purchase entegre et (react-native-iap) ya da uygulamada plan satışına hiç değinme (şu anki hali: "web'den yönet" bilgisi veriyor — güvenli taraf).
3. **Giriş çeşitliliği:** Şu an sadece e-posta+şifre var → Apple'ın "Sign in with Apple" zorunluluğu tetiklenmez. Google girişini mobil uygulamaya eklersen MUTLAKA Sign in with Apple de ekle.
4. **Demo hesabı:** İnceleme notuna `info@quby.si` tarzı çalışan bir test hesabı yaz (App Store Connect → App Review Information).
5. Boş ekran yok: her sekme gerçek veriyle çalışıyor; ilk açılışta giriş yapılmadan içerik yok (bu kabul edilir bir akış).
6. `ITSAppUsesNonExemptEncryption: false` (app.json'da ✅) — standart HTTPS kullanımı için beyan.

## Bilinen sınırlar
- Sesli plan / fotoğraf yükleme / AI sohbet henüz mobilde yok (web'de tamam) — v2 backlog.
- Push bildirim yok (v2: expo-notifications).
- Uygulama adı/ikonları: `app.json` → icon/splash asset'leri ekle (1024×1024 PNG marka ikonu).
