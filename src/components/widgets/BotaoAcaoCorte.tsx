import type { AcaoCorte } from "@/lib/status-pedido";
import { CircleCheck, Scissors } from "lucide-react";

interface BotaoAcaoCorteProps {
  acao: AcaoCorte;
  protocolo: string;
  onClick: () => void;
}

export function BotaoAcaoCorte({
  acao,
  protocolo,
  onClick,
}: BotaoAcaoCorteProps) {
  const concluir = acao.statusNovo === "PRONTO";
  const Icone = concluir ? CircleCheck : Scissors;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${acao.rotulo} do pedido ${protocolo}`}
      className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-base font-bold text-white transition-colors ${
        concluir
          ? "bg-nexo-green hover:bg-green-800"
          : "bg-nexo-navy hover:bg-sky-900"
      }`}
    >
      <Icone aria-hidden="true" className="h-5 w-5 shrink-0" />
      {acao.rotulo}
    </button>
  );
}
