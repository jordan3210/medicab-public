import { db, getSettings, IS_WEB } from "@/lib/db";
import { requireUser, ROLES } from "@/lib/auth";
import { PageHeader, Section, Field, Badge } from "@/components/ui";
import SubmitButton from "@/components/SubmitButton";
import { fmtDateTime } from "@/lib/utils";
import { lastCopyStatus } from "@/lib/backups";
import MobileAccess from "./MobileAccess";
import { saveSettings, createUser, toggleUser, resetPassword } from "./actions";

export default async function Parametres() {
  const me = await requireUser("admin");
  const s = await getSettings();
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
  const copy = await lastCopyStatus();
  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader title="Paramètres" subtitle="Informations du cabinet, agenda, rappels et utilisateurs" />
      <form action={saveSettings} className="space-y-6">
        <Section title="Cabinet (en-tête des ordonnances et factures)">
          <div className="p-5 grid sm:grid-cols-3 gap-4">
            <Field label="Nom du cabinet"><input name="cabinetName" defaultValue={s.cabinetName} className="input" /></Field>
            <Field label="Médecin"><input name="doctorName" defaultValue={s.doctorName} className="input" /></Field>
            <Field label="Spécialité"><input name="specialty" defaultValue={s.specialty} className="input" /></Field>
            <Field label="Adresse" className="sm:col-span-2"><input name="address" defaultValue={s.address} className="input" /></Field>
            <Field label="Ville"><input name="city" defaultValue={s.city} className="input" /></Field>
            <Field label="Téléphone"><input name="phone" defaultValue={s.phone} className="input" /></Field>
            <Field label="Email"><input name="email" defaultValue={s.email} className="input" /></Field>
            <Field label="INPE"><input name="inpe" defaultValue={s.inpe} className="input" /></Field>
          </div>
        </Section>
        <Section title="Agenda & honoraires">
          <div className="p-5 grid sm:grid-cols-5 gap-4">
            <Field label="Ouverture (h)"><input type="number" name="openingHour" min={0} max={23} defaultValue={s.openingHour} className="input" /></Field>
            <Field label="Fermeture (h)"><input type="number" name="closingHour" min={1} max={24} defaultValue={s.closingHour} className="input" /></Field>
            <Field label="Créneau (min)"><input type="number" name="slotMinutes" min={5} step={5} defaultValue={s.slotMinutes} className="input" /></Field>
            <Field label="Consultation"><input name="consultationFee" inputMode="decimal" defaultValue={s.consultationFee} className="input" /></Field>
            <Field label="Devise"><input name="currency" defaultValue={s.currency} className="input" /></Field>
          </div>
        </Section>
        <Section title="Rappels patients">
          <div className="p-5 grid gap-4">
            <Field label="Rappeler les patients (heures avant le RDV)"><input type="number" name="reminderHoursBefore" min={1} defaultValue={s.reminderHoursBefore} className="input w-40" /></Field>
            <Field label="Modèle de message — variables : {patient} {prenom} {date} {heure} {cabinet} {medecin} {telephone}">
              <textarea name="reminderTemplate" rows={3} defaultValue={s.reminderTemplate} className="input" />
            </Field>
          </div>
        </Section>
        {!IS_WEB && <Section title="Copie des sauvegardes">
          <div className="p-5 grid gap-2">
            <Field label="Dossier de copie (clé USB, OneDrive…) — ex : E:\MediCab ou C:\Users\cabinet\OneDrive\MediCab">
              <input name="backupCopyDir" defaultValue={s.backupCopyDir} placeholder="Laisser vide pour désactiver" className="input font-mono" />
            </Field>
            <p className="text-xs text-slate-500">Chaque sauvegarde (automatique chaque jour ou manuelle) est aussi copiée dans ce dossier, sur le PC du cabinet. Les 30 dernières sont conservées.</p>
            {copy && (copy.ok
              ? <p className="text-sm text-emerald-700">Dernière copie réussie le {fmtDateTime(new Date(copy.date))} dans {copy.dir}</p>
              : <p className="text-sm text-red-600">Échec de la dernière copie ({fmtDateTime(new Date(copy.date))}) : {copy.error}. Vérifiez que la clé est branchée.</p>)}
          </div>
        </Section>}
        <div className="flex justify-end"><SubmitButton>Enregistrer les paramètres</SubmitButton></div>
      </form>

      <MobileAccess />

      <Section title="Utilisateurs">
        <div className="overflow-x-auto"><table className="table">
          <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Dernière connexion</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody>{users.map((u) => (
            <tr key={u.id}>
              <td className="font-medium">{u.name}</td><td>{u.email}</td><td><Badge>{ROLES[u.role as keyof typeof ROLES] ?? u.role}</Badge></td>
              <td className="text-slate-500">{fmtDateTime(u.lastLoginAt)}</td>
              <td>{u.active ? <Badge cls="bg-emerald-100 text-emerald-700">Actif</Badge> : <Badge cls="bg-zinc-200 text-zinc-700">Désactivé</Badge>}</td>
              <td>
                <div className="flex gap-2 items-center">
                  <form action={resetPassword.bind(null, u.id)} className="flex gap-1">
                    <input name="password" type="password" placeholder="Nouveau mdp" minLength={6} className="input py-1 text-xs w-32" />
                    <button className="btn-secondary btn-sm">OK</button>
                  </form>
                  {u.id !== me.uid && <form action={toggleUser.bind(null, u.id)}><button className="btn-ghost btn-sm">{u.active ? "Désactiver" : "Activer"}</button></form>}
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
        <form action={createUser} className="p-5 grid sm:grid-cols-5 gap-3 items-end border-t border-slate-100">
          <Field label="Nom"><input name="name" required className="input" /></Field>
          <Field label="Email"><input name="email" type="email" required className="input" /></Field>
          <Field label="Mot de passe"><input name="password" type="password" minLength={6} required className="input" /></Field>
          <Field label="Rôle"><select name="role" className="input">{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <button className="btn-primary">Ajouter</button>
        </form>
        <p className="px-5 pb-4 text-xs text-slate-500">Secrétaire : agenda, patients (sans données médicales), facturation, stock, rappels. Médecin : tout sauf paramètres. Administrateur : accès complet.</p>
      </Section>
    </div>
  );
}
