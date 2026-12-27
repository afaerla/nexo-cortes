import type {
  CategoriaMaterial,
  CategoriaMaterialId,
  UnidadeMedida,
} from "../types/corte";

/**
 * Sete grupos comerciais de materiais sob medida da Ferramental (RF02).
 * Conforme validação com a empresa, todos os itens utilizam medida linear única
 * (comprimento), pois telas e lonas já possuem largura fixa por produto.
 */
export const CATEGORIAS_MATERIAL: readonly CategoriaMaterial[] = [
  {
    id: "fios_cabos_eletricos",
    nome: "Fios e cabos elétricos",
    unidadePadrao: "m",
    exemploProduto: "Cabo Flexível 2,5mm Preto (750V)",
  },
  {
    id: "mangueiras_tubos",
    nome: "Mangueiras e tubos",
    unidadePadrao: "m",
    exemploProduto: 'Mangueira Trançada 1/2" Alta Pressão',
  },
  {
    id: "correntes_cabos_aco",
    nome: "Correntes e cabos de aço",
    unidadePadrao: "m",
    exemploProduto: "Corrente Galvanizada Elo Curto 6mm",
  },
  {
    id: "cordas_cintas",
    nome: "Cordas e cintas",
    unidadePadrao: "m",
    exemploProduto: "Corda Trançada Polipropileno 10mm",
  },
  {
    id: "tubos_conexoes_fracionadas",
    nome: "Tubos e conexões fracionadas",
    unidadePadrao: "cm",
    exemploProduto: "Tubo PVC Soldável 25mm",
  },
  {
    id: "telas_alambrados",
    nome: "Telas e alambrados",
    unidadePadrao: "m",
    exemploProduto: 'Tela Galvanizada Malha 2" Fio 14 (largura fixa 1,50m)',
  },
  {
    id: "lonas_plasticos",
    nome: "Lonas e plásticos",
    unidadePadrao: "m",
    exemploProduto: "Lona Plástica Preta 200 Micras (largura fixa 4m)",
  },
] as const;

export const UNIDADES_MEDIDA: readonly { id: UnidadeMedida; label: string }[] =
  [
    { id: "m", label: "Metros (m)" },
    { id: "cm", label: "Centímetros (cm)" },
  ] as const;

export function obterCategoriaPorId(
  id: string | undefined | null,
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

export function formatarMedida(medida: number, unidade: UnidadeMedida): string {
  const fmt = medida.toLocaleString("pt-BR", {
    minimumFractionDigits: Number.isInteger(medida) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${fmt} ${unidade}`;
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
