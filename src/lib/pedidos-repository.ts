import type {
  CategoriaMaterialId,
  LocalMaterial,
  PedidoCorte,
  PedidoValidado,
  StatusCorte,
  StatusTransicao,
  UnidadeMedida,
} from "../types/corte";
import {
  formatarMedida,
  formatarProtocolo,
  obterCategoriaPorId,
} from "./categorias";
import { getPool } from "./db";

interface PedidoRow {
  id: string;
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  produto: string;
  medida: string;
  unidade: UnidadeMedida;
  quantidade: number;
  observacao: string | null;
  pedido_venda: string | null;
  local_material: string;
  status: StatusCorte;
  criado_em: Date | string;
  atualizado_em: Date | string;
}

export type ResultadoAtualizacaoStatus =
  | { ok: true; pedido: PedidoCorte }
  | { ok: false; motivo: "NAO_ENCONTRADO" }
  | { ok: false; motivo: "TRANSICAO_INVALIDA"; statusAtual: StatusCorte };

const STATUS_ANTERIOR_ESPERADO: Record<StatusTransicao, StatusCorte> = {
  EM_CORTE: "SOLICITADO",
  PRONTO: "EM_CORTE",
};

function mapearLinhaParaPedido(row: PedidoRow): PedidoCorte {
  const id = Number(row.id);
  const medida = Number(row.medida);
  const categoriaInfo = obterCategoriaPorId(row.categoria);

  return {
    id,
    protocolo: formatarProtocolo(id),
    vendedor: row.vendedor,
    cliente: row.cliente,
    categoria: row.categoria,
    categoriaNome: categoriaInfo?.nome ?? row.categoria,
    produto: row.produto,
    medida,
    unidade: row.unidade,
    medidaFormatada: formatarMedida(medida, row.unidade),
    quantidade: Number(row.quantidade),
    observacao: row.observacao,
    pedidoVenda: row.pedido_venda ?? null,
    localMaterial: (row.local_material as LocalMaterial) ?? "expedicao",
    status: row.status,
    criadoEm:
      row.criado_em instanceof Date
        ? row.criado_em.toISOString()
        : String(row.criado_em),
    atualizadoEm:
      row.atualizado_em instanceof Date
        ? row.atualizado_em.toISOString()
        : String(row.atualizado_em),
  };
}

/**
 * Persiste um novo pedido de corte com transação ACID (RF04, RNF06, RNF08),
 * gerando protocolo sequencial e gravando o evento inicial no histórico.
 */
export async function criarPedidoCorte(
  dados: PedidoValidado,
): Promise<PedidoCorte> {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const insertResult = await client.query<PedidoRow>(
      `
      INSERT INTO pedidos_corte (
        vendedor,
        cliente,
        categoria,
        produto,
        medida,
        unidade,
        quantidade,
        observacao,
        pedido_venda,
        local_material,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'SOLICITADO')
      RETURNING *
      `,
      [
        dados.vendedor,
        dados.cliente,
        dados.categoria,
        dados.produto,
        dados.medida,
        dados.unidade,
        dados.quantidade,
        dados.observacao,
        dados.pedidoVenda,
        dados.localMaterial,
      ],
    );

    const pedidoCriado = insertResult.rows[0];

    await client.query(
      `
      INSERT INTO historico_status_corte (
        pedido_id,
        status_anterior,
        status_novo,
        responsavel
      )
      VALUES ($1, NULL, 'SOLICITADO', $2)
      `,
      [pedidoCriado.id, dados.vendedor],
    );

    await client.query("COMMIT");
    return mapearLinhaParaPedido(pedidoCriado);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Atualiza o status de um pedido com trava atômica contra concorrência (RF07),
 * permitindo apenas SOLICITADO -> EM_CORTE e EM_CORTE -> PRONTO,
 * e registrando o evento em historico_status_corte na mesma transação ACID.
 */
export async function atualizarStatusPedido(
  id: number,
  statusNovo: StatusTransicao,
  responsavel: string,
): Promise<ResultadoAtualizacaoStatus> {
  const pool = getPool();
  const client = await pool.connect();
  const statusAnteriorEsperado = STATUS_ANTERIOR_ESPERADO[statusNovo];

  try {
    await client.query("BEGIN");

    const updateResult = await client.query<PedidoRow>(
      `
      UPDATE pedidos_corte
      SET status = $2, atualizado_em = NOW()
      WHERE id = $1 AND status = $3
      RETURNING *
      `,
      [id, statusNovo, statusAnteriorEsperado],
    );

    if (updateResult.rows.length === 0) {
      const checkResult = await client.query<{ status: StatusCorte }>(
        `SELECT status FROM pedidos_corte WHERE id = $1`,
        [id],
      );

      await client.query("ROLLBACK");

      if (checkResult.rows.length === 0) {
        return { ok: false, motivo: "NAO_ENCONTRADO" };
      }

      return {
        ok: false,
        motivo: "TRANSICAO_INVALIDA",
        statusAtual: checkResult.rows[0].status,
      };
    }

    const pedidoAtualizado = updateResult.rows[0];

    await client.query(
      `
      INSERT INTO historico_status_corte (
        pedido_id,
        status_anterior,
        status_novo,
        responsavel
      )
      VALUES ($1, $2, $3, $4)
      `,
      [pedidoAtualizado.id, statusAnteriorEsperado, statusNovo, responsavel],
    );

    await client.query("COMMIT");
    return { ok: true, pedido: mapearLinhaParaPedido(pedidoAtualizado) };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Lista os pedidos ativos (SOLICITADO e EM_CORTE) ordenados cronologicamente FIFO (RF05).
 * Aceita filtro opcional por nome do vendedor (busca parcial case-insensitive).
 */
export async function listarFilaAtiva(
  vendedor?: string,
): Promise<PedidoCorte[]> {
  const pool = getPool();
  const filtroVendedor = vendedor?.trim();

  if (filtroVendedor) {
    const result = await pool.query<PedidoRow>(
      `
      SELECT *
      FROM pedidos_corte
      WHERE status IN ('SOLICITADO', 'EM_CORTE')
        AND vendedor ILIKE $1
      ORDER BY criado_em ASC, id ASC
      `,
      [`%${filtroVendedor}%`],
    );
    return result.rows.map(mapearLinhaParaPedido);
  }

  const result = await pool.query<PedidoRow>(
    `
    SELECT *
    FROM pedidos_corte
    WHERE status IN ('SOLICITADO', 'EM_CORTE')
    ORDER BY criado_em ASC, id ASC
    `,
  );
  return result.rows.map(mapearLinhaParaPedido);
}

/**
 * Lista todos os pedidos recentes (mais novos primeiro) para conferência do vendedor.
 * Aceita filtro opcional por nome do vendedor (busca parcial case-insensitive).
 */
export async function listarPedidosRecentes(
  limite = 25,
  vendedor?: string,
): Promise<PedidoCorte[]> {
  const pool = getPool();
  const filtroVendedor = vendedor?.trim();

  if (filtroVendedor) {
    const result = await pool.query<PedidoRow>(
      `
      SELECT *
      FROM pedidos_corte
      WHERE vendedor ILIKE $1
      ORDER BY criado_em DESC, id DESC
      LIMIT $2
      `,
      [`%${filtroVendedor}%`, limite],
    );
    return result.rows.map(mapearLinhaParaPedido);
  }

  const result = await pool.query<PedidoRow>(
    `
    SELECT *
    FROM pedidos_corte
    ORDER BY criado_em DESC, id DESC
    LIMIT $1
    `,
    [limite],
  );
  return result.rows.map(mapearLinhaParaPedido);
}
