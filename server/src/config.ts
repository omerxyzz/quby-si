import fs from "node:fs";
import path from "node:path";

function loadDotEnv() {
  const envPath = path.resolve(import.meta.dirname, "../.env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadDotEnv();

function env(key: string, fallback = ""): string {
  const value = process.env[key];
  return value === undefined || value === "" ? fallback : value;
}

export const config = {
  port: Number(env("PORT", "4000")),
  appEnv: env("APP_ENV", "development"),
  isProd: env("APP_ENV", "development") === "production",
  appUrl: env("APP_URL", "http://localhost:5174").replace(/\/+$/, ""),
  google: {
    clientId: env("GOOGLE_CLIENT_ID"),
    clientSecret: env("GOOGLE_CLIENT_SECRET"),
    redirectUri: `${env("APP_URL", "http://localhost:5174").replace(/\/+$/, "")}/api/auth/google/callback`,
    get enabled() {
      return Boolean(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET"));
    },
  },
  smtp: {
    host: env("SMTP_HOST"),
    port: Number(env("SMTP_PORT", "465")),
    user: env("SMTP_USER"),
    pass: env("SMTP_PASS"),
    from: env("MAIL_FROM", "Quby.si <no-reply@localhost>"),
    get enabled() {
      return Boolean(env("SMTP_HOST") && env("SMTP_USER") && env("SMTP_PASS"));
    },
  },
  // Veri kökü: Railway gibi platformlarda volume'un takıldığı dizin (ör. /data).
  // Belirtilmezse kaynak kodun yanındaki klasörler kullanılır (geliştirme).
  dataDir: process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(import.meta.dirname, "../data"),
  get outboxDir() {
    return path.join(this.dataDir, "outbox");
  },
  get uploadsDir() {
    return path.join(this.dataDir, "uploads");
  },
  frontendDist: path.resolve(import.meta.dirname, "../../dist"),
  session: {
    cookieName: "qd_session",
    ttlMs: 7 * 24 * 60 * 60 * 1000,
  },
};

for (const dir of [config.dataDir, config.outboxDir, config.uploadsDir]) {
  fs.mkdirSync(dir, { recursive: true });
}
