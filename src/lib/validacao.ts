import {
  LOCAL_MATERIAL,
  type AtualizarStatusInput,
  type AtualizarStatusValidado,
  type LocalMaterial,
  type NovoPedidoInput,
  type PedidoValidado,
  type StatusTransicao,
  type UnidadeMedida,
} from "../types/corte";
import { obterCategoriaPorId } from "./categorias";

export interface ResultadoValidacao {
  valido: boolean;
  erros: Record<string, string>;
  dados?: PedidoValidado;
}

export interface ResultadoValidacaoStatus {
  valido: boolean;
  erros: Record<string, string>;
  dados?: AtualizarStatusValidado;
}

function parseNumeroPositivo(
  valor: number | string | null | undefined,
): number | null {
  if (valor === null || valor === undefined) return null;
  if (typeof valor === "string") {
    const normalizado = valor.trim().replace(",", ".");
    if (!normalizado) return null;
    const parsed = Number(normalizado);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return Number.isFinite(valor) ? valor : null;
}

function ehUnidadeValida(valor: unknown): valor is UnidadeMedida {
  return valor === "m" || valor === "cm";
}

function ehLocalMaterialValido(valor: unknown): valor is LocalMaterial {
  return valor === "expedicao" || valor === "conferencia";
}

function ehStatusTransicaoValido(valor: unknown): valor is StatusTransicao {
  return valor === "EM_CORTE" || valor === "PRONTO";
}

/**
 * Valida todos os campos obrigatórios e regras de medida linear única (RF01, RF02, RF03).
 */
export function validarNovoPedido(
  input: Partial<NovoPedidoInput>,
): ResultadoValidacao {
  const erros: Record<string, string> = {};

  const vendedor =
    typeof input.vendedor === "string" ? input.vendedor.trim() : "";
  if (!vendedor) {
    erros.vendedor = "Informe a identificação do vendedor.";
  } else if (vendedor.length > 100) {
    erros.vendedor = "O nome do vendedor deve ter no máximo 100 caracteres.";
  }

  const cliente = typeof input.cliente === "string" ? input.cliente.trim() : "";
  if (!cliente) {
    erros.cliente = "Informe o nome do cliente.";
  } else if (cliente.length > 120) {
    erros.cliente = "O nome do cliente deve ter no máximo 120 caracteres.";
  }

  const categoria = obterCategoriaPorId(input.categoria);
  if (!categoria) {
    erros.categoria =
      "Selecione uma das sete categorias comerciais de material.";
  }

  const produto = typeof input.produto === "string" ? input.produto.trim() : "";
  if (!produto) {
    erros.produto = "Informe a descrição ou código do produto.";
  } else if (produto.length > 160) {
    erros.produto = "A descrição do produto deve ter no máximo 160 caracteres.";
  }

  if (!ehUnidadeValida(input.unidade)) {
    erros.unidade = "Selecione uma unidade de medida válida (m ou cm).";
  }

  const medidaNum = parseNumeroPositivo(input.medida);
  if (medidaNum === null || medidaNum <= 0) {
    erros.medida = "Informe uma medida (comprimento) maior que zero.";
  }

  const quantidadeNum = parseNumeroPositivo(input.quantidade);
  if (
    quantidadeNum === null ||
    !Number.isInteger(quantidadeNum) ||
    quantidadeNum <= 0
  ) {
    erros.quantidade = "Informe uma quantidade inteira maior que zero.";
  }

  let localMaterial: LocalMaterial = LOCAL_MATERIAL[0].id;
  if (input.localMaterial !== undefined && input.localMaterial !== null) {
    if (typeof input.localMaterial !== "string") {
      erros.localMaterial =
        "Selecione um local válido para o material (expedicao ou conferencia).";
    } else {
      const localNormalizado = input.localMaterial.trim();
      if (!localNormalizado) {
        localMaterial = LOCAL_MATERIAL[0].id;
      } else if (ehLocalMaterialValido(localNormalizado)) {
        localMaterial = localNormalizado;
      } else {
        erros.localMaterial =
          "Selecione um local válido para o material (expedicao ou conferencia).";
      }
    }
  }

  const observacaoBruta =
    typeof input.observacao === "string" ? input.observacao.trim() : "";

  if (observacaoBruta.length > 300) {
    erros.observacao = "A observação deve ter no máximo 300 caracteres.";
  }

  let pedidoVendaBruto = "";
  if (input.pedidoVenda !== undefined && input.pedidoVenda !== null) {
    if (typeof input.pedidoVenda !== "string") {
      erros.pedidoVenda = "O pedido de venda deve ser um texto válido.";
    } else {
      pedidoVendaBruto = input.pedidoVenda.trim();
      if (pedidoVendaBruto.length > 40) {
        erros.pedidoVenda =
          "O pedido de venda deve ter no máximo 40 caracteres.";
      }
    }
  }

  if (
    Object.keys(erros).length > 0 ||
    !categoria ||
    !ehUnidadeValida(input.unidade) ||
    medidaNum === null ||
    quantidadeNum === null
  ) {
    return { valido: false, erros };
  }

  return {
    valido: true,
    erros: {},
    dados: {
      vendedor,
      cliente,
      categoria: categoria.id,
      produto,
      medida: Number(medidaNum.toFixed(2)),
      unidade: input.unidade,
      quantidade: quantidadeNum,
      localMaterial,
      observacao: observacaoBruta ? observacaoBruta : null,
      pedidoVenda: pedidoVendaBruto ? pedidoVendaBruto : null,
    },
  };
}

/**
 * Valida os dados de entrada para transição de status no painel do depósito (RF07).
 */
export function validarAtualizacaoStatus(
  input: Partial<AtualizarStatusInput>,
): ResultadoValidacaoStatus {
  const erros: Record<string, string> = {};

  if (!ehStatusTransicaoValido(input.statusNovo)) {
    erros.statusNovo =
      "Informe um status de destino válido (EM_CORTE ou PRONTO).";
  }

  const responsavel =
    typeof input.responsavel === "string" ? input.responsavel.trim() : "";
  if (!responsavel) {
    erros.responsavel = "Informe o nome do operador responsável.";
  } else if (responsavel.length > 100) {
    erros.responsavel =
      "O nome do responsável deve ter no máximo 100 caracteres.";
  }

  if (
    Object.keys(erros).length > 0 ||
    !ehStatusTransicaoValido(input.statusNovo)
  ) {
    return { valido: false, erros };
  }

  return {
    valido: true,
    erros: {},
    dados: {
      statusNovo: input.statusNovo,
      responsavel,
    },
  };
}
