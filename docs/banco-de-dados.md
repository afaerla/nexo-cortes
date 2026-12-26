# Banco de dados do NEXO Cortes

O NEXO Cortes usa PostgreSQL 16 ou superior. O [schema](../db/schema.sql) define a tabela de pedidos de corte e seu histórico de status. Cada pedido pode ter vários registros de histórico. O [seed](../db/seed.sql) inclui três pedidos da Ferramental para demonstração e desenvolvimento.

## Dicionário de dados

### `pedidos_corte`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | `BIGSERIAL` | Chave primária gerada por sequência. O aplicativo formata o ID como protocolo, por exemplo, `#0001`. |
| `vendedor` | `VARCHAR(100)` | Identificação obrigatória do vendedor. Deve conter texto. |
| `cliente` | `VARCHAR(120)` | Nome obrigatório do cliente. Deve conter texto. |
| `categoria` | `VARCHAR(40)` | Uma das sete categorias comerciais aceitas pelo schema. |
| `produto` | `VARCHAR(160)` | Descrição ou código obrigatório do produto. Deve conter texto. |
| `medida` | `NUMERIC(10,2)` | Comprimento/medida linear obrigatória do corte, maior que zero. |
| `unidade` | `VARCHAR(5)` | Obrigatória. Aceita `m` (metros) ou `cm` (centímetros). |
| `quantidade` | `INTEGER` | Quantidade obrigatória de peças, maior que zero. |
| `pedido_venda` | `VARCHAR(40)` | Referência opcional ao pedido de venda, por exemplo, `PV-1041`. |
| `local_material` | `VARCHAR(20)` | Obrigatório, com padrão `expedicao`. A constraint `chk_pedidos_corte_local_material` aceita `expedicao` ou `conferencia`. |
| `observacao` | `VARCHAR(300)` | Instruções adicionais opcionais. |
| `status` | `VARCHAR(20)` | Obrigatório, com padrão `SOLICITADO`. Também aceita `EM_CORTE`, `PRONTO` e `CANCELADO`. |
| `criado_em` | `TIMESTAMPTZ` | Instante obrigatório de criação, com padrão `NOW()`. |
| `atualizado_em` | `TIMESTAMPTZ` | Instante obrigatório da última atualização, com padrão `NOW()` na inserção. |

### `historico_status_corte`

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | `BIGSERIAL` | Chave primária gerada por sequência. |
| `pedido_id` | `BIGINT` | Chave estrangeira obrigatória para `pedidos_corte.id`. A exclusão do pedido remove seus registros de histórico por `ON DELETE CASCADE`. |
| `status_anterior` | `VARCHAR(20)` | Nulo no evento inicial. Quando preenchido, aceita os mesmos estados de `pedidos_corte.status`. |
| `status_novo` | `VARCHAR(20)` | Status obrigatório após o evento. Aceita os mesmos estados de `pedidos_corte.status`. |
| `responsavel` | `VARCHAR(100)` | Identificação obrigatória de quem registrou o evento. Deve conter texto. |
| `registrado_em` | `TIMESTAMPTZ` | Instante obrigatório do registro, com padrão `NOW()`. |

O índice `idx_historico_status_pedido` em `(pedido_id, registrado_em ASC)` dá suporte à consulta cronológica do histórico por pedido.

## Medida linear única (RF02 — validado com a Ferramental)

Após validação técnica com a empresa parceira, confirmou-se que **todos os sete grupos comerciais** (incluindo *telas e alambrados* e *lonas e plásticos*) utilizam **medida linear única** (`medida` = comprimento desejado + `unidade` + `quantidade` de peças), pois cada rolo/item já possui largura fixa cadastrada no produto.

## Persistência transacional (RF04 e RNF06)

O [repositório de pedidos](../src/lib/pedidos-repository.ts) abre uma transação com `BEGIN`, insere o pedido como `SOLICITADO` e grava o evento inicial com `status_anterior = NULL`. O PostgreSQL confirma as duas inserções em conjunto com `COMMIT`. Se uma inserção falhar, o `ROLLBACK` desfaz as gravações da transação (atomicidade). Os `CHECK`s, a chave primária e a chave estrangeira garantem a consistência dos dados.

## Fila ativa do depósito (RF05)

O índice parcial `idx_pedidos_corte_fila_fifo` abrange apenas pedidos com status `SOLICITADO` ou `EM_CORTE` e usa as mesmas colunas de ordenação da consulta da fila (`criado_em ASC, id ASC`).

```sql
SELECT id, criado_em, status, local_material
FROM pedidos_corte
WHERE status IN ('SOLICITADO', 'EM_CORTE')
ORDER BY criado_em ASC, id ASC;
```

## Fuso horário (RNF08)

`TIMESTAMPTZ` armazena o instante exato. A API serializa os horários em ISO 8601 e a interface os formata em `America/Bahia` (UTC-3), fuso da Ferramental em Juazeiro (BA).

## Aplicação do schema da Semana 1

Em um banco novo, execute `db/schema.sql` antes de `db/seed.sql`. Em um banco existente (como o Supabase em produção), o script é idempotente: cria `pedido_venda` e `local_material`, cria e preenche `medida` a partir de `COALESCE(medida_linear, comprimento, largura)` e remove as colunas bidimensionais antigas.
