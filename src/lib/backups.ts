import "server-only";
import fs from "fs/promises";
import path from "path";
import { fullBackup } from "./exporter";
import { db, getSettings, IS_WEB } from "./db";

// Installation locale : fichiers dans ./backups (+ copie USB/OneDrive).
// Service web : le disque du serveur est effacé à chaque redéploiement, les sauvegardes sont donc stockées en base.
export const BACKUP_DIR = path.join(process.cwd(), "backups");
const KEEP = IS_WEB ? 14 : 30;

export type BackupInfo = { name: string; size: number; date: Date };

export async function listBackups(): Promise<BackupInfo[]> {
  if (IS_WEB) {
    const rows = await db.backup.findMany({ select: { name: true, size: true, createdAt: true }, orderBy: { createdAt: "desc" } });
    return rows.map((r) => ({ name: r.name, size: r.size, date: r.createdAt }));
  }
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

export async function readBackup(name: string): Promise<string | null> {
  const n = path.basename(name);
  if (IS_WEB) return (await db.backup.findUnique({ where: { name: n } }))?.data ?? null;
  return fs.readFile(path.join(BACKUP_DIR, n), "utf8").catch(() => null);
}

export async function writeBackup(tag = "auto") {
  const name = `medicab_${tag}_${new Date().toISOString().slice(0, 23).replace(/[:T.]/g, "-")}.json`;
  const json = JSON.stringify(await fullBackup());
  if (IS_WEB) {
    await db.backup.create({ data: { name, size: Buffer.byteLength(json), data: json } });
    const old = (await listBackups()).slice(KEEP).map((b) => b.name);
    if (old.length) await db.backup.deleteMany({ where: { name: { in: old } } });
    return name;
  }
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  await fs.writeFile(path.join(BACKUP_DIR, name), json);
  const all = await listBackups();
  for (const o of all.slice(KEEP)) await fs.unlink(path.join(BACKUP_DIR, o.name)).catch(() => {});
  await copyBackup(name);
  return name;
}

const COPY_STATUS = path.join(BACKUP_DIR, "copie.status.json");
export type CopyStatus = { date: string; ok: boolean; dir: string; file?: string; error?: string };

/** Copie la sauvegarde dans le dossier choisi dans Paramètres (clé USB, OneDrive…), installation locale uniquement */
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
  if (IS_WEB) return null;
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
