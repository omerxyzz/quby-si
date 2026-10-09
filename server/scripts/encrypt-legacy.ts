// KVKK geçişi: eski plaintext satırları (inbox foto notları + seed notları) şifreler.
import "../src/config.js";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { encryptField } from "../src/crypto.js";

const dbPath = join(import.meta.dirname, "../data/quby.db");
const db = new DatabaseSync(dbPath);

let n = 0;
for (const row of db.prepare("SELECT id, content FROM inbox_items WHERE content IS NOT NULL AND content NOT LIKE 'enc:v1:%'").all() as { id: string; content: string }[]) {
  db.prepare("UPDATE inbox_items SET content = ? WHERE id = ?").run(encryptField(row.content), row.id);
  n++;
}
console.log("inbox_items şifrelendi:", n);

let m = 0;
for (const row of db.prepare("SELECT id, title, content FROM notes WHERE (title IS NOT NULL AND title NOT LIKE 'enc:v1:%') OR (content IS NOT NULL AND content NOT LIKE 'enc:v1:%')").all() as { id: string; title: string; content: string }[]) {
  const title = row.title?.startsWith("enc:v1:") ? row.title : encryptField(row.title);
  const content = row.content?.startsWith("enc:v1:") ? row.content : encryptField(row.content);
  db.prepare("UPDATE notes SET title = ?, content = ? WHERE id = ?").run(title, content, row.id);
  m++;
}
console.log("notes şifrelendi:", m);

let k = 0;
for (const row of db.prepare("SELECT id, title FROM subtasks WHERE title IS NOT NULL AND title NOT LIKE 'enc:v1:%'").all() as { id: string; title: string }[]) {
  db.prepare("UPDATE subtasks SET title = ? WHERE id = ?").run(encryptField(row.title), row.id);
  k++;
}
console.log("subtasks şifrelendi:", k);
db.close();
