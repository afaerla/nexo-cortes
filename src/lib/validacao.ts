import { obterCategoriaPorId } from "./categorias";
import type {
  NovoPedidoInput,
  PedidoValidado,
  UnidadeMedida,
} from "../types/corte";

export interface ResultadoValidacao {
  valido: boolean;
  erros: Record<string, string>;
  dados?: PedidoValidado;
}

function parseNumeroPositivo(valor: number | string | null | undefined): number | null {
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

/**
 * Valida todos os campos obrigatórios e regras de medida por categoria (RF01, RF02, RF03).
 */
export function validarNovoPedido(input: Partial<NovoPedidoInput>): ResultadoValidacao {
  const erros: Record<string, string> = {};

  const vendedor = typeof input.vendedor === "string" ? input.vendedor.trim() : "";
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
    erros.categoria = "Selecione uma das sete categorias comerciais de material.";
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

  const quantidadeNum = parseNumeroPositivo(input.quantidade);
  if (
    quantidadeNum === null ||
    !Number.isInteger(quantidadeNum) ||
    quantidadeNum <= 0
  ) {
    erros.quantidade = "Informe uma quantidade inteira maior que zero.";
  }

  let medidaLinear: number | null = null;
  let largura: number | null = null;
  let comprimento: number | null = null;

  if (categoria) {
    if (categoria.tipoMedida === "linear") {
      const m = parseNumeroPositivo(input.medidaLinear);
      if (m === null || m <= 0) {
        erros.medidaLinear = "Informe uma medida linear maior que zero.";
      } else {
        medidaLinear = Number(m.toFixed(2));
      }
    } else {
      const l = parseNumeroPositivo(input.largura);
      const c = parseNumeroPositivo(input.comprimento);
      if (l === null || l <= 0) {
        erros.largura = "Informe uma largura maior que zero.";
      } else {
        largura = Number(l.toFixed(2));
      }
      if (c === null || c <= 0) {
        erros.comprimento = "Informe um comprimento maior que zero.";
      } else {
        comprimento = Number(c.toFixed(2));
      }
    }
  }

  const observacaoBruta =
    typeof input.observacao === "string" ? input.observacao.trim() : "";
  if (observacaoBruta.length > 300) {
    erros.observacao = "A observação deve ter no máximo 300 caracteres.";
  }

  if (Object.keys(erros).length > 0 || !categoria || !ehUnidadeValida(input.unidade) || quantidadeNum === null) {
    return { valido: false, erros };
  }

  return {
    valido: true,
    erros: {},
    dados: {
      vendedor,
      cliente,
      categoria: categoria.id,
      tipoMedida: categoria.tipoMedida,
      produto,
      medidaLinear,
      largura,
      comprimento,
      unidade: input.unidade,
      quantidade: quantidadeNum,
      observacao: observacaoBruta ? observacaoBruta : null,
    },
  };
}
