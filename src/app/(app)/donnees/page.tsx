import { Download, FileSpreadsheet, ShieldCheck, Save } from "lucide-react";
import { requireUser, can } from "@/lib/auth";
import { PageHeader, Section } from "@/components/ui";
import { listBackups } from "@/lib/backups";
import { IS_WEB } from "@/lib/db";
import { fmtDateTime, inputDate } from "@/lib/utils";
import { startOfYear } from "date-fns";
import { ImportForm, RestoreForm } from "./Forms";
import { backupNow } from "./actions";

const EXPORTS = [
  ["patients", "Patients", "Fiches complètes avec antécédents"], ["consultations", "Consultations", "Constantes, diagnostics, honoraires"],
  ["ordonnances", "Ordonnances", "Une ligne par médicament prescrit"], ["rendezvous", "Rendez-vous", "Agenda complet"],
  ["factures", "Factures", "Totaux, réglé, reste dû"], ["paiements", "Paiements", "Encaissements par mode"],
  ["stock", "Stock", "Inventaire valorisé"], ["mouvements", "Mouvements de stock", "Entrées / sorties"], ["historique", "Historique", "Journal d'audit"],
];

export default async function Donnees() {
  const u = await requireUser("data");
  const admin = can(u.role, "admin");
  const backups = admin ? await listBackups() : [];
  const from = inputDate(startOfYear(new Date())), to = inputDate(new Date());
  return (
    <div className="space-y-6">
      <PageHeader title="Import / Export" subtitle="Exportez vos données, importez depuis un autre logiciel ou Excel, sauvegardez et restaurez" />
      <Section title="Exporter">
        <div className="p-5">
          <form className="flex flex-wrap gap-3 items-end mb-4" id="range">
            <div><label className="label">Du (données datées)</label><input type="date" name="from" defaultValue={from} className="input" /></div>
            <div><label className="label">Au</label><input type="date" name="to" defaultValue={to} className="input" /></div>
            <p className="text-xs text-slate-500 pb-2">La période s&apos;applique aux consultations, rendez-vous, factures, paiements, mouvements et historique.</p>
          </form>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {EXPORTS.map(([k, label, desc]) => (
              <div key={k} className="rounded-xl border border-slate-200 p-4">
                <p className="font-medium flex items-center gap-2"><FileSpreadsheet size={16} className="text-brand-600" />{label}</p>
                <p className="text-xs text-slate-500 mt-0.5 mb-3">{desc}</p>
                <div className="flex gap-1.5">
                  {["xlsx", "csv", "json"].map((f) => (
                    <button key={f} formAction={`/api/export/${k}`} form="range" name="format" value={f} className="btn-secondary btn-sm uppercase">{f}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Importer">
        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-600">
            Fichiers <b>CSV</b> (séparateur ; ou ,) ou <b>Excel .xlsx</b>. Les colonnes sont reconnues par leur nom (Nom, Prénom, Téléphone, Date de naissance…).
            Un patient existant (même n° de dossier, ou même nom + prénom + téléphone) est mis à jour au lieu d&apos;être dupliqué.
          </p>
          <div className="flex gap-2">
            <a href="/api/template/patients" className="btn-secondary btn-sm"><Download size={14} />Modèle patients</a>
            <a href="/api/template/stock" className="btn-secondary btn-sm"><Download size={14} />Modèle stock</a>
          </div>
          <ImportForm />
        </div>
      </Section>

      {admin && (
        <Section title="Sauvegarde & restauration" actions={<ShieldCheck size={18} className="text-emerald-600" />}>
          <div className="p-5 space-y-5">
            <p className="text-sm text-slate-600">{IS_WEB
              ? <>Une sauvegarde automatique est faite chaque jour (14 dernières conservées), ainsi qu&apos;avant chaque import ou restauration. Téléchargez de temps en temps une sauvegarde complète sur votre ordinateur.</>
              : <>Une sauvegarde automatique est faite chaque jour sur le serveur (30 dernières conservées), ainsi qu&apos;avant chaque import ou restauration. Pour une copie automatique sur clé USB ou OneDrive, indiquez un dossier dans Paramètres › Copie des sauvegardes.</>}</p>
            <div className="flex flex-wrap gap-2">
              <a href="/api/backup" className="btn-primary"><Download size={16} />Télécharger une sauvegarde complète</a>
              <form action={backupNow}><button className="btn-secondary"><Save size={16} />{IS_WEB ? "Sauvegarder maintenant" : "Sauvegarder sur le serveur"}</button></form>
            </div>
            {backups.length > 0 && (
              <div className="rounded-xl border border-slate-200 max-h-60 overflow-y-auto">
                <table className="table"><tbody>{backups.map((b) => (
                  <tr key={b.name}><td className="font-mono text-xs">{b.name}</td><td className="text-slate-500">{fmtDateTime(b.date)}</td><td className="text-slate-500">{(b.size / 1024).toFixed(0)} Ko</td>
                    <td><a href={`/api/backup?file=${encodeURIComponent(b.name)}`} className="btn-ghost btn-sm"><Download size={14} /></a></td></tr>
                ))}</tbody></table>
              </div>
            )}
            <div className="border-t border-slate-100 pt-5"><h3 className="font-medium mb-3">Restaurer</h3><RestoreForm files={backups.map((b) => b.name)} /></div>
          </div>
        </Section>
      )}
    </div>
  );
}
