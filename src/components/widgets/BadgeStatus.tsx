import type { StatusCorte } from "@/types/corte";
import {
  CircleCheck,
  CircleX,
  Clock,
  Scissors,
  type LucideIcon,
} from "lucide-react";

const APARENCIA: Record<
  StatusCorte,
  { rotulo: string; cor: string; Icone: LucideIcon }
> = {
  SOLICITADO: {
    rotulo: "Solicitado",
    cor: "bg-amber-100 text-amber-800",
    Icone: Clock,
  },
  EM_CORTE: {
    rotulo: "Em corte",
    cor: "bg-nexo-graphite text-white",
    Icone: Scissors,
  },
  PRONTO: {
    rotulo: "Pronto",
    cor: "bg-emerald-100 text-emerald-800",
    Icone: CircleCheck,
  },
  CANCELADO: {
    rotulo: "Cancelado",
    cor: "bg-red-100 text-red-800",
    Icone: CircleX,
  },
};

export function BadgeStatus({ status }: { status: StatusCorte }) {
  const { rotulo, cor, Icone } = APARENCIA[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${cor}`}
    >
      <Icone aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      {rotulo}
    </span>
  );
}
