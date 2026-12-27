import { TriangleAlert, X } from "lucide-react";

interface AlertaConflitoProps {
  protocolo: string;
  onFechar: () => void;
}

export function AlertaConflito({ protocolo, onFechar }: AlertaConflitoProps) {
  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-4 z-50 !m-0 flex items-start gap-3 rounded-xl border-2 border-red-600 bg-red-50 p-4 text-red-900 shadow-xl sm:left-1/2 sm:right-auto sm:w-[28rem] sm:-translate-x-1/2"
    >
      <TriangleAlert aria-hidden="true" className="h-6 w-6 shrink-0" />
      <div className="flex-1">
        <p className="font-extrabold">
          Este pedido já foi atualizado por outro operador
        </p>
        <p className="mt-1 text-sm">
          Pedido {protocolo}: sua ação não foi registrada. Confira o status
          atual na fila.
        </p>
      </div>
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar alerta"
        className="rounded-md p-1 hover:bg-red-100"
      >
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}
