import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";

/**
 * KVKK / güvenlik: veri istirahat hâlinde (at-rest) şifreleme.
 * - Metin alanları AES-256-GCM ile şifrelenir: "enc:v1:<iv>:<tag>:<ct>" (base64).
 * - E-posta gibi aranabilir alanlar için HMAC-SHA256 kör indeks (blind index) kullanılır;
 *   böylece veritabanından e-posta plain metin aranamaz ama giriş/kayıt çalışır.
 * - Anahtar: ENCRYPTION_KEY (64 hex) yoksa ilk açılışta üretilip server/data/.enc.key'e yazılır.
 */

const PREFIX = "enc:v1:";

let cachedKey: Buffer | null = null;

function masterKey(): Buffer {
  if (cachedKey) return cachedKey;
  const envKey = process.env.ENCRYPTION_KEY;
  if (envKey && /^[0-9a-fA-F]{64}$/.test(envKey)) {
    cachedKey = Buffer.from(envKey, "hex");
    return cachedKey;
  }
  const keyFile = path.join(config.dataDir, ".enc.key");
  if (fs.existsSync(keyFile)) {
    const hex = fs.readFileSync(keyFile, "utf8").trim();
    if (/^[0-9a-fA-F]{64}$/.test(hex)) {
      cachedKey = Buffer.from(hex, "hex");
      return cachedKey;
    }
  }
  const generated = randomBytes(32).toString("hex");
  fs.writeFileSync(keyFile, generated, "utf8");
  try {
    fs.chmodSync(keyFile, 0o600);
  } catch {
    // Windows'ta chmod etkisiz olabilir; dosya yine de proje kökünde dışa kapalıdır.
  }
  cachedKey = Buffer.from(generated, "hex");
  return cachedKey;
}

export function encryptField(plain: string | null): string | null {
  if (plain === null || plain === undefined) return null;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ct.toString("base64")}`;
}

export function decryptField(stored: string | null): string | null {
  if (stored === null || stored === undefined) return null;
  if (!stored.startsWith(PREFIX)) return stored; // geçiş dönemi: şifresiz eski veri
  try {
    const [ivB64, tagB64, ctB64] = stored.slice(PREFIX.length).split(":");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      masterKey(),
      Buffer.from(ivB64, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagB64, "base64"));
    const pt = Buffer.concat([
      decipher.update(Buffer.from(ctB64, "base64")),
      decipher.final(),
    ]);
    return pt.toString("utf8");
  } catch {
    return null; // bozuk/aslı değiştirilmiş şifreli veri
  }
}

/** Aranabilir alanlar için deterministik kör indeks. */
export function blindIndex(value: string): string {
  return createHmac("sha256", masterKey())
    .update(value.trim().toLocaleLowerCase("tr"))
    .digest("hex");
}

export function encryptBuffer(data: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  const ct = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]);
}

export function decryptBuffer(blob: Buffer): Buffer | null {
  try {
    const iv = blob.subarray(0, 12);
    const tag = blob.subarray(12, 28);
    const ct = blob.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", masterKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]);
  } catch {
    return null;
  }
}

export function fingerprint(value: string): string {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}
