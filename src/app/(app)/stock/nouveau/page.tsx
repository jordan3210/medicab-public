import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import ProductForm from "../ProductForm";
import { createProduct } from "../actions";
export default async function NewProduct() {
  await requireUser();
  return <div className="max-w-4xl"><PageHeader title="Nouveau produit" /><ProductForm action={createProduct} /></div>;
}
