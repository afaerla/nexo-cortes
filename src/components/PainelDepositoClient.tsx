"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertaConflito } from "@/components/widgets/AlertaConflito";
import { BadgeLocalMaterial } from "@/components/widgets/BadgeLocalMaterial";
import { BadgePedidoVenda } from "@/components/widgets/BadgePedidoVenda";
import { BotaoAcaoCorte } from "@/components/widgets/BotaoAcaoCorte";
import { ModalOperador } from "@/components/widgets/ModalOperador";
import { formatarHorarioBahia } from "@/lib/categorias";
import {
  ACAO_POR_STATUS,
  ConflitoStatusError,
  STATUS_API_SIMULADA,
  atualizarStatusPedido,
  type AcaoCorte,
} from "@/lib/status-pedido";
import {
  aplicarStatusSimulados,
  reiniciarSimulacao,
} from "@/lib/status-pedido-mock";
import type { PedidoCorte } from "@/types/corte";

export function PainelDepositoClient() {
  const [pedidos, setPedidos] = useState<PedidoCorte[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [operador, setOperador] = useState("");
  const [acaoPendente, setAcaoPendente] = useState<{
    pedido: PedidoCorte;
    acao: AcaoCorte;
  } | null>(null);
  const [enviandoStatus, setEnviandoStatus] = useState(false);
  const [erroStatus, setErroStatus] = useState<string | null>(null);
  const [protocoloEmConflito, setProtocoloEmConflito] = useState<string | null>(
    null,
  );

  // `silencioso` mantém os cartões na tela durante a recarga após uma ação.
  const carregarFila = useCallback(async (silencioso = false) => {
    if (!silencioso) setCarregando(true);
    setErro(null);
    try {
      const resp = await fetch("/api/pedidos", { cache: "no-store" });
      if (!resp.ok) {
        throw new Error("Falha ao carregar fila do depósito.");
      }
      const data = (await resp.json()) as { pedidos: PedidoCorte[] };
      const fila = data.pedidos ?? [];
      setPedidos(STATUS_API_SIMULADA ? aplicarStatusSimulados(fila) : fila);
    } catch {
      setErro(
        "Não foi possível consultar a fila no banco PostgreSQL. Verifique a conexão."
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarFila();
  }, [carregarFila]);

  function abrirModal(pedido: PedidoCorte, acao: AcaoCorte) {
    setErroStatus(null);
    setProtocoloEmConflito(null);
    setAcaoPendente({ pedido, acao });
  }

  async function confirmarAcao(responsavel: string) {
    if (!acaoPendente) return;
    const { pedido, acao } = acaoPendente;

    setOperador(responsavel);
    setErroStatus(null);
    setEnviandoStatus(true);
    try {
      await atualizarStatusPedido(pedido, {
        statusNovo: acao.statusNovo,
        responsavel,
      });
      await carregarFila(true);
      setAcaoPendente(null);
    } catch (e) {
      if (e instanceof ConflitoStatusError) {
        await carregarFila(true);
        setAcaoPendente(null);
        setProtocoloEmConflito(pedido.protocolo);
        return;
      }
      setErroStatus(
        e instanceof Error
          ? e.message
          : "Não foi possível atualizar o status do pedido.",
      );
    } finally {
      setEnviandoStatus(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-nexo-dark p-5 text-white shadow">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Painel Operacional KDS · Fila FIFO (RF05 / RNF04)
          </p>
          <h1 className="mt-1 text-2xl font-extrabold">
            Fila Ativa de Cortes do Depósito
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Pedidos ativos ordenados cronologicamente por horário de chegada
            (First In, First Out).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs text-slate-300">
            Alerta sonoro (RF06): previsto para a Semana 2
          </span>
          <button
            type="button"
            onClick={() => void carregarFila()}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Atualizar Fila
          </button>
        </div>
      </div>

      {STATUS_API_SIMULADA && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          <p>
            Modo de simulação: as mudanças de status ficam só neste navegador e
            não são gravadas no banco.
          </p>
          <button
            type="button"
            onClick={() => {
              reiniciarSimulacao();
              void carregarFila();
            }}
            className="rounded-md border border-amber-400 px-3 py-1.5 text-xs font-bold hover:bg-amber-100"
          >
            Reiniciar simulação
          </button>
        </div>
      )}

      {erro && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-800"
        >
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
          Carregando fila de pedidos do depósito...
        </div>
      ) : pedidos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-lg font-bold text-slate-700">
            Nenhum pedido pendente na fila
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Novas solicitações registradas na Tela do Vendedor aparecerão aqui
            em ordem cronológica.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pedidos.map((pedido, index) => {
            const ehEmCorte = pedido.status === "EM_CORTE";
            const acao = ACAO_POR_STATUS[pedido.status];
            return (
              <article
                key={pedido.id}
                className={`overflow-hidden rounded-xl border-2 bg-white shadow-sm ${
                  ehEmCorte ? "border-nexo-graphite" : "border-nexo-amber"
                }`}
              >
                <div
                  className={`flex items-center justify-between px-5 py-3 text-white ${
                    ehEmCorte ? "bg-nexo-graphite" : "bg-nexo-amber"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded bg-black/25 px-2.5 py-0.5 font-mono text-lg font-extrabold">
                      {pedido.protocolo}
                    </span>
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Posição #{index + 1} ·{" "}
                      {ehEmCorte ? "Em corte" : "Solicitado"}
                    </span>
                  </div>
                  <span className="text-xs font-semibold">
                    {formatarHorarioBahia(pedido.criadoEm)}
                  </span>
                </div>

                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <BadgeLocalMaterial local={pedido.local_material} />
                    {pedido.pedido_venda && (
                      <BadgePedidoVenda numero={pedido.pedido_venda} />
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {pedido.categoriaNome}
                    </p>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {pedido.produto}
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-100 p-3">
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        Medida de corte
                      </p>
                      <p className="text-2xl font-black text-slate-950">
                        {pedido.medidaFormatada}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        Quantidade
                      </p>
                      <p className="text-2xl font-black text-slate-950">
                        {pedido.quantidade}{" "}
                        <span className="text-sm font-bold text-slate-600">
                          {pedido.quantidade === 1 ? "peça" : "peças"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 text-sm text-slate-700">
                    <p>
                      <strong>Cliente:</strong> {pedido.cliente}
                    </p>
                    <p>
                      <strong>Vendedor:</strong> {pedido.vendedor}
                    </p>
                  </div>

                  {pedido.observacao && (
                    <p className="rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
                      <strong>Obs.:</strong> {pedido.observacao}
                    </p>
                  )}

                  {acao && (
                    <BotaoAcaoCorte
                      acao={acao}
                      protocolo={pedido.protocolo}
                      onClick={() => abrirModal(pedido, acao)}
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {protocoloEmConflito && (
        <AlertaConflito
          protocolo={protocoloEmConflito}
          onFechar={() => setProtocoloEmConflito(null)}
        />
      )}

      {acaoPendente && (
        <ModalOperador
          pedido={acaoPendente.pedido}
          acao={acaoPendente.acao}
          operadorInicial={operador}
          enviando={enviandoStatus}
          erro={erroStatus}
          onConfirmar={(nome) => void confirmarAcao(nome)}
          onCancelar={() => setAcaoPendente(null)}
        />
      )}
    </div>
  );
}
