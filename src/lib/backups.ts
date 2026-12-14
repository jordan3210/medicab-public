import "server-only";
import fs from "fs/promises";
import path from "path";
import { fullBackup } from "./exporter";
import { getSettings } from "./db";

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
  await copyBackup(name);
  return name;
}

const COPY_STATUS = path.join(BACKUP_DIR, "copie.status.json");
export type CopyStatus = { date: string; ok: boolean; dir: string; file?: string; error?: string };

/** Copie la sauvegarde dans le dossier choisi dans Paramètres (clé USB, OneDrive…) */
async function copyBackup(name: string) {
  const dir = (await getSettings()).backupCopyDir.trim();
  if (!dir) return;
  let status: CopyStatus;
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.copyFile(path.join(BACKUP_DIR, name), path.join(dir, name));
    const copies = (await fs.readdir(dir)).filter((f) => f.startsWith("medicab_") && f.endsWith(".json")).sort().reverse();
    for (const old of copies.slice(KEEP)) await fs.unlink(path.join(dir, old)).catch(() => {});
    status = { date: new Date().toISOString(), ok: true, dir, file: name };
  } catch (e) {
    status = { date: new Date().toISOString(), ok: false, dir, error: e instanceof Error ? e.message : String(e) };
    console.error("copie sauvegarde", e);
  }
  await fs.writeFile(COPY_STATUS, JSON.stringify(status)).catch(() => {});
}

export async function lastCopyStatus(): Promise<CopyStatus | null> {
  try { return JSON.parse(await fs.readFile(COPY_STATUS, "utf8")); } catch { return null; }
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
