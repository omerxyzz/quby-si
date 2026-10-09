import fs from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import { config } from "./config.js";
import { logEvent } from "./logs.js";

let transporter: Transporter | null = null;

if (config.smtp.enabled) {
  transporter = nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    requireTLS: config.smtp.port === 587,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
}

/** "Ad <eposta>" biçimini ayrıştırır. */
function parseFrom(from: string): { name: string; email: string } {
  const m = from.match(/^(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1].trim() || "Quby.si", email: m[2].trim() };
  return { name: "Quby.si", email: from.trim() };
}

/**
 * Brevo HTTP e-posta API'si — Railway gibi SMTP portlarını kapalı
 * platformlardan gönderim için. BREVO_API_KEY tanımlıysa SMTP yerine kullanılır.
 */
async function sendViaBrevo(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error("BREVO_API_KEY tanımlı değil");
  const sender = parseFrom(config.smtp.from);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Brevo ${res.status}: ${body.slice(0, 150)}`);
    }
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  // 1) Brevo HTTP API (BREVO_API_KEY varsa — SMTP kapalı platformlarda tercih edilen yol)
  if (process.env.BREVO_API_KEY) {
    try {
      await sendViaBrevo(to, subject, html);
      return;
    } catch (err) {
      console.error("[brevo] gönderim başarısız, SMTP/outbox'a düşülüyor:", err instanceof Error ? err.message : err);
      logEvent("smtp", "Brevo ile gonderim basarisiz", {
        level: "warn",
        meta: { to: "kayitli", hata: (err instanceof Error ? err.message : String(err)).slice(0, 200) },
      });
    }
  }

  // 2) Klasik SMTP (yerel geliştirmede ve izin veren platformlarda)
  if (transporter) {
    try {
      await transporter.sendMail({ from: config.smtp.from, to, subject, html });
      return;
    } catch (err) {
      // SMTP hatası akışı bozmasın: hataları logla, geliştirme kutusuna yaz.
      console.error(
        "[smtp] gönderim başarısız, outbox'a yazılıyor:",
        err instanceof Error ? err.message : err,
      );
      logEvent("smtp", "E-posta gonderimi basarisiz (outbox yedegi)", {
        level: "warn",
        meta: {
          to: "kayitli",
          subject,
          hata: (err instanceof Error ? err.message : String(err)).slice(0, 200),
        },
      });
    }
  }
  // Geliştirme taşıyıcısı: e-postayı dosyaya yazar, akış test edilebilir kalır.
  const file = path.join(
    config.outboxDir,
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.eml`,
  );
  fs.writeFileSync(
    file,
    `X-Quby-Dev: true\nTo: ${to}\nSubject: ${subject}\nDate: ${new Date().toISOString()}\nContent-Type: text/html; charset=utf-8\n\n${html}`,
    "utf8",
  );
}

export function verificationEmail(name: string, link: string): string {
  // Kasıtlı olarak sade işlemsel biçim: kart/düğme içeren HTML'ler Gmail'de
  // Promosyon sekmesine düşüyor. Düz metin + bağlantı birincil kutuya uğrar.
  return `<!doctype html><html lang="tr"><body style="margin:0;font-family:Arial,Helvetica,sans-serif;padding:24px;color:#202333">
  <p style="font-size:15px;font-weight:700;margin:0 0 12px">Quby.si</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Merhaba ${escapeHtml(name)},</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    Hesabını doğrulamak için aşağıdaki bağlantıyı aç. Bağlantı 24 saat geçerlidir ve tek kullanımlıktır.
  </p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    <a href="${escapeHtml(link)}" style="color:#5a4bd1">E-postamı doğrula</a>
  </p>
  <p style="font-size:12px;line-height:1.6;color:#7b8194;margin:0 0 8px">
    Bağlantı çalışmıyorsa tarayıcına kopyala:<br>
    ${escapeHtml(link)}
  </p>
  <p style="font-size:12px;color:#7b8194;margin:0">
    Bu hesabı sen oluşturmadıysan bu e-postayı yok sayabilirsin.
  </p>
</body></html>`;
}

export function loginHintEmail(link: string): string {
  return `<!doctype html><html lang="tr"><body style="margin:0;font-family:Arial,Helvetica,sans-serif;padding:24px;color:#202333">
  <p style="font-size:15px;font-weight:700;margin:0 0 12px">Quby.si</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Bu e-posta ile bir hesabın var.</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    Kayıt olmaya çalıştığın e-posta adresi sistemimizde kayıtlı. Hesabına giriş yapmak için:
    <a href="${escapeHtml(config.appUrl)}/#/login" style="color:#5a4bd1">giriş sayfasını</a> kullanabilirsin.
  </p>
</body></html>`;
}

export function resetPasswordEmail(name: string, link: string): string {
  return `<!doctype html><html lang="tr"><body style="margin:0;font-family:Arial,Helvetica,sans-serif;padding:24px;color:#202333">
  <p style="font-size:15px;font-weight:700;margin:0 0 12px">Quby.si</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 12px">Merhaba ${escapeHtml(name)},</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    Şifreni sıfırlamak için aşağıdaki bağlantıyı aç. Bağlantı 1 saat geçerlidir ve tek kullanımlıktır.
  </p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 16px">
    <a href="${escapeHtml(link)}" style="color:#5a4bd1">Şifremi sıfırla</a>
  </p>
  <p style="font-size:12px;line-height:1.6;color:#7b8194;margin:0 0 8px">
    Bağlantı çalışmıyorsa tarayıcına kopyala:<br>
    ${escapeHtml(link)}
  </p>
  <p style="font-size:12px;color:#7b8194;margin:0">
    Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.
  </p>
</body></html>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
