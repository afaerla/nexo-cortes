"use client";

import type { AcaoCorte } from "@/lib/status-pedido";
import type { PedidoCorte } from "@/types/corte";
import { useEffect, useRef, useState, type FormEvent } from "react";

interface ModalOperadorProps {
  pedido: PedidoCorte;
  acao: AcaoCorte;
  operadorInicial: string;
  enviando: boolean;
  erro: string | null;
  onConfirmar: (operador: string) => void;
  onCancelar: () => void;
}

export function ModalOperador({
  pedido,
  acao,
  operadorInicial,
  enviando,
  erro,
  onConfirmar,
  onCancelar,
}: ModalOperadorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [operador, setOperador] = useState(operadorInicial);
  const nome = operador.trim();

  useEffect(() => {
    dialogRef.current?.showModal();
    inputRef.current?.select();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (nome && !enviando) onConfirmar(nome);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="tituloModalOperador"
      onCancel={(e) => {
        if (enviando) e.preventDefault();
      }}
      onClose={onCancelar}
      className="!m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/60"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h2 id="tituloModalOperador" className="text-lg font-extrabold">
            {acao.rotulo} · {pedido.protocolo}
          </h2>
          <p className="mt-1 break-words text-sm text-slate-600">
            {pedido.produto} · {pedido.medidaFormatada}
          </p>
        </div>

        <div>
          <label
            htmlFor="operador"
            className="mb-1 block text-sm font-semibold text-slate-700"
          >
            Operador responsável *
          </label>
          <input
            ref={inputRef}
            id="operador"
            type="text"
            required
            maxLength={100}
            autoComplete="off"
            value={operador}
            onChange={(e) => setOperador(e.target.value)}
            placeholder="Ex.: João Batista"
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-nexo-navy focus:outline-none focus:ring-2 focus:ring-nexo-navy/20"
          />
        </div>

        {erro && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {erro}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancelar}
            disabled={enviando}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!nome || enviando}
            className="rounded-lg bg-nexo-navy px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {enviando ? "Salvando..." : acao.rotulo}
          </button>
        </div>
      </form>
    </dialog>
  );
}
