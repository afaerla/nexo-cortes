import { PainelDepositoClient } from "@/components/PainelDepositoClient";

export const dynamic = "force-dynamic";

export default function DepositoPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <PainelDepositoClient />
    </div>
  );
}
