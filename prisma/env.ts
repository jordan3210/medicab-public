// Charge le fichier .env (scripts lancés avec tsx, hors de Next.js / de la CLI Prisma).
import fs from "fs";
import path from "path";

const fichier = path.join(__dirname, "..", ".env");
if (fs.existsSync(fichier)) {
  for (const ligne of fs.readFileSync(fichier, "utf8").split(/\r?\n/)) {
    const m = ligne.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}
