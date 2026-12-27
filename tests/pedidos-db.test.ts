import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { closePool, getPool } from "../src/lib/db";
import {
  atualizarStatusPedido,
  criarPedidoCorte,
  listarFilaAtiva,
  listarPedidosRecentes,
} from "../src/lib/pedidos-repository";

describe("RF04, RF05, RF07, RNF06 e RNF08 – Persistência PostgreSQL, fila FIFO e status", () => {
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
      localMaterial: "conferencia",
      observacao: "Primeiro pedido da fila",
      pedidoVenda: "PV-1042",
    });

    const segundo = await criarPedidoCorte({
      vendedor: "Fernanda Alves",
      cliente: "Fazenda Boa Esperança",
      categoria: "telas_alambrados",
      produto: 'Tela Galvanizada Malha 2" (largura fixa 1,50m)',
      medida: 12,
      unidade: "m",
      quantidade: 1,
      localMaterial: "expedicao",
      observacao: null,
      pedidoVenda: null,
    });

    assert.equal(primeiro.protocolo, "#0001");
    assert.equal(primeiro.status, "SOLICITADO");
    assert.equal(segundo.protocolo, "#0002");
    assert.equal(segundo.status, "SOLICITADO");

    const fila = await listarFilaAtiva();
    assert.equal(fila.length, 2);
    assert.equal(fila[0].protocolo, "#0001");
    assert.equal(fila[1].protocolo, "#0002");
    assert.equal(fila[0].localMaterial, "conferencia");
    assert.equal(fila[0].pedidoVenda, "PV-1042");
    assert.equal(fila[1].localMaterial, "expedicao");
    assert.equal(fila[1].pedidoVenda, null);

    const pool = getPool();
    const historico = await pool.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM historico_status_corte",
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

  it("atualiza status com trava atômica contra concorrência e registra auditoria (RF07)", async () => {
    const naoEncontrado = await atualizarStatusPedido(
      999999,
      "EM_CORTE",
      "João",
    );
    assert.deepEqual(naoEncontrado, { ok: false, motivo: "NAO_ENCONTRADO" });

    const puloInvalido = await atualizarStatusPedido(1, "PRONTO", "João");
    assert.deepEqual(puloInvalido, {
      ok: false,
      motivo: "TRANSICAO_INVALIDA",
      statusAtual: "SOLICITADO",
    });

    const [tentativaA, tentativaB] = await Promise.all([
      atualizarStatusPedido(1, "EM_CORTE", "João"),
      atualizarStatusPedido(1, "EM_CORTE", "Maria"),
    ]);

    const sucessos = [tentativaA, tentativaB].filter((r) => r.ok);
    const conflitos = [tentativaA, tentativaB].filter((r) => !r.ok);

    assert.equal(sucessos.length, 1);
    assert.equal(conflitos.length, 1);
    assert.equal(sucessos[0].pedido.status, "EM_CORTE");
    assert.deepEqual(conflitos[0], {
      ok: false,
      motivo: "TRANSICAO_INVALIDA",
      statusAtual: "EM_CORTE",
    });

    const conclusao = await atualizarStatusPedido(1, "PRONTO", "João");
    assert.equal(conclusao.ok, true);
    if (conclusao.ok) {
      assert.equal(conclusao.pedido.status, "PRONTO");
    }

    const filaAtiva = await listarFilaAtiva();
    assert.equal(
      filaAtiva.some((p) => p.id === 1),
      false,
    );

    const recentes = await listarPedidosRecentes(25);
    assert.equal(
      recentes.some((p) => p.id === 1 && p.status === "PRONTO"),
      true,
    );

    const pool = getPool();
    const historico = await pool.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM historico_status_corte",
    );
    // 2 criações iniciais + 1 início de corte (sem conflito) + 1 conclusão
    assert.equal(Number(historico.rows[0].total), 4);
  });

  it("rejeita inserções e atualizações inválidas via constraints CHECK (RNF06)", async () => {
    const pool = getPool();

    const casosInvalidos: Array<{ nome: string; sql: string }> = [
      {
        nome: "medida <= 0",
        sql: `INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
              VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 0, 'm', 1, 'expedicao')`,
      },
      {
        nome: "quantidade <= 0",
        sql: `INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
              VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 10, 'm', 0, 'expedicao')`,
      },
      {
        nome: "local_material inválido",
        sql: `INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
              VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 10, 'm', 1, 'almoxarifado')`,
      },
      {
        nome: "status fora do CHECK",
        sql: `UPDATE pedidos_corte SET status = 'FINALIZADO' WHERE id = 2`,
      },
    ];

    for (const caso of casosInvalidos) {
      await assert.rejects(
        () => pool.query(caso.sql),
        (err: { code?: string }) => err.code === "23514",
        `Esperava violação CHECK (23514) para: ${caso.nome}`,
      );
    }
  });
});
