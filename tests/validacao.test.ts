import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIAS_MATERIAL,
  formatarMedida,
  formatarProtocolo,
} from "../src/lib/categorias";
import { validarNovoPedido } from "../src/lib/validacao";

describe("RF01, RF02 e RF03 – Validação e parametrização de medidas", () => {
  it("possui exatamente os 7 grupos comerciais (5 lineares e 2 bidimensionais)", () => {
    assert.equal(CATEGORIAS_MATERIAL.length, 7);
    const lineares = CATEGORIAS_MATERIAL.filter((c) => c.tipoMedida === "linear");
    const bidimensionais = CATEGORIAS_MATERIAL.filter(
      (c) => c.tipoMedida === "bidimensional"
    );
    assert.equal(lineares.length, 5);
    assert.equal(bidimensionais.length, 2);
  });

  it("aceita um pedido linear completo e válido", () => {
    const res = validarNovoPedido({
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "fios_cabos_eletricos",
      produto: "Cabo Flexível 2,5mm Preto",
      medidaLinear: "25,5",
      unidade: "m",
      quantidade: "2",
      observacao: "Cliente aguardando no balcão",
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.tipoMedida, "linear");
    assert.equal(res.dados.medidaLinear, 25.5);
    assert.equal(res.dados.largura, null);
    assert.equal(res.dados.comprimento, null);
    assert.equal(res.dados.quantidade, 2);
  });

  it("aceita um pedido bidimensional (largura x comprimento) válido", () => {
    const res = validarNovoPedido({
      vendedor: "Fernanda Alves",
      cliente: "Fazenda Boa Esperança",
      categoria: "telas_alambrados",
      produto: 'Tela Galvanizada Malha 2" Fio 14',
      largura: "1.5",
      comprimento: "12",
      unidade: "m",
      quantidade: 1,
    });

    assert.equal(res.valido, true);
    assert.ok(res.dados);
    assert.equal(res.dados.tipoMedida, "bidimensional");
    assert.equal(res.dados.medidaLinear, null);
    assert.equal(res.dados.largura, 1.5);
    assert.equal(res.dados.comprimento, 12);
  });

  it("bloqueia pedido com campos obrigatórios vazios ou medidas nulas/negativas (RF03)", () => {
    const res = validarNovoPedido({
      vendedor: "  ",
      cliente: "",
      categoria: "mangueiras_tubos",
      produto: "",
      medidaLinear: "-3",
      unidade: "m",
      quantidade: "0",
    });

    assert.equal(res.valido, false);
    assert.ok(res.erros.vendedor);
    assert.ok(res.erros.cliente);
    assert.ok(res.erros.produto);
    assert.ok(res.erros.medidaLinear);
    assert.ok(res.erros.quantidade);
  });

  it("exige largura e comprimento positivos para categorias bidimensionais", () => {
    const res = validarNovoPedido({
      vendedor: "Marcos",
      cliente: "Cliente Teste",
      categoria: "lonas_plasticos",
      produto: "Lona Preta 200 micras",
      largura: "4",
      comprimento: "0",
      unidade: "m",
      quantidade: 1,
    });

    assert.equal(res.valido, false);
    assert.equal(res.erros.largura, undefined);
    assert.ok(res.erros.comprimento);
  });

  it("formata protocolo sequencial e medidas corretamente", () => {
    assert.equal(formatarProtocolo(1), "#0001");
    assert.equal(formatarProtocolo(42), "#0042");

    assert.equal(
      formatarMedida({
        tipoMedida: "linear",
        medidaLinear: 10,
        largura: null,
        comprimento: null,
        unidade: "m",
      }),
      "10 m"
    );

    assert.equal(
      formatarMedida({
        tipoMedida: "bidimensional",
        medidaLinear: null,
        largura: 1.5,
        comprimento: 12,
        unidade: "m",
      }),
      "1,50 m × 12 m"
    );
  });
});
