"use client";
import { useFormStatus } from "react-dom";
export default function SubmitButton({ children, className = "btn-primary", pendingText = "Enregistrement…" }: { children: React.ReactNode; className?: string; pendingText?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending ? pendingText : children}</button>;
}
