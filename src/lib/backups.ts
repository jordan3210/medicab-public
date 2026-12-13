import "server-only";
import fs from "fs/promises";
import path from "path";
import { fullBackup } from "./exporter";

export const BACKUP_DIR = path.join(process.cwd(), "backups");
const KEEP = 30;

export async function listBackups() {
  try {
    const files = (await fs.readdir(BACKUP_DIR)).filter((f) => f.endsWith(".json"));
    const stats = await Promise.all(
      files.map(async (f) => {
        const st = await fs.stat(path.join(BACKUP_DIR, f));
        return { name: f, size: st.size, date: new Date(st.mtimeMs) };
      }),
    );
    return stats.sort((a, b) => b.date.getTime() - a.date.getTime());
  } catch {
    return [];
  }
}

export async function writeBackup(tag = "auto") {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const name = `medicab_${tag}_${new Date().toISOString().slice(0, 23).replace(/[:T.]/g, "-")}.json`;
  await fs.writeFile(path.join(BACKUP_DIR, name), JSON.stringify(await fullBackup()));
  const all = await listBackups();
  for (const old of all.slice(KEEP)) await fs.unlink(path.join(BACKUP_DIR, old.name)).catch(() => {});
  return name;
}

/** Sauvegarde automatique : au plus une fois par 24 h */
let checking = false;
export async function autoBackupIfDue() {
  if (checking) return;
  checking = true;
  try {
    const last = (await listBackups())[0];
    if (!last || Date.now() - last.date.getTime() > 24 * 3600 * 1000) await writeBackup("auto");
  } catch (e) {
    console.error("auto-backup", e);
  } finally {
    checking = false;
  }
}
