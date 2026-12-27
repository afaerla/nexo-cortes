import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIAS_MATERIAL,
  formatarMedida,
  formatarProtocolo,
} from "../src/lib/categorias";
import {
  validarAtualizacaoStatus,
  validarNovoPedido,
} from "../src/lib/validacao";

describe("RF01, RF02 e RF03 – Validação e medida linear única", () => {
  it("possui exatamente os 7 grupos comerciais", () => {
    assert.equal(CATEGORIAS_MATERIAL.length, 7);
  });

  it("aceita um pedido linear completo e válido", () => {
    const res = validarNovoPedido({
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medida: "25,5",
      unidade: "m",
      quantidade: "2",
      localMaterial: "conferencia",
      observacao: "Cliente aguardando no balcão",
      pedidoVenda: " PV-1042 ",
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.medida, 25.5);
    assert.equal(res.dados.quantidade, 2);
    assert.equal(res.dados.localMaterial, "conferencia");
    assert.equal(res.dados.pedidoVenda, "PV-1042");
  });

  it("aceita pedido de telas e lonas com medida linear única e assume expedicao quando localMaterial é omitido", () => {
    const res = validarNovoPedido({
      vendedor: "Fernanda Alves",
      cliente: "Fazenda Boa Esperança",
      categoria: "lonas_plasticos",
      produto: "Lona Plástica Preta 200 Micras (largura fixa 4m)",
      medida: "8",
      unidade: "m",
      quantidade: 2,
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.medida, 8);
    assert.equal(res.dados.quantidade, 2);
    assert.equal(res.dados.localMaterial, "expedicao");
    assert.equal(res.dados.pedidoVenda, null);
  });

  it("assume expedicao quando localMaterial é string vazia e rejeita valor inválido", () => {
    const base = {
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medida: 10,
      unidade: "m",
      quantidade: 1,
    } as const;

    const vazio = validarNovoPedido({ ...base, localMaterial: "   " });
    assert.equal(vazio.valido, true);
    assert.equal(vazio.dados?.localMaterial, "expedicao");

    const invalido = validarNovoPedido({
      ...base,
      localMaterial: "almoxarifado",
    });
    assert.equal(invalido.valido, false);
    assert.ok(invalido.erros.localMaterial);
  });

  it("limita o pedido de venda a 40 caracteres e converte vazio para null", () => {
    const pedido = {
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medida: 10,
      unidade: "m",
      quantidade: 1,
      localMaterial: "expedicao",
    } as const;

    const vazio = validarNovoPedido({ ...pedido, pedidoVenda: "   " });
    assert.equal(vazio.valido, true);
    assert.equal(vazio.dados?.pedidoVenda, null);

    const noLimite = validarNovoPedido({
      ...pedido,
      pedidoVenda: "P".repeat(40),
    });
    assert.equal(noLimite.valido, true);

    const acimaDoLimite = validarNovoPedido({
      ...pedido,
      pedidoVenda: "P".repeat(41),
    });
    assert.equal(acimaDoLimite.valido, false);
    assert.ok(acimaDoLimite.erros.pedidoVenda);
    assert.equal(acimaDoLimite.erros.observacao, undefined);
  });

  it("bloqueia pedido com campos obrigatórios vazios ou medidas nulas/negativas (RF03)", () => {
    const res = validarNovoPedido({
      vendedor: "  ",
      cliente: "",
      categoria: "mangueiras_tubos",
      produto: "",
      medida: "-3",
      unidade: "m",
      quantidade: "0",
      localMaterial: "invalido",
    });

    assert.equal(res.valido, false);
    assert.ok(res.erros.vendedor);
    assert.ok(res.erros.cliente);
    assert.ok(res.erros.produto);
    assert.ok(res.erros.medida);
    assert.ok(res.erros.quantidade);
    assert.ok(res.erros.localMaterial);
  });

  it("formata protocolo sequencial e medida corretamente", () => {
    assert.equal(formatarProtocolo(1), "#0001");
    assert.equal(formatarProtocolo(42), "#0042");
    assert.equal(formatarMedida(10, "m"), "10 m");
    assert.equal(formatarMedida(12.5, "m"), "12,50 m");
  });
});

describe("RF07 – Validação de transição de status", () => {
  it("aceita transições válidas para EM_CORTE e PRONTO com responsável preenchido", () => {
    const emCorte = validarAtualizacaoStatus({
      statusNovo: "EM_CORTE",
      responsavel: " João Batista ",
    });
    assert.equal(emCorte.valido, true);
    assert.deepEqual(emCorte.dados, {
      statusNovo: "EM_CORTE",
      responsavel: "João Batista",
    });

    const pronto = validarAtualizacaoStatus({
      statusNovo: "PRONTO",
      responsavel: "Maria Oliveira",
    });
    assert.equal(pronto.valido, true);
    assert.deepEqual(pronto.dados, {
      statusNovo: "PRONTO",
      responsavel: "Maria Oliveira",
    });
  });

  it("rejeita status inválido, responsável vazio ou acima de 100 caracteres", () => {
    for (const statusNovo of ["SOLICITADO", "CANCELADO", "QUALQUER"]) {
      const res = validarAtualizacaoStatus({
        statusNovo,
        responsavel: "Operador",
      });
      assert.equal(res.valido, false);
      assert.ok(res.erros.statusNovo);
    }

    const semResponsavel = validarAtualizacaoStatus({
      statusNovo: "EM_CORTE",
      responsavel: "   ",
    });
    assert.equal(semResponsavel.valido, false);
    assert.ok(semResponsavel.erros.responsavel);

    const responsavelLongo = validarAtualizacaoStatus({
      statusNovo: "PRONTO",
      responsavel: "R".repeat(101),
    });
    assert.equal(responsavelLongo.valido, false);
    assert.ok(responsavelLongo.erros.responsavel);
  });
});
