import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { closePool, getPool } from "../src/lib/db";
import {
  criarPedidoCorte,
  listarFilaAtiva,
  listarPedidosRecentes,
} from "../src/lib/pedidos-repository";

describe("RF04, RF05, RNF06 e RNF08 – Persistência PostgreSQL e fila FIFO", () => {
  before(async () => {
    const pool = getPool();
    const schemaPath = path.resolve(process.cwd(), "db/schema.sql");
    const schemaSql = await readFile(schemaPath, "utf8");
    await pool.query(schemaSql);
    await pool.query("TRUNCATE TABLE pedidos_corte RESTART IDENTITY CASCADE");
  });

  after(async () => {
    await closePool();
  });

  it("persiste pedidos com protocolo sequencial, histórico ACID e retorna fila em ordem FIFO", async () => {
    const primeiro = await criarPedidoCorte({
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medida: 25,
      unidade: "m",
      quantidade: 2,
      localDoMaterial: "conferencia",
      observacao: "Primeiro pedido da fila",
      pedidoDeVenda: "PV-1042",
    });

    const segundo = await criarPedidoCorte({
      vendedor: "Fernanda Alves",
      cliente: "Fazenda Boa Esperança",
      categoria: "telas_alambrados",
      produto: 'Tela Galvanizada Malha 2" (largura fixa 1,50m)',
      medida: 12,
      unidade: "m",
      quantidade: 1,
      localDoMaterial: "expedicao",
      observacao: null,
      pedidoDeVenda: null,
    });

    assert.equal(primeiro.protocolo, "#0001");
    assert.equal(primeiro.status, "SOLICITADO");
    assert.equal(segundo.protocolo, "#0002");
    assert.equal(segundo.status, "SOLICITADO");

    const fila = await listarFilaAtiva();
    assert.equal(fila.length, 2);
    assert.equal(fila[0].protocolo, "#0001");
    assert.equal(fila[1].protocolo, "#0002");
    assert.equal(fila[0].local_material, "conferencia");
    assert.equal(fila[0].pedido_venda, "PV-1042");
    assert.equal(fila[1].local_material, "expedicao");
    assert.equal(fila[1].pedido_venda, null);

    const pool = getPool();
    const historico = await pool.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM historico_status_corte"
    );
    assert.equal(Number(historico.rows[0].total), 2);
  });

  it("filtra fila ativa e pedidos recentes por vendedor de forma case-insensitive", async () => {
    const filaCarlos = await listarFilaAtiva("carlos");
    assert.equal(filaCarlos.length, 1);
    assert.equal(filaCarlos[0].vendedor, "Carlos Henrique");

    const recentesFernanda = await listarPedidosRecentes(25, "FERNANDA");
    assert.equal(recentesFernanda.length, 1);
    assert.equal(recentesFernanda[0].vendedor, "Fernanda Alves");

    const filaVazia = await listarFilaAtiva("inexistente");
    assert.equal(filaVazia.length, 0);
  });
});
