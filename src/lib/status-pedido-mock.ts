import type { AtualizacaoStatus, StatusDestino } from "@/lib/status-pedido";
import type { PedidoCorte, StatusCorte } from "@/types/corte";

/**
 * TODO(RF07): remover este arquivo quando PATCH /api/pedidos/[id]/status existir.
 * As mudanças ficam no localStorage, compartilhado entre abas: duas abas abertas
 * em /deposito simulam dois operadores e permitem reproduzir o 409.
 */
const CHAVE = "nexo:status-simulados";

const STATUS_ANTERIOR: Record<StatusDestino, StatusCorte> = {
  EM_CORTE: "SOLICITADO",
  PRONTO: "EM_CORTE",
};

function lerStatus(): Record<string, StatusDestino> {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "{}") as Record<
      string,
      StatusDestino
    >;
  } catch {
    return {};
  }
}

export async function simularPatchStatus(
  pedido: PedidoCorte,
  { statusNovo }: AtualizacaoStatus,
): Promise<Response> {
  await new Promise((resolve) => setTimeout(resolve, 400));

  const simulados = lerStatus();
  const statusAtual = simulados[pedido.id] ?? pedido.status;
  if (statusAtual !== STATUS_ANTERIOR[statusNovo]) {
    return Response.json({ erro: "Conflito de status." }, { status: 409 });
  }

  localStorage.setItem(
    CHAVE,
    JSON.stringify({ ...simulados, [pedido.id]: statusNovo }),
  );
  return Response.json({ pedido: { ...pedido, status: statusNovo } });
}

/** Aplica as mudanças simuladas aos pedidos vindos da API. */
export function aplicarStatusSimulados(pedidos: PedidoCorte[]): PedidoCorte[] {
  const simulados = lerStatus();
  return pedidos.map((p) => ({ ...p, status: simulados[p.id] ?? p.status }));
}

/** Reproduz a fila ativa que a API devolveria: os prontos saem dela. */
export function simularFilaAtiva(pedidos: PedidoCorte[]): PedidoCorte[] {
  return aplicarStatusSimulados(pedidos).filter((p) => p.status !== "PRONTO");
}

export function reiniciarSimulacao(): void {
  localStorage.removeItem(CHAVE);
}
