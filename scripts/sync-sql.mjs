import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Source unique : supabase/install.sql → constante embarquée par la Function Cloudflare.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sql = readFileSync(resolve(root, "supabase/install.sql"), "utf8");
const target = resolve(root, "functions/api/supabase/installSql.ts");
mkdirSync(dirname(target), { recursive: true });
const content = `// Fichier généré par scripts/sync-sql.mjs depuis supabase/install.sql — ne pas éditer à la main.\nexport const INSTALL_SQL = ${JSON.stringify(sql)};\n`;
writeFileSync(target, content);
console.log(`installSql.ts synchronisé (${sql.length} caractères).`);
