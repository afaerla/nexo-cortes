# NEXO Cortes – Sistema Web de Solicitação de Cortes (Ferramental)

[![CI – Validação e Testes On-line](https://github.com/afaerla/nexo-cortes/actions/workflows/ci.yml/badge.svg)](https://github.com/afaerla/nexo-cortes/actions/workflows/ci.yml)

- **Demonstração ao vivo (Vercel + Supabase PostgreSQL):** https://nexo-cortes-nexo-db35.vercel.app
  - Tela do Vendedor: https://nexo-cortes-nexo-db35.vercel.app/vendedor
  - Painel KDS do Depósito: https://nexo-cortes-nexo-db35.vercel.app/deposito
  - Healthcheck da API/Banco: https://nexo-cortes-nexo-db35.vercel.app/api/health

Aplicação Web desenvolvida pela **Equipe NEXO (Núcleo de Integração e Eficiência Operacional)** na disciplina **Núcleo Temático (ADS – UNIVASF)**, sob orientação da Profa. Dra. Ana Emilia de Melo Queiroz, para a empresa parceira **Ferramental Máquinas, Ferramentas e Parafusos Ltda.** (Juazeiro-BA).

O sistema substitui as solicitações de corte feitas por áudio no WhatsApp por um fluxo web inspirado no padrão **KDS (Kitchen Display System)**, integrando a **Tela do Vendedor** ao **Painel do Depósito**.

---

## Equipe e Responsabilidades

| Integrante | Papel no Projeto |
| --- | --- |
| **Caio Juan da Natividade Santos** | Back-end (Node.js / Next.js API Routes / TypeScript) e contato com a empresa parceira |
| **Isabelly Costa Silva** | Banco de Dados PostgreSQL (modelagem relacional, constraints ACID, RLS e índices FIFO) |
| **Pedro Olavo Negreiro Rodrigues** | Front-end (React / TypeScript / Tailwind CSS – Tela do Vendedor e Painel KDS do Depósito) |
| **Rafaela da Silva Lima** | Requisitos, organização do repositório, pipeline de validação on-line, deploy e documentação/entregáveis |

---

## Stack Tecnológica

- **Front-end e Back-end:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS
- **Banco de Dados:** PostgreSQL (via driver `pg`, hospedado no Supabase `sa-east-1` com transações ACID, RLS e `TIMESTAMPTZ` em `America/Bahia`)
- **Hospedagem e CI On-line:** Vercel (região `gru1` São Paulo) + GitHub Actions CI com container PostgreSQL 16

---

## Primeiro Incremento Funcional (Etapa 4 – Semana 1)

O que já está implementado e validado neste primeiro incremento:

1. **Cadastro estruturado de corte (`/vendedor` e `POST /api/pedidos`) – RF01:** campos obrigatórios de vendedor, cliente, categoria, produto, comprimento, unidade (`m`/`cm`), quantidade, local do material (Expedição ou Conferência), número do pedido de venda opcional e observação opcional.
2. **Parametrização por categoria comercial – RF02:** sete grupos comerciais com **medida linear única** (comprimento) e unidade padrão sugerida por categoria.
3. **Validação no cliente e no servidor – RF03:** bloqueio de campos vazios e valores numéricos nulos ou negativos com mensagens claras.
4. **Persistência ACID e protocolo sequencial – RF04 / RNF06 / RNF08:** gravação transacional nas tabelas `pedidos_corte` e `historico_status_corte` com protocolo `#0001`, status inicial `SOLICITADO` e horário em `America/Bahia`.
5. **Painel KDS do Depósito (`/deposito` e `GET /api/pedidos`) – RF05 / RNF04:** exibição da fila ativa ordenada cronologicamente (**FIFO**) com tipografia de alto contraste e codificação semântica de cores. Cada cartão destaca o local do material e, quando informado, o pedido de venda.

---

## Segundo Incremento (em andamento)

Já disponível no front-end:

1. **Busca nas solicitações recentes (`/vendedor`):** filtro por protocolo, cliente ou vendedor, sem diferenciar acentos e maiúsculas.
2. **Status das solicitações (`/vendedor`):** cores e ícones distintos para Solicitado, Em corte, Pronto e Cancelado. A lista é atualizada ao abrir a tela, ao registrar um pedido ou pelo botão **Atualizar**.
3. **Ações de corte (`/deposito`) – RF07, parcial:** botões **Iniciar corte** e **Marcar pronto**, com um modal que pede o operador responsável. A fila é recarregada após cada ação e um alerta informa quando outro operador já atualizou o pedido (HTTP 409).

> **Atenção:** as mudanças de status ainda são **simuladas**. Elas ficam apenas no navegador e não são gravadas no banco até a rota `PATCH /api/pedidos/[id]/status` ser implementada. Veja o [contrato esperado e como desligar a simulação](docs/planejamento-semana-1.md#4-integração-da-transição-de-status-rf07).

---

## Estrutura do Repositório

```text
nexo-cortes/
├── .github/workflows/ci.yml        # Pipeline de testes on-line com PostgreSQL 16
├── db/
│   ├── schema.sql                  # Tabelas, constraints ACID e índice FIFO
│   └── seed.sql                    # Pedidos de exemplo da Ferramental
├── docs/
│   ├── banco-de-dados.md           # Dicionário de dados e regras do PostgreSQL
│   └── planejamento-semana-1.md    # Escopo, divisão de tarefas e próximas etapas
├── src/
│   ├── app/
│   │   ├── api/health/route.ts     # GET /api/health
│   │   ├── api/pedidos/route.ts    # GET e POST /api/pedidos
│   │   ├── deposito/page.tsx       # Painel KDS do Depósito
│   │   ├── vendedor/page.tsx       # Tela do Vendedor
│   │   └── page.tsx                # Portal inicial
│   ├── components/                 # Navbar, FormularioPedido e PainelDepositoClient
│   │   └── widgets/                # Componentes pequenos que compõem as telas (badges, modal, alerta)
│   ├── lib/                        # Categorias, validação, status, conexão PG e repositório
│   └── types/                      # Contratos TypeScript compartilhados
├── tests/
│   ├── validacao.test.ts           # Testes unitários (RF01–RF03)
│   ├── pedidos-db.test.ts          # Testes de integração PostgreSQL (RF04–RF05)
│   └── e2e-http.mjs                # Teste ponta a ponta HTTP do app em execução
└── docker-compose.yml              # Banco PostgreSQL 16 pronto para ambiente local
```

---

## Como Executar

### Opção 1: Acessar ao vivo ou validar on-line (sem instalar nada localmente)

- **Aplicação em produção:** https://nexo-cortes-nexo-db35.vercel.app
- **Testes automatizados (GitHub Actions):** a cada push na branch `main` (ou clicando em **Actions → Run workflow** no GitHub), o workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) sobe automaticamente um PostgreSQL 16 na nuvem e executa `typecheck`, `test:unit`, `test:db`, `build` e `node tests/e2e-http.mjs`.

### Opção 2: Execução Local (para desenvolvimento com Node.js 20+ e PostgreSQL 16)

```bash
# 1. Clonar o repositório e instalar dependências
git clone https://github.com/afaerla/nexo-cortes.git
cd nexo-cortes
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Subir o banco PostgreSQL com schema e dados iniciais (via Docker)
docker compose up -d

# 4. Rodar a aplicação em modo desenvolvimento
npm run dev
```

Acesse `http://localhost:3000` (ou diretamente `/vendedor` e `/deposito`).

### Executando os testes localmente

```bash
npm run typecheck
npx eslint src
npm test
```

> `npm test` apaga os pedidos do banco indicado em `DATABASE_URL`. Use um banco separado para os testes.
