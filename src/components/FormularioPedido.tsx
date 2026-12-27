"use client";

import {
  CATEGORIAS_MATERIAL,
  UNIDADES_MEDIDA,
  formatarHorarioBahia,
  obterCategoriaPorId,
} from "@/lib/categorias";
import { normalizarTexto } from "@/lib/utils";
import { validarNovoPedido } from "@/lib/validacao";
import {
  LOCAL_MATERIAL,
  type CategoriaMaterialId,
  type LocalMaterialId,
  type PedidoCorte,
  type UnidadeMedida,
} from "@/types/corte";
import { Search } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

export interface FormState {
  vendedor: string;
  cliente: string;
  categoria: CategoriaMaterialId;
  produto: string;
  medida: string;
  unidade: UnidadeMedida;
  quantidade: string;
  localDoMaterial: LocalMaterialId;
  observacao: string;
  pedidoDeVenda: string;
}

const ESTADO_INICIAL: FormState = {
  vendedor: "",
  cliente: "",
  categoria: "fios_cabos_eletricos",
  produto: "",
  medida: "",
  unidade: "m",
  quantidade: "1",
  localDoMaterial: "expedicao",
  observacao: "",
  pedidoDeVenda: "",
};

function filtrarPedidos(pedidos: PedidoCorte[], busca: string): PedidoCorte[] {
  const termo = normalizarTexto(busca).trim().replace(/^#\s*/, "");
  if (!termo) return pedidos;

  return pedidos.filter((p) =>
    [p.protocolo, p.cliente, p.vendedor].some((campo) =>
      normalizarTexto(campo).includes(termo),
    ),
  );
}

export function FormularioPedido() {
  const [form, setForm] = useState<FormState>(ESTADO_INICIAL);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [pedidoCriado, setPedidoCriado] = useState<PedidoCorte | null>(null);
  const [recentes, setRecentes] = useState<PedidoCorte[]>([]);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [busca, setBusca] = useState("");

  const categoriaAtual = obterCategoriaPorId(form.categoria)!;
  const pedidosFiltrados = filtrarPedidos(recentes, busca);

  const carregarRecentes = useCallback(async () => {
    setCarregandoLista(true);
    try {
      const resp = await fetch("/api/pedidos?modo=recentes", {
        cache: "no-store",
      });
      if (resp.ok) {
        const data = (await resp.json()) as { pedidos: PedidoCorte[] };
        setRecentes(data.pedidos ?? []);
      }
    } catch {
      // Erro de banco exibido ao submeter
    } finally {
      setCarregandoLista(false);
    }
  }, []);

  useEffect(() => {
    void carregarRecentes();
  }, [carregarRecentes]);

  function handleCategoriaChange(novaCategoria: CategoriaMaterialId) {
    const info = obterCategoriaPorId(novaCategoria);
    setForm((prev) => ({
      ...prev,
      categoria: novaCategoria,
      unidade: info?.unidadePadrao ?? prev.unidade,
    }));
    setErros((prev) => {
      const proximo = { ...prev };
      delete proximo.categoria;
      return proximo;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErroGeral(null);
    setPedidoCriado(null);

    const resultado = validarNovoPedido({
      vendedor: form.vendedor,
      cliente: form.cliente,
      categoria: form.categoria,
      produto: form.produto,
      medida: form.medida,
      unidade: form.unidade,
      quantidade: form.quantidade,
      observacao: form.observacao,
      pedidoDeVenda: form.pedidoDeVenda,
      localDoMaterial: form.localDoMaterial,
    });

    if (!resultado.valido) {
      setErros(resultado.erros);
      return;
    }

    setErros({});
    setEnviando(true);

    try {
      const resp = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendedor: form.vendedor,
          cliente: form.cliente,
          categoria: form.categoria,
          produto: form.produto,
          medida: form.medida,
          unidade: form.unidade,
          quantidade: form.quantidade,
          observacao: form.observacao,
          pedidoDeVenda: form.pedidoDeVenda,
          localDoMaterial: form.localDoMaterial,
        }),
      });

      const body = (await resp.json()) as {
        pedido?: PedidoCorte;
        erro?: string;
        erros?: Record<string, string>;
      };

      if (!resp.ok) {
        if (body.erros) setErros(body.erros);
        setErroGeral(body.erro ?? "Não foi possível registrar o pedido.");
        return;
      }

      if (body.pedido) {
        setPedidoCriado(body.pedido);
        setForm((prev) => ({
          ...ESTADO_INICIAL,
          vendedor: prev.vendedor,
          categoria: prev.categoria,
          unidade: prev.unidade,
        }));
        await carregarRecentes();
      }
    } catch {
      setErroGeral("Erro de comunicação com o servidor. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="lg:col-span-7">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Nova Solicitação de Corte
              </h1>
              <p className="text-sm text-slate-500">
                Preencha os campos obrigatórios para enviar o pedido à fila do
                depósito (RF01–RF04).
              </p>
            </div>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Incremento 1
            </span>
          </div>

          {pedidoCriado && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <p className="font-bold">
                Pedido {pedidoCriado.protocolo} registrado com sucesso!
              </p>
              <p className="mt-1">
                {pedidoCriado.produto} · {pedidoCriado.medidaFormatada} ·{" "}
                {pedidoCriado.quantidade} un. · Cliente: {pedidoCriado.cliente}{" "}
                · Status inicial: <strong>Solicitado</strong>.
              </p>
            </div>
          )}

          {erroGeral && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
            >
              {erroGeral}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="vendedor"
                  className="mb-1 block text-sm font-semibold text-slate-700"
                >
                  Vendedor *
                </label>
                <input
                  id="vendedor"
                  type="text"
                  value={form.vendedor}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, vendedor: e.target.value }))
                  }
                  placeholder="Ex.: Carlos Henrique"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
                />
                {erros.vendedor && (
                  <p className="mt-1 text-xs text-red-600">{erros.vendedor}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cliente"
                  className="mb-1 block text-sm font-semibold text-slate-700"
                >
                  Cliente *
                </label>
                <input
                  id="cliente"
                  type="text"
                  value={form.cliente}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, cliente: e.target.value }))
                  }
                  placeholder="Ex.: Construtora Vale do Sol"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
                />
                {erros.cliente && (
                  <p className="mt-1 text-xs text-red-600">{erros.cliente}</p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="categoria"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Categoria do material *
              </label>
              <select
                id="categoria"
                value={form.categoria}
                onChange={(e) =>
                  handleCategoriaChange(e.target.value as CategoriaMaterialId)
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
              >
                {CATEGORIAS_MATERIAL.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nome}
                  </option>
                ))}
              </select>
              {erros.categoria && (
                <p className="mt-1 text-xs text-red-600">{erros.categoria}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="produto"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Descrição / Código do produto *
              </label>
              <input
                id="produto"
                type="text"
                value={form.produto}
                onChange={(e) =>
                  setForm((p) => ({ ...p, produto: e.target.value }))
                }
                placeholder={`Ex.: ${categoriaAtual.exemploProduto}`}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
              />
              {erros.produto && (
                <p className="mt-1 text-xs text-red-600">{erros.produto}</p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-600">
                Medida do corte (comprimento)
              </p>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="medida"
                    className="mb-1 block text-sm font-semibold text-slate-700"
                  >
                    Comprimento ({form.unidade}) *
                  </label>
                  <input
                    id="medida"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.medida}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, medida: e.target.value }))
                    }
                    placeholder="Ex.: 15.5"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none"
                  />
                  {erros.medida && (
                    <p className="mt-1 text-xs text-red-600">{erros.medida}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="unidade"
                    className="mb-1 block text-sm font-semibold text-slate-700"
                  >
                    Unidade *
                  </label>
                  <select
                    id="unidade"
                    value={form.unidade}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        unidade: e.target.value as UnidadeMedida,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none"
                  >
                    {UNIDADES_MEDIDA.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quantidade"
                    className="mb-1 block text-sm font-semibold text-slate-700"
                  >
                    Quantidade (peças) *
                  </label>
                  <input
                    id="quantidade"
                    type="number"
                    step="1"
                    min="1"
                    value={form.quantidade}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, quantidade: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none"
                  />
                  {erros.quantidade && (
                    <p className="mt-1 text-xs text-red-600">
                      {erros.quantidade}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="localDoMaterial"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Local do Material *
              </label>
              <select
                id="localDoMaterial"
                value={form.localDoMaterial}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    localDoMaterial: e.target.value as LocalMaterialId,
                  }))
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
              >
                {LOCAL_MATERIAL.map((local) => (
                  <option key={local.id} value={local.id}>
                    {local.label}
                  </option>
                ))}
              </select>
              {erros.localDoMaterial && (
                <p className="mt-1 text-xs text-red-600">
                  {erros.localDoMaterial}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="observacao"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Observação (opcional)
              </label>
              <input
                id="observacao"
                type="text"
                maxLength={300}
                value={form.observacao}
                onChange={(e) =>
                  setForm((p) => ({ ...p, observacao: e.target.value }))
                }
                placeholder="Ex.: Cliente aguardando no balcão / enrolar firme"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
              />
            </div>

            <div>
              <label
                htmlFor="pedidoDeVenda"
                className="mb-1 block text-sm font-semibold text-slate-700"
              >
                Pedido de Venda (opcional)
              </label>
              <input
                id="pedidoDeVenda"
                type="text"
                maxLength={40}
                value={form.pedidoDeVenda}
                onChange={(e) =>
                  setForm((p) => ({ ...p, pedidoDeVenda: e.target.value }))
                }
                placeholder="ex.: PV-1042"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
              />
            </div>

            <button
              type="submit"
              disabled={enviando}
              className="w-full rounded-lg bg-nexo-navy px-4 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {enviando
                ? "Enviando pedido para o depósito..."
                : "Registrar Solicitação de Corte"}
            </button>
          </form>
        </div>
      </section>

      <aside className="lg:col-span-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Solicitações Recentes
            </h2>
            <button
              type="button"
              onClick={() => void carregarRecentes()}
              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Atualizar
            </button>
          </div>

          <div className="relative mb-4">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id="buscaPedidos"
              type="search"
              aria-label="Buscar solicitações por protocolo, cliente ou vendedor"
              autoComplete="off"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Protocolo, cliente ou vendedor"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
            />
          </div>

          {carregandoLista ? (
            <p className="text-sm text-slate-500">Carregando solicitações...</p>
          ) : recentes.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum pedido cadastrado ainda.
            </p>
          ) : pedidosFiltrados.length === 0 ? (
            <p role="status" className="break-words text-sm text-slate-500">
              Nenhuma solicitação encontrada para &quot;{busca.trim()}&quot;.
            </p>
          ) : (
            <ul className="space-y-3">
              {pedidosFiltrados.map((p) => (
                <li
                  key={p.id}
                  className="rounded-lg border border-slate-200 p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-nexo-navy">
                      {p.protocolo}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.status === "PRONTO"
                          ? "bg-emerald-100 text-emerald-800"
                          : p.status === "EM_CORTE"
                            ? "bg-slate-200 text-slate-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status === "SOLICITADO"
                        ? "Solicitado"
                        : p.status === "EM_CORTE"
                          ? "Em corte"
                          : p.status === "PRONTO"
                            ? "Pronto"
                            : "Cancelado"}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold text-slate-900">
                    {p.produto}
                  </p>
                  <p className="text-xs text-slate-600">
                    Medida: <strong>{p.medidaFormatada}</strong> · Qtd:{" "}
                    <strong>{p.quantidade}</strong> · Cliente: {p.cliente}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Vendedor: {p.vendedor} · {formatarHorarioBahia(p.criadoEm)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
