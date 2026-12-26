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
| `tipo_medida` | `VARCHAR(20)` | Obrigatório. Aceita `linear` ou `bidimensional`. |
| `produto` | `VARCHAR(160)` | Descrição ou código obrigatório do produto. Deve conter texto. |
| `medida_linear` | `NUMERIC(10,2)` | Medida positiva para cortes lineares. Nula nos bidimensionais. |
| `largura` | `NUMERIC(10,2)` | Largura positiva para cortes bidimensionais. Nula nos lineares. |
| `comprimento` | `NUMERIC(10,2)` | Comprimento positivo para cortes bidimensionais. Nulo nos lineares. |
| `unidade` | `VARCHAR(5)` | Obrigatória. Aceita `m` (metros) ou `cm` (centímetros). |
| `quantidade` | `INTEGER` | Quantidade obrigatória de peças, maior que zero. |
| `observacao` | `VARCHAR(300)` | Instruções adicionais opcionais. |
| `status` | `VARCHAR(20)` | Obrigatório, com padrão `SOLICITADO`. Também aceita `EM_CORTE`, `PRONTO` e `CANCELADO`. |
| `criado_em` | `TIMESTAMPTZ` | Instante obrigatório de criação, com padrão `NOW()`. |
| `atualizado_em` | `TIMESTAMPTZ` | Instante obrigatório da última atualização, com padrão `NOW()` na inserção. |
| `pedido_venda` | `VARCHAR(40)` | Referência opcional ao pedido de venda, por exemplo, `PV-1041`. |
| `local_material` | `VARCHAR(20)` | Obrigatório, com padrão `expedicao`. A constraint `chk_pedidos_corte_local_material` aceita `expedicao` ou `conferencia`. |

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

## Medidas por categoria (RF02)

| Tipo | Categorias | Constraint `chk_dimensoes_por_tipo` |
| --- | --- | --- |
| Linear | Fios e cabos elétricos, mangueiras e tubos, correntes e cabos de aço, cordas e cintas, tubos e conexões fracionadas | Exige `medida_linear`, com `largura` e `comprimento` nulos. |
| Bidimensional | Telas e alambrados, lonas e plásticos | Exige `largura` e `comprimento`, com `medida_linear` nula. |

A [validação da API](../src/lib/validacao.ts) determina o tipo de medida a partir da categoria. No PostgreSQL, os `CHECK`s validam o conjunto de categorias, a combinação de campos para o tipo gravado e a positividade de cada dimensão preenchida.

## Persistência transacional (RF04 e RNF06)

O [repositório de pedidos](../src/lib/pedidos-repository.ts) abre uma transação com `BEGIN`, insere o pedido como `SOLICITADO` e grava o evento inicial com `status_anterior = NULL`. O PostgreSQL confirma as duas inserções em conjunto com `COMMIT`. Se uma inserção falhar, o `ROLLBACK` desfaz as gravações da transação (atomicidade). Os `CHECK`s, a chave primária e a chave estrangeira garantem a consistência dos dados. O isolamento transacional impede que outras transações leiam gravações ainda em andamento. O PostgreSQL garante a durabilidade das gravações confirmadas.

A sequência do `id` pode deixar lacunas após rollbacks. O protocolo usa o ID atribuído ao pedido.

## Fila ativa do depósito (RF05)

O índice parcial `idx_pedidos_corte_fila_fifo` abrange apenas pedidos com status `SOLICITADO` ou `EM_CORTE` e usa as mesmas colunas de ordenação da consulta da fila. `criado_em ASC` coloca os pedidos mais antigos primeiro. `id ASC` desempata pedidos com o mesmo horário.

```sql
SELECT id, criado_em, status, local_material
FROM pedidos_corte
WHERE status IN ('SOLICITADO', 'EM_CORTE')
ORDER BY criado_em ASC, id ASC;
```

## Fuso horário (RNF08)

`TIMESTAMPTZ` armazena um instante. O PostgreSQL usa o fuso da sessão ao exibi-lo como texto. O `SET TIME ZONE 'America/Bahia'` do schema vale para a sessão que executa o script. A API serializa os horários dos pedidos em ISO 8601, e a interface os formata em `America/Bahia`, fuso da Ferramental em Juazeiro (BA).

## Aplicação do schema da Semana 1

Em um banco de desenvolvimento novo, execute `db/schema.sql` antes de `db/seed.sql`. Em um banco com pedidos existentes, `ADD COLUMN IF NOT EXISTS` permite reaplicar o schema. Os pedidos anteriores passam a ter `pedido_venda` nulo e `local_material` igual a `expedicao`.

Após o merge do PR da Semana 1, aplique o bloco `ALTER TABLE pedidos_corte` do schema no Supabase. O seed é destinado a ambientes de desenvolvimento e demonstração.
