"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { str, num, date } from "@/lib/utils";

function productData(fd: FormData) {
  return {
    name: str(fd, "name") ?? "", sku: str(fd, "sku"), category: str(fd, "category") ?? "Consommable", unit: str(fd, "unit") ?? "unité",
    minQuantity: num(fd, "minQuantity") ?? 0, unitCost: num(fd, "unitCost") ?? 0, supplier: str(fd, "supplier"), location: str(fd, "location"),
    expiryDate: date(fd, "expiryDate"), lotNumber: str(fd, "lotNumber"), notes: str(fd, "notes"),
  };
}

export async function createProduct(fd: FormData) {
  const u = await requireUser();
  const qty = num(fd, "quantity") ?? 0;
  const p = await db.product.create({ data: { ...productData(fd), quantity: qty } });
  if (qty) await db.stockMovement.create({ data: { productId: p.id, type: "ENTREE", quantity: qty, reason: "Stock initial", userId: u.uid } });
  await audit("CREATION", "Produit", p.id, `${p.name} (qté ${qty})`);
  revalidatePath("/stock");
  redirect("/stock");
}

export async function updateProduct(id: string, fd: FormData) {
  await requireUser();
  const p = await db.product.update({ where: { id }, data: productData(fd) });
  await audit("MODIFICATION", "Produit", id, p.name);
  revalidatePath(`/stock/${id}`);
  redirect(`/stock/${id}`);
}

export async function addMovement(id: string, fd: FormData) {
  const u = await requireUser();
  const type = str(fd, "type") ?? "ENTREE";
  const qty = Math.abs(num(fd, "quantity") ?? 0);
  const p = await db.product.findUniqueOrThrow({ where: { id } });
  let newQty = p.quantity;
  if (type === "ENTREE") newQty += qty;
  else if (type === "SORTIE") newQty -= qty;
  else newQty = qty; // AJUSTEMENT = inventaire : quantité réelle comptée
  const delta = newQty - p.quantity;
  await db.$transaction([
    db.product.update({ where: { id }, data: { quantity: Math.max(0, newQty), ...(type === "ENTREE" && date(fd, "expiryDate") ? { expiryDate: date(fd, "expiryDate"), lotNumber: str(fd, "lotNumber") } : {}) } }),
    db.stockMovement.create({ data: { productId: id, type, quantity: type === "AJUSTEMENT" ? delta : qty, reason: str(fd, "reason"), userId: u.uid } }),
  ]);
  await audit("MODIFICATION", "Stock", id, `${p.name} : ${type} ${type === "AJUSTEMENT" ? `inventaire ${qty} (écart ${delta})` : qty}`);
  revalidatePath(`/stock/${id}`);
  revalidatePath("/stock");
}

export async function toggleArchiveProduct(id: string) {
  await requireUser();
  const p = await db.product.findUniqueOrThrow({ where: { id } });
  await db.product.update({ where: { id }, data: { archived: !p.archived } });
  await audit("MODIFICATION", "Produit", id, p.archived ? "Réactivé" : "Archivé");
  revalidatePath("/stock");
  redirect("/stock");
}
