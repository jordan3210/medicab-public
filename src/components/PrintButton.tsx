"use client";
import { Printer } from "lucide-react";
export default function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return <button onClick={() => window.print()} className="btn-primary"><Printer size={16} />{label}</button>;
}
