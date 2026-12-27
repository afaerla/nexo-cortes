import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <section className="rounded-2xl bg-nexo-navy px-6 py-8 text-white shadow-md sm:px-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-200">
          UNIVASF · Núcleo Temático · Equipe NEXO
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
          Sistema Web de Solicitação de Cortes
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sky-100 sm:text-base">
          Solução sob medida inspirada no padrão <strong>KDS</strong> para a{" "}
          <strong>Ferramental Máquinas, Ferramentas e Parafusos Ltda.</strong>{" "}
          (Juazeiro-BA), substituindo pedidos de corte por áudio no WhatsApp por
          um fluxo estruturado entre o balcão de vendas e o depósito.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/vendedor"
            className="rounded-lg bg-white px-5 py-3 text-sm font-bold text-nexo-navy shadow hover:bg-sky-50"
          >
            Abrir Tela do Vendedor →
          </Link>
          <Link
            href="/deposito"
            className="rounded-lg border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white hover:bg-white/20"
          >
            Abrir Painel do Depósito (KDS) →
          </Link>
        </div>
      </section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Funcionalidades Disponíveis (RF01–RF05, RF07)
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>
              <strong>RF01:</strong> Cadastro estruturado de pedido de corte
              (vendedor, cliente, categoria, produto, comprimento, unidade,
              quantidade, local do material e pedido de venda opcional).
            </li>
            <li>
              <strong>RF02:</strong> Seleção entre os 7 grupos comerciais da
              Ferramental com medida linear única (largura fixa por item).
            </li>
            <li>
              <strong>RF03:</strong> Validação de campos obrigatórios e valores
              positivos no front-end e na API.
            </li>
            <li>
              <strong>RF04:</strong> Persistência transacional ACID no
              PostgreSQL com protocolo sequencial (#0001) e horário em
              America/Bahia (UTC-3).
            </li>
            <li>
              <strong>RF05:</strong> Exibição ordenada cronologicamente (FIFO)
              no painel KDS de alto contraste do depósito e busca rápida.
            </li>
            <li>
              <strong>RF07:</strong> Transição de status (Solicitado → Em corte
              → Pronto) com controle de concorrência (HTTP 409) no PostgreSQL.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Próximos Incrementos (Semana 3)
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>
              <strong>RF06 / RNF05:</strong> Alerta sonoro automático no painel
              do depósito com controle de volume e botão Ativar/Testar Som.
            </li>
            <li>
              <strong>RF08 / RNF02:</strong> Sincronização automática em tempo
              quase real (&lt; 3s) entre depósito e vendedor.
            </li>
            <li>
              <strong>RF09 e RF10:</strong> Aba de Concluídos do Dia e
              edição/cancelamento restrito a pedidos ainda não iniciados.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
