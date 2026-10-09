import { buildApp } from "./http.js";
import { config } from "./config.js";

const app = buildApp();

app.listen(config.port, () => {
  console.log(`Quby.si API hazır: http://localhost:${config.port}`);
  console.log(`  Ortam: ${config.appEnv}`);
  console.log(`  Google girişi: ${config.google.enabled ? "etkin" : "kapalı (.env'de ayarlanmadı)"}`);
  console.log(`  SMTP: ${config.smtp.enabled ? config.smtp.host : "kapalı → e-postalar server/outbox'a yazılıyor"}`);
});
