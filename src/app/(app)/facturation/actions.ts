"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, num, date } from "@/lib/utils";

export async function nextInvoiceNumber() {
  const y = new Date().getFullYear();
  const last = await db.invoice.findFirst({ where: { number: { startsWith: `F${y}-` } }, orderBy: { number: "desc" } });
  const n = last ? parseInt(last.number.split("-")[1]) || 0 : 0;
  return `F${y}-${String(n + 1).padStart(5, "0")}`;
}

function statusFor(total: number, paid: number) {
  return paid <= 0 ? "IMPAYEE" : paid + 0.001 >= total ? "PAYEE" : "PARTIELLE";
}

export async function createInvoice(fd: FormData) {
  await requireUser();
  const patientId = str(fd, "patientId");
  if (!patientId) throw new Error("Patient requis");
  const descs = fd.getAll("description").map(String), qtys = fd.getAll("quantity").map(String), prices = fd.getAll("unitPrice").map(String);
  const items = descs.map((d, i) => ({ description: d.trim(), quantity: Number(qtys[i]) || 1, unitPrice: Number(String(prices[i]).replace(",", ".")) || 0 })).filter((x) => x.description);
  const total = items.reduce((a, i) => a + i.quantity * i.unitPrice, 0);
  const paid = Math.min(num(fd, "paid") ?? 0, total);
  const inv = await db.invoice.create({
    data: {
      number: await nextInvoiceNumber(), patientId, consultationId: str(fd, "consultationId"), date: date(fd, "date") ?? new Date(),
      total, paid, status: statusFor(total, paid), notes: str(fd, "notes"), items: { create: items },
      payments: paid > 0 ? { create: [{ amount: paid, method: str(fd, "method") ?? "Espèces" }] } : undefined,
    },
  });
  await audit("CREATION", "Facture", inv.id, `${inv.number} — ${total}`);
  await audit("CREATION", "Facture", patientId, `Facture ${inv.number}`);
  revalidatePath("/facturation");
  redirect(`/facturation/${inv.id}`);
}

export async function addPayment(id: string, fd: FormData) {
  await requireUser();
  const inv = await db.invoice.findUniqueOrThrow({ where: { id } });
  const amount = Math.min(num(fd, "amount") ?? 0, inv.total - inv.paid);
  if (amount <= 0) return;
  const paid = inv.paid + amount;
  await db.invoice.update({
    where: { id },
    data: { paid, status: statusFor(inv.total, paid), payments: { create: [{ amount, method: str(fd, "method") ?? "Espèces", reference: str(fd, "reference") }] } },
  });
  await audit("MODIFICATION", "Facture", id, `Paiement de ${amount} (${str(fd, "method")})`);
  revalidatePath(`/facturation/${id}`);
}

export async function cancelInvoice(id: string) {
  await requireUser();
  const inv = await db.invoice.update({ where: { id }, data: { status: "ANNULEE" } });
  await audit("MODIFICATION", "Facture", id, `${inv.number} annulée`);
  revalidatePath(`/facturation/${id}`);
}

export async function deleteInvoice(id: string) {
  await requireUser("admin");
  const inv = await db.invoice.delete({ where: { id } });
  await audit("SUPPRESSION", "Facture", id, inv.number);
  redirect("/facturation");
}
