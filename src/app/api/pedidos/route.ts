import { NextRequest, NextResponse } from "next/server";
import { validarNovoPedido } from "@/lib/validacao";
import {
  criarPedidoCorte,
  listarFilaAtiva,
  listarPedidosRecentes,
} from "@/lib/pedidos-repository";
import type { NovoPedidoInput } from "@/types/corte";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const modo = request.nextUrl.searchParams.get("modo");
    const vendedor =
      request.nextUrl.searchParams.get("vendedor")?.trim() || undefined;
    const pedidos =
      modo === "recentes"
        ? await listarPedidosRecentes(25, vendedor)
        : await listarFilaAtiva(vendedor);

    return NextResponse.json({
      pedidos,
      total: pedidos.length,
    });
  } catch (error) {
    console.error("Erro ao listar pedidos de corte:", error);
    return NextResponse.json(
      { erro: "Erro interno ao consultar os pedidos no banco de dados." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { erro: "Corpo da requisição JSON inválido." },
      { status: 400 },
    );
  }

  const payload: Partial<NovoPedidoInput> =
    typeof body === "object" && body !== null
      ? (body as Partial<NovoPedidoInput>)
      : {};

  const validacao = validarNovoPedido(payload);

  if (!validacao.valido || !validacao.dados) {
    return NextResponse.json(
      {
        erro: "Dados do pedido incompletos ou inválidos.",
        erros: validacao.erros,
      },
      { status: 400 },
    );
  }

  try {
    const pedido = await criarPedidoCorte(validacao.dados);
    return NextResponse.json({ pedido }, { status: 201 });
  } catch (error) {
    console.error("Erro ao gravar pedido de corte:", error);
    return NextResponse.json(
      { erro: "Erro interno ao salvar o pedido no banco de dados." },
      { status: 500 },
    );
  }
}
