import type { Settings } from "@prisma/client";
import PrintButton from "@/components/PrintButton";

export function Sheet({ children, s, footer }: { children: React.ReactNode; s: Settings; footer?: React.ReactNode }) {
  return (
    <>
      <div className="no-print mx-auto max-w-[210mm] mb-4 flex justify-end"><PrintButton /></div>
      <div className="print-area mx-auto bg-white shadow-lg max-w-[210mm] min-h-[297mm] p-[16mm] flex flex-col text-[13px] text-slate-900">
        <header className="flex justify-between items-start border-b-2 border-brand-600 pb-4">
          <div>
            <p className="text-xl font-semibold text-brand-800">{s.doctorName}</p>
            <p className="text-slate-600">{s.specialty}</p>
            {s.inpe && <p className="text-slate-500 text-xs mt-1">INPE : {s.inpe}</p>}
          </div>
          <div className="text-right text-slate-600 text-xs leading-5">
            <p className="font-semibold text-slate-800 text-sm">{s.cabinetName}</p>
            {s.address && <p>{s.address}</p>}{s.city && <p>{s.city}</p>}{s.phone && <p>Tél : {s.phone}</p>}{s.email && <p>{s.email}</p>}
          </div>
        </header>
        <main className="flex-1 pt-6">{children}</main>
        <footer className="border-t border-slate-200 pt-3 text-center text-[11px] text-slate-500">
          {footer ?? `${s.cabinetName} — ${s.address}, ${s.city} — ${s.phone}`}
        </footer>
      </div>
    </>
  );
}
