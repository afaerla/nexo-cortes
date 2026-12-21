import { FormularioPedido } from "@/components/FormularioPedido";

export const dynamic = "force-dynamic";

export default function VendedorPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <FormularioPedido />
    </div>
  );
}
