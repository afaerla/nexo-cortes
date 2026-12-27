import { LOCAL_MATERIAL } from "@/types/corte";
import { ClipboardCheck, MapPin, Truck } from "lucide-react";

export function BadgeLocalMaterial({ local }: { local: string }) {
  const label = LOCAL_MATERIAL.find((l) => l.id === local)?.label ?? local;
  const [cor, Icone] =
    local === "expedicao"
      ? (["bg-nexo-navy", Truck] as const)
      : local === "conferencia"
        ? (["bg-violet-700", ClipboardCheck] as const)
        : (["bg-slate-600", MapPin] as const);

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-extrabold uppercase tracking-wide text-white ${cor}`}
    >
      <Icone aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="sr-only">Local do material: </span>
      {label}
    </span>
  );
}
