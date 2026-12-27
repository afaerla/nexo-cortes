# Planejamento e Divisão de Tarefas – Etapa 4 (Semana 1)

**Equipe:** Núcleo de Integração e Eficiência Operacional – NEXO  
**Parceiro:** Ferramental Máquinas, Ferramentas e Parafusos Ltda. (Juazeiro-BA)  
**Período:** 14 a 20 de dezembro de 2026

## 1. Stack Tecnológica Definida pela Equipe

| Camada | Tecnologia | Responsável principal | Justificativa técnica |
| --- | --- | --- | --- |
| Front-end | React 19 + Next.js (App Router) + TypeScript + Tailwind CSS | Pedro Olavo Negreiro Rodrigues | Alinhado à familiaridade da equipe, tipagem compartilhada ponta a ponta e layout responsivo/alto contraste (RNF01, RNF04). |
| Back-end / API | Node.js + Next.js Route Handlers + TypeScript | Caio Juan da Natividade Santos | Unifica back-end e front-end em um único repositório TypeScript, elimina problemas de CORS e simplifica o deploy. |
| Banco de dados | PostgreSQL 16 (`pg`) | Isabelly Costa Silva | Atende integralmente à conformidade ACID e controle de concorrência (RNF06), além de suporte nativo a `TIMESTAMPTZ` no fuso `America/Bahia` (RNF08). |
| Documentação, Requisitos e CI | Markdown, GitHub Actions CI e Ficha do Moodle | Rafaela da Silva Lima | Organiza o repositório, valida build e testes automaticamente na nuvem e consolida os entregáveis. |

## 2. Escopo do Primeiro Incremento (Semana 1)

- **RF01:** Cadastro estruturado de solicitação de corte (vendedor, cliente, categoria, produto, dimensão, unidade e quantidade).
- **RF02:** Parametrização automática de entrada para os 7 grupos comerciais (5 lineares e 2 bidimensionais: largura × comprimento).
- **RF03:** Validação de campos obrigatórios e bloqueio de medidas/quantidades nulas ou negativas (front-end e API).
- **RF04:** Persistência transacional ACID no PostgreSQL com geração de protocolo sequencial (`#0001`) e registro inicial de histórico.
- **RF05:** Exibição da fila ativa ordenada cronologicamente (FIFO) no painel KDS do depósito.

## 3. Pendências e Próximos Passos (Semanas 2 e 3)

| Pendência / Próximo Incremento | Ação planejada | Responsável(is) |
| --- | --- | --- |
| Transição de status e concorrência (RF07) | Criar rota `PATCH /api/pedidos/[id]/status` com trava transacional (`Solicitado → Em corte → Pronto`) impedindo dois operadores no mesmo corte. A interface do depósito já está pronta, com a chamada simulada (ver seção 4) | Caio e Isabelly |
| Alerta sonoro no depósito (RF06 / RNF05) | Implementar alerta sonoro com controle de volume e botão visível `Ativar/Testar Som` no painel KDS | Pedro e Caio |
| Atualização em tempo quase real (RF08 / RNF02) | Adicionar polling curto ou SSE (`< 3s`) e reconexão automática no painel do depósito e tela do vendedor | Caio e Pedro |
| Concluídos do Dia e Edição/Cancelamento (RF09, RF10) | Criar aba/filtro de pedidos `Pronto` e permitir editar/cancelar apenas enquanto `Solicitado` | Pedro, Caio e Isabelly |
| Hospedagem e validação na Ferramental | Publicar ambiente online (Vercel + PostgreSQL gerenciado) e realizar teste piloto no balcão/depósito com a equipe da loja | Toda a equipe (ponte: Caio e Rafaela) |

## 4. Integração da Transição de Status (RF07)

O painel do depósito já tem os botões **Iniciar corte** e **Marcar pronto**, o modal do operador responsável e o alerta de conflito. Enquanto a rota não existe, [`src/lib/status-pedido-mock.ts`](../src/lib/status-pedido-mock.ts) simula a API no `localStorage` do navegador.

### Contrato esperado pelo front-end

`PATCH /api/pedidos/[id]/status`

```json
{ "statusNovo": "EM_CORTE", "responsavel": "João Batista" }
```

- `statusNovo`: `EM_CORTE` (a partir de `SOLICITADO`) ou `PRONTO` (a partir de `EM_CORTE`).
- `responsavel`: nome do operador, obrigatório, com até 100 caracteres. Corresponde à coluna `historico_status_corte.responsavel`.

| Resposta | Comportamento da tela |
| --- | --- |
| `2xx` | Recarrega a fila. O corpo da resposta não é usado. |
| `409` | Mostra "Este pedido já foi atualizado por outro operador" e recarrega a fila. Deve ser devolvido quando o pedido não estiver mais no status de origem esperado. |
| Outros erros | Mostra no modal a mensagem de `{ "erro": "..." }` ou, na ausência dela, um texto genérico. |

### Como desligar a simulação

1. Alterar `STATUS_API_SIMULADA` para `false` em [`src/lib/status-pedido.ts`](../src/lib/status-pedido.ts).
2. Validar o fluxo com a rota real.
3. Remover a constante, o arquivo `status-pedido-mock.ts` e seus usos em `PainelDepositoClient.tsx` e `FormularioPedido.tsx`.

Para testar o conflito durante a simulação, abra `/deposito` em duas abas do mesmo navegador, inicie um corte na primeira e tente iniciar o mesmo pedido na segunda sem atualizar a página.
