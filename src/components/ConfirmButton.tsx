"use client";
export default function ConfirmButton({ message = "Confirmer la suppression ?", className = "btn-danger btn-sm", children }: {
  message?: string; className?: string; children: React.ReactNode;
}) {
  return (
    <button type="submit" className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
