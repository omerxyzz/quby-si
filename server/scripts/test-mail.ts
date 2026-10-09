/**
 * SMTP bağlantı testi: gerçek bir e-posta gönderir.
 * Kullanım: npm run test-mail -- hedef@ornek.com
 */
import { config } from "../src/config.js";
import { sendMail } from "../src/mailer.js";

const to = process.argv[2]?.trim();
if (!to || !to.includes("@")) {
  console.error("Kullanım: npm run test-mail -- hedef@ornek.com");
  process.exit(1);
}

if (!config.smtp.enabled) {
  console.error(
    [
      "SMTP yapılandırılmamış — server/.env dosyasında şu alanları doldur:",
      "  SMTP_USER=no-reply@quby.si        (hPanel'de oluşturduğun kutu)",
      "  SMTP_PASS=kutunun-şifresi",
      "  MAIL_FROM=\"Quby.si <no-reply@quby.si>\"",
      "",
      "Hostinger: hPanel → E-posta hesapları → Kutu oluştur.",
      "Sunucu: smtp.hostinger.com, port 465 (SSL) — zaten ayarlı.",
    ].join("\n"),
  );
  process.exit(1);
}

const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f8f9fc;font-family:Arial,Helvetica,sans-serif;padding:32px">
  <table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e9ebf2;padding:36px">
    <tr><td>
      <p style="font-size:20px;font-weight:700;color:#202333;margin:0 0 4px"><span style="color:#7567f8">Q</span>uby.si</p>
      <h1 style="font-size:18px;color:#202333;margin:16px 0 8px">SMTP bağlantısı çalışıyor ✓</h1>
      <p style="font-size:14px;color:#7b8194;line-height:1.6;margin:0">
        Bu e-posta <b>${config.smtp.user}</b> kutusu üzerinden gönderildi.
        Artık kayıt doğrulama e-postaları da gerçek olarak gidecek.
      </p>
      <p style="font-size:12px;color:#7b8194;margin:24px 0 0">Quby.si • ${new Date().toLocaleString("tr-TR")}</p>
    </td></tr>
  </table>
</body></html>`;

try {
  await sendMail(to, "Quby.si — SMTP test e-postası", html);
  console.log(`✓ Test e-postası gönderildi: ${to}`);
  console.log(`  Gönderen kutu: ${config.smtp.user}`);
  console.log("  Gelen kutusunu (ve spam klasörünü) kontrol et.");
} catch (err) {
  console.error("✗ Gönderim başarısız:", err instanceof Error ? err.message : err);
  console.error("");
  console.error("İpuçları:");
  console.error("  - 535 / auth failed → kutu şifresi hatalı (hPanel → E-posta hesapları → şifre sıfırla)");
  console.error("  - Timeout → SMTP_PORT=465 ve internet bağlantısını kontrol et");
  console.error("  - Hostinger'da kutunun SMTP gönderimi açık olmalı (kutu ayarları)");
  process.exit(1);
}
