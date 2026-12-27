import type { PedidoCorte, StatusCorte } from "@/types/corte";

export type StatusDestino = Extract<StatusCorte, "EM_CORTE" | "PRONTO">;

export interface AcaoCorte {
  statusNovo: StatusDestino;
  rotulo: string;
}

/** Próxima ação disponível no KDS para cada status (Solicitado → Em corte → Pronto). */
export const ACAO_POR_STATUS: Partial<Record<StatusCorte, AcaoCorte>> = {
  SOLICITADO: { statusNovo: "EM_CORTE", rotulo: "Iniciar corte" },
  EM_CORTE: { statusNovo: "PRONTO", rotulo: "Marcar pronto" },
};

export interface AtualizacaoStatus {
  statusNovo: StatusDestino;
  responsavel: string;
}

/** O pedido mudou de status depois que a tela foi carregada (HTTP 409). */
export class ConflitoStatusError extends Error {
  constructor() {
    super("Este pedido já foi atualizado por outro operador");
    this.name = "ConflitoStatusError";
  }
}

/**
 * Envia a mudança de status. Lança ConflitoStatusError em 409 e, nas demais
 * falhas, Error com mensagem exibível (`{ erro }` da API, quando houver).
 */
export async function atualizarStatusPedido(
  pedido: PedidoCorte,
  dados: AtualizacaoStatus,
): Promise<void> {
  let resp: Response;
  try {
    resp = await fetch(`/api/pedidos/${pedido.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados),
    });
  } catch {
    throw new Error("Erro de comunicação com o servidor. Tente novamente.");
  }

  if (resp.ok) return;
  if (resp.status === 409) throw new ConflitoStatusError();

  const body = (await resp.json().catch(() => ({}))) as { erro?: string };
  throw new Error(
    body.erro ?? "Não foi possível atualizar o status do pedido.",
  );
}
