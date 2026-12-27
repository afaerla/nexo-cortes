import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIAS_MATERIAL,
  formatarMedida,
  formatarProtocolo,
} from "../src/lib/categorias";
import { validarNovoPedido } from "../src/lib/validacao";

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
      localDoMaterial: "conferencia",
      observacao: "Cliente aguardando no balcão",
      pedidoDeVenda: " PV-1042 ",
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.medida, 25.5);
    assert.equal(res.dados.quantidade, 2);
    assert.equal(res.dados.localDoMaterial, "conferencia");
    assert.equal(res.dados.pedidoDeVenda, "PV-1042");
  });

  it("aceita pedido de telas e lonas com medida linear única (largura fixa por item)", () => {
    const res = validarNovoPedido({
      vendedor: "Fernanda Alves",
      cliente: "Fazenda Boa Esperança",
      categoria: "lonas_plasticos",
      produto: "Lona Plástica Preta 200 Micras (largura fixa 4m)",
      medida: "8",
      unidade: "m",
      quantidade: 2,
      localDoMaterial: "expedicao",
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.medida, 8);
    assert.equal(res.dados.quantidade, 2);
    assert.equal(res.dados.pedidoDeVenda, null);
  });

  it("limita o pedido de venda a 40 caracteres", () => {
    const pedido = {
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medida: 10,
      unidade: "m",
      quantidade: 1,
      localDoMaterial: "expedicao",
    } as const;

    const noLimite = validarNovoPedido({
      ...pedido,
      pedidoDeVenda: "P".repeat(40),
    });
    assert.equal(noLimite.valido, true);

    const acimaDoLimite = validarNovoPedido({
      ...pedido,
      pedidoDeVenda: "P".repeat(41),
    });
    assert.equal(acimaDoLimite.valido, false);
    assert.ok(acimaDoLimite.erros.pedidoDeVenda);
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
    });

    assert.equal(res.valido, false);
    assert.ok(res.erros.vendedor);
    assert.ok(res.erros.cliente);
    assert.ok(res.erros.produto);
    assert.ok(res.erros.medida);
    assert.ok(res.erros.quantidade);
    assert.ok(res.erros.localDoMaterial);
  });

  it("formata protocolo sequencial e medida corretamente", () => {
    assert.equal(formatarProtocolo(1), "#0001");
    assert.equal(formatarProtocolo(42), "#0042");
    assert.equal(formatarMedida(10, "m"), "10 m");
    assert.equal(formatarMedida(12.5, "m"), "12,50 m");
  });
});
