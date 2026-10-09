// Compares i18n dictionary keys: tr.ts is the source of truth.
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "src", "i18n");
const keys = (f) => {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  return new Set([...src.matchAll(/^\s*"([^"]+)"\s*:/gm)].map((m) => m[1]));
};

const tr = keys("tr.ts");
for (const f of ["en.ts", "de.ts"]) {
  const other = keys(f);
  const missing = [...tr].filter((k) => !other.has(k));
  const extra = [...other].filter((k) => !tr.has(k));
  console.log(f, "missing:", JSON.stringify(missing));
  console.log(f, "extra:", JSON.stringify(extra));
}
