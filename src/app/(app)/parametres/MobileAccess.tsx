import os from "os";
import QRCode from "qrcode";
import { Smartphone } from "lucide-react";
import { Section } from "@/components/ui";
import { IS_WEB, PUBLIC_URL } from "@/lib/db";

/** Adresses du PC du cabinet sur le réseau local (wifi), pour les téléphones et tablettes */
function lanAddresses() {
  const ips: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list ?? []) {
      if (a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254.")) ips.push(a.address);
    }
  }
  return ips;
}

export default async function MobileAccess() {
  const port = process.env.PORT || "3000";
  const web = IS_WEB && !!PUBLIC_URL;
  const urls = web ? [PUBLIC_URL] : lanAddresses().map((ip) => `http://${ip}:${port}`);
  const codes = await Promise.all(urls.map((u) => QRCode.toString(u, { type: "svg", margin: 1, width: 160 })));
  return (
    <Section title="Accès depuis un téléphone ou une tablette" actions={<Smartphone size={18} className="text-sky-600" />}>
      <div className="p-5 space-y-4">
        <p className="text-sm text-slate-600">
          {web
            ? <>Scannez le code avec l&apos;appareil photo du téléphone : MediCab s&apos;ouvre, où que vous soyez.</>
            : <>Connectez le téléphone au <strong>même wifi</strong> que ce PC, puis scannez le code avec l&apos;appareil photo.</>}
          {" "}Dans le navigateur du téléphone, « Ajouter à l&apos;écran d&apos;accueil » installe MediCab comme une application.
        </p>
        {urls.length === 0 ? (
          <p className="text-sm text-amber-700">Aucun réseau détecté sur ce PC.</p>
        ) : (
          <div className="flex flex-wrap gap-6">
            {urls.map((u, i) => (
              <div key={u} className="text-center">
                <div className="w-40 h-40 rounded-xl border border-slate-200 bg-white p-1" dangerouslySetInnerHTML={{ __html: codes[i] }} />
                <div className="mt-2 font-mono text-sm">{u}</div>
              </div>
            ))}
          </div>
        )}
        {!web && <p className="text-xs text-slate-500">Nom du PC : {os.hostname()}. Si le téléphone n&apos;arrive pas à se connecter, vérifiez que le réseau Windows est en mode « Privé » et relancez INSTALLER.bat pour autoriser le pare-feu.</p>}
      </div>
    </Section>
  );
}
