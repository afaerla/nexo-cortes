import { NextRequest, NextResponse } from "next/server";
import { atualizarStatusPedido } from "@/lib/pedidos-repository";
import { validarAtualizacaoStatus } from "@/lib/validacao";
import type { AtualizarStatusInput } from "@/types/corte";

export const dynamic = "force-dynamic";

function parseIdNumerico(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const parsed = Number(rawId);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await context.params;
  const pedidoId = parseIdNumerico(rawId);

  if (pedidoId === null) {
    return NextResponse.json(
      {
        erro: "Identificador do pedido inválido. Informe um número inteiro positivo.",
      },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { erro: "Corpo da requisição JSON inválido." },
      { status: 400 },
    );
  }

  const payload: Partial<AtualizarStatusInput> =
    typeof body === "object" && body !== null
      ? (body as Partial<AtualizarStatusInput>)
      : {};

  const validacao = validarAtualizacaoStatus(payload);

  if (!validacao.valido || !validacao.dados) {
    return NextResponse.json(
      {
        erro: "Dados para atualização de status inválidos.",
        erros: validacao.erros,
      },
      { status: 400 },
    );
  }

  try {
    const resultado = await atualizarStatusPedido(
      pedidoId,
      validacao.dados.statusNovo,
      validacao.dados.responsavel,
    );

    if (!resultado.ok) {
      if (resultado.motivo === "NAO_ENCONTRADO") {
        return NextResponse.json(
          { erro: "Pedido de corte não encontrado." },
          { status: 404 },
        );
      }

      return NextResponse.json(
        {
          erro: `Transição inválida ou pedido já assumido por outro operador (status atual: ${resultado.statusAtual}).`,
          statusAtual: resultado.statusAtual,
        },
        { status: 409 },
      );
    }

    return NextResponse.json({ pedido: resultado.pedido }, { status: 200 });
  } catch (error) {
    console.error("Erro ao atualizar status do pedido:", error);
    return NextResponse.json(
      { erro: "Erro interno ao atualizar o status no banco de dados." },
      { status: 500 },
    );
  }
}
