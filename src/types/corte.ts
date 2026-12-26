export type CategoriaMaterialId =
  | "fios_cabos_eletricos"
  | "mangueiras_tubos"
  | "correntes_cabos_aco"
  | "cordas_cintas"
  | "tubos_conexoes_fracionadas"
  | "telas_alambrados"
  | "lonas_plasticos";

export type UnidadeMedida = "m" | "cm";

export type StatusCorte = "SOLICITADO" | "EM_CORTE" | "PRONTO" | "CANCELADO";

export interface CategoriaMaterial {
  id: CategoriaMaterialId;
  nome: string;
  unidadePadrao: UnidadeMedida;
  exemploProduto: string;
}

export interface NovoPedidoInput {
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  produto: string;
  medida: number | string;
  unidade: UnidadeMedida;
  quantidade: number | string;
  observacao?: string | null;
}

export interface PedidoValidado {
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  produto: string;
  medida: number;
  unidade: UnidadeMedida;
  quantidade: number;
  observacao: string | null;
}

export interface PedidoCorte {
  id: number;
  protocolo: string;
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  categoriaNome: string;
  produto: string;
  medida: number;
  unidade: UnidadeMedida;
  medidaFormatada: string;
  quantidade: number;
  observacao: string | null;
  status: StatusCorte;
  criadoEm: string;
  atualizadoEm: string;
}
