/** Kullanıcıyı komut satırından yönetici yapar: npm run make-admin -- eposta@ornek.com */
import { sql } from "../src/db.js";
import { blindIndex, decryptField } from "../src/crypto.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Kullanım: npm run make-admin -- eposta@ornek.com");
  process.exit(1);
}
const row = sql.get<{ id: string; name: string }>(
  "SELECT id, name FROM users WHERE email_hmac = ?",
  blindIndex(email),
);
if (!row) {
  console.error("Bu e-posta ile kullanıcı bulunamadı:", email);
  process.exit(1);
}
sql.run("UPDATE users SET role = 'admin' WHERE id = ?", row.id);
console.log("Yönetici yapıldı:", email, "(", decryptField(row.name), ")");
