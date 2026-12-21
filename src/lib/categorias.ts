import type {
  CategoriaMaterial,
  CategoriaMaterialId,
  TipoMedida,
  UnidadeMedida,
} from "../types/corte";

/**
 * Sete grupos comerciais de materiais sob medida da Ferramental (RF02).
 * Cinco grupos utilizam medida linear e dois utilizam medida bidimensional (largura x comprimento).
 */
export const CATEGORIAS_MATERIAL: readonly CategoriaMaterial[] = [
  {
    id: "fios_cabos_eletricos",
    nome: "Fios e cabos elétricos",
    tipoMedida: "linear",
    unidadePadrao: "m",
    exemploProduto: "Cabo Flexível 2,5mm Preto (750V)",
  },
  {
    id: "mangueiras_tubos",
    nome: "Mangueiras e tubos",
    tipoMedida: "linear",
    unidadePadrao: "m",
    exemploProduto: 'Mangueira Trançada 1/2" Alta Pressão',
  },
  {
    id: "correntes_cabos_aco",
    nome: "Correntes e cabos de aço",
    tipoMedida: "linear",
    unidadePadrao: "m",
    exemploProduto: 'Corrente Galvanizada Elo Curto 6mm',
  },
  {
    id: "cordas_cintas",
    nome: "Cordas e cintas",
    tipoMedida: "linear",
    unidadePadrao: "m",
    exemploProduto: "Corda Trançada Polipropileno 10mm",
  },
  {
    id: "tubos_conexoes_fracionadas",
    nome: "Tubos e conexões fracionadas",
    tipoMedida: "linear",
    unidadePadrao: "cm",
    exemploProduto: "Tubo PVC Soldável 25mm",
  },
  {
    id: "telas_alambrados",
    nome: "Telas e alambrados",
    tipoMedida: "bidimensional",
    unidadePadrao: "m",
    exemploProduto: 'Tela Galvanizada Malha 2" Fio 14',
  },
  {
    id: "lonas_plasticos",
    nome: "Lonas e plásticos",
    tipoMedida: "bidimensional",
    unidadePadrao: "m",
    exemploProduto: "Lona Plástica Preta 200 Micras",
  },
] as const;

export const UNIDADES_MEDIDA: readonly { id: UnidadeMedida; label: string }[] = [
  { id: "m", label: "Metros (m)" },
  { id: "cm", label: "Centímetros (cm)" },
] as const;

export function obterCategoriaPorId(
  id: string | undefined | null
): CategoriaMaterial | undefined {
  if (!id) return undefined;
  return CATEGORIAS_MATERIAL.find((c) => c.id === id);
}

export function ehCategoriaValida(id: string): id is CategoriaMaterialId {
  return CATEGORIAS_MATERIAL.some((c) => c.id === id);
}

export function formatarProtocolo(id: number): string {
  return `#${String(id).padStart(4, "0")}`;
}

export function formatarMedida(params: {
  tipoMedida: TipoMedida;
  medidaLinear: number | null;
  largura: number | null;
  comprimento: number | null;
  unidade: UnidadeMedida;
}): string {
  const fmt = (n: number) =>
    n.toLocaleString("pt-BR", {
      minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
      maximumFractionDigits: 2,
    });

  if (params.tipoMedida === "bidimensional" && params.largura && params.comprimento) {
    return `${fmt(params.largura)} ${params.unidade} × ${fmt(params.comprimento)} ${params.unidade}`;
  }

  if (params.medidaLinear) {
    return `${fmt(params.medidaLinear)} ${params.unidade}`;
  }

  return "—";
}

export function formatarHorarioBahia(isoString: string): string {
  const data = new Date(isoString);
  if (Number.isNaN(data.getTime())) return isoString;
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Bahia",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(data);
}
