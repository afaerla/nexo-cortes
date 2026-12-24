import { getPool } from "./db";
import {
  formatarMedida,
  formatarProtocolo,
  obterCategoriaPorId,
} from "./categorias";
import type {
  CategoriaMaterialId,
  PedidoCorte,
  PedidoValidado,
  StatusCorte,
  TipoMedida,
  UnidadeMedida,
} from "../types/corte";

interface PedidoRow {
  id: string;
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  tipo_medida: TipoMedida;
  produto: string;
  medida_linear: string | null;
  largura: string | null;
  comprimento: string | null;
  unidade: UnidadeMedida;
  quantidade: number;
  observacao: string | null;
  status: StatusCorte;
  criado_em: Date | string;
  atualizado_em: Date | string;
}

function mapearLinhaParaPedido(row: PedidoRow): PedidoCorte {
  const id = Number(row.id);
  const medidaLinear =
    row.medida_linear !== null ? Number(row.medida_linear) : null;
  const largura = row.largura !== null ? Number(row.largura) : null;
  const comprimento =
    row.comprimento !== null ? Number(row.comprimento) : null;
  const categoriaInfo = obterCategoriaPorId(row.categoria);

  return {
    id,
    protocolo: formatarProtocolo(id),
    vendedor: row.vendedor,
    cliente: row.cliente,
    categoria: row.categoria,
    categoriaNome: categoriaInfo?.nome ?? row.categoria,
    tipoMedida: row.tipo_medida,
    produto: row.produto,
    medidaLinear,
    largura,
    comprimento,
    unidade: row.unidade,
    medidaFormatada: formatarMedida({
      tipoMedida: row.tipo_medida,
      medidaLinear,
      largura,
      comprimento,
      unidade: row.unidade,
    }),
    quantidade: Number(row.quantidade),
    observacao: row.observacao,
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
  dados: PedidoValidado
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
        tipo_medida,
        produto,
        medida_linear,
        largura,
        comprimento,
        unidade,
        quantidade,
        observacao,
        status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'SOLICITADO')
      RETURNING *
      `,
      [
        dados.vendedor,
        dados.cliente,
        dados.categoria,
        dados.tipoMedida,
        dados.produto,
        dados.medidaLinear,
        dados.largura,
        dados.comprimento,
        dados.unidade,
        dados.quantidade,
        dados.observacao,
      ]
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
      [pedidoCriado.id, dados.vendedor]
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
 * Lista os pedidos ativos (SOLICITADO e EM_CORTE) ordenados cronologicamente FIFO (RF05).
 * Aceita filtro opcional por nome do vendedor (busca parcial case-insensitive).
 */
export async function listarFilaAtiva(vendedor?: string): Promise<PedidoCorte[]> {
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
      [`%${filtroVendedor}%`]
    );
    return result.rows.map(mapearLinhaParaPedido);
  }

  const result = await pool.query<PedidoRow>(
    `
    SELECT *
    FROM pedidos_corte
    WHERE status IN ('SOLICITADO', 'EM_CORTE')
    ORDER BY criado_em ASC, id ASC
    `
  );
  return result.rows.map(mapearLinhaParaPedido);
}

/**
 * Lista todos os pedidos recentes (mais novos primeiro) para conferência do vendedor.
 * Aceita filtro opcional por nome do vendedor (busca parcial case-insensitive).
 */
export async function listarPedidosRecentes(
  limite = 25,
  vendedor?: string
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
      [`%${filtroVendedor}%`, limite]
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
    [limite]
  );
  return result.rows.map(mapearLinhaParaPedido);
}
