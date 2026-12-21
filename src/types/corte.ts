export type CategoriaMaterialId =
  | "fios_cabos_eletricos"
  | "mangueiras_tubos"
  | "correntes_cabos_aco"
  | "cordas_cintas"
  | "tubos_conexoes_fracionadas"
  | "telas_alambrados"
  | "lonas_plasticos";

export type TipoMedida = "linear" | "bidimensional";

export type UnidadeMedida = "m" | "cm";

export type StatusCorte = "SOLICITADO" | "EM_CORTE" | "PRONTO" | "CANCELADO";

export interface CategoriaMaterial {
  id: CategoriaMaterialId;
  nome: string;
  tipoMedida: TipoMedida;
  unidadePadrao: UnidadeMedida;
  exemploProduto: string;
}

export interface NovoPedidoInput {
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  produto: string;
  medidaLinear?: number | string | null;
  largura?: number | string | null;
  comprimento?: number | string | null;
  unidade: UnidadeMedida;
  quantidade: number | string;
  observacao?: string | null;
}

export interface PedidoValidado {
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  tipoMedida: TipoMedida;
  produto: string;
  medidaLinear: number | null;
  largura: number | null;
  comprimento: number | null;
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
  tipoMedida: TipoMedida;
  produto: string;
  medidaLinear: number | null;
  largura: number | null;
  comprimento: number | null;
  unidade: UnidadeMedida;
  medidaFormatada: string;
  quantidade: number;
  observacao: string | null;
  status: StatusCorte;
  criadoEm: string;
  atualizadoEm: string;
}
