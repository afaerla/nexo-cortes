-- ============================================================================
-- Equipe NEXO – Consultas de Validação e Auditoria PostgreSQL (Semana 2)
-- Sistema Web de Solicitação de Cortes (Ferramental Ltda.)
-- Cobre: RF01, RF02, RF04, RF05, RF07, RNF06 e RNF08
-- ============================================================================

-- 1. Conferência de colunas do schema atual (medida linear única + campos Ferramental)
SELECT
  table_name,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('pedidos_corte', 'historico_status_corte')
ORDER BY table_name, ordinal_position;

-- 2. Conferência de constraints de integridade (CHECK, PK e FK)
SELECT
  conname AS constraint_name,
  conrelid::regclass::text AS tabela,
  pg_get_constraintdef(oid) AS definicao
FROM pg_constraint
WHERE conrelid IN ('pedidos_corte'::regclass, 'historico_status_corte'::regclass)
ORDER BY conrelid::regclass::text, conname;

-- 3. Conferência dos índices (incluindo o índice parcial da fila FIFO)
SELECT
  indexname,
  tablename,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('pedidos_corte', 'historico_status_corte')
ORDER BY tablename, indexname;

-- 4. Fila ativa do depósito em ordem FIFO (RF05 / RNF08 - America/Bahia)
SELECT
  '#' || lpad(id::text, 4, '0') AS protocolo,
  vendedor,
  cliente,
  categoria,
  produto,
  medida,
  unidade,
  quantidade,
  pedido_venda,
  local_material,
  status,
  to_char(criado_em AT TIME ZONE 'America/Bahia', 'DD/MM/YYYY HH24:MI:SS') AS criado_em_bahia
FROM pedidos_corte
WHERE status IN ('SOLICITADO', 'EM_CORTE')
ORDER BY criado_em ASC, id ASC;

-- 5. Busca recente por vendedor (compatível com GET /api/pedidos?modo=recentes&vendedor=...)
SELECT
  '#' || lpad(id::text, 4, '0') AS protocolo,
  vendedor,
  cliente,
  produto,
  medida,
  unidade,
  quantidade,
  status,
  to_char(criado_em AT TIME ZONE 'America/Bahia', 'DD/MM/YYYY HH24:MI:SS') AS criado_em_bahia
FROM pedidos_corte
WHERE vendedor ILIKE '%Carlos%'
ORDER BY criado_em DESC, id DESC
LIMIT 25;

-- 6. Integridade da auditoria: pedidos sem nenhum evento em historico_status_corte
-- Resultado esperado: 0 linhas
SELECT
  p.id,
  '#' || lpad(p.id::text, 4, '0') AS protocolo,
  p.status AS status_atual_pedido,
  COUNT(h.id) AS total_eventos_historico
FROM pedidos_corte p
LEFT JOIN historico_status_corte h ON h.pedido_id = p.id
GROUP BY p.id, p.status
HAVING COUNT(h.id) = 0;

-- 7. Linha do tempo completa de transições de status por pedido (RF07 / RNF08)
SELECT
  '#' || lpad(p.id::text, 4, '0') AS protocolo,
  h.status_anterior,
  h.status_novo,
  h.responsavel,
  to_char(h.registrado_em AT TIME ZONE 'America/Bahia', 'DD/MM/YYYY HH24:MI:SS') AS registrado_em_bahia
FROM historico_status_corte h
INNER JOIN pedidos_corte p ON p.id = h.pedido_id
ORDER BY p.id ASC, h.registrado_em ASC, h.id ASC;

-- 8. Consistência de dados: procura por registros fora das regras de negócio
-- Resultado esperado: 0 linhas
SELECT id, vendedor, cliente, categoria, medida, unidade, quantidade, local_material, status
FROM pedidos_corte
WHERE char_length(trim(vendedor)) = 0
   OR char_length(trim(cliente)) = 0
   OR char_length(trim(produto)) = 0
   OR medida <= 0
   OR quantidade <= 0
   OR unidade NOT IN ('m', 'cm')
   OR local_material NOT IN ('expedicao', 'conferencia')
   OR status NOT IN ('SOLICITADO', 'EM_CORTE', 'PRONTO', 'CANCELADO');

-- 9. Resumo operacional por status e local do material
SELECT
  status,
  local_material,
  COUNT(*) AS total_pedidos
FROM pedidos_corte
GROUP BY status, local_material
ORDER BY status, local_material;

-- 10. Distribuição de pedidos por categoria comercial (RF02)
SELECT
  categoria,
  COUNT(*) AS total_pedidos,
  SUM(quantidade) AS total_pecas
FROM pedidos_corte
GROUP BY categoria
ORDER BY total_pedidos DESC, categoria ASC;

-- 11. Verificação segura de transição atômica e conflito de concorrência (RF07)
-- Executa dentro de transação com ROLLBACK ao final para não alterar dados reais.
-- Ajuste o ID abaixo para um pedido atualmente com status 'SOLICITADO'.
/*
BEGIN;

UPDATE pedidos_corte
SET status = 'EM_CORTE', atualizado_em = NOW()
WHERE id = 1 AND status = 'SOLICITADO'
RETURNING id, status, atualizado_em;

-- Uma segunda tentativa com o mesmo status anterior esperado deve retornar 0 linhas
-- (situação que a API trata como HTTP 409 Conflict):
UPDATE pedidos_corte
SET status = 'EM_CORTE', atualizado_em = NOW()
WHERE id = 1 AND status = 'SOLICITADO'
RETURNING id, status;

INSERT INTO historico_status_corte (pedido_id, status_anterior, status_novo, responsavel)
VALUES (1, 'SOLICITADO', 'EM_CORTE', 'Operador Teste Validacao');

ROLLBACK;
*/

-- 12. Testes de bloqueio por constraint (comandos inválidos esperados para falhar)
-- Execute cada bloco isoladamente em banco de teste; o PostgreSQL deve rejeitar
-- todos os comandos com erro de violação de CHECK (SQLSTATE 23514).
/*
-- (a) medida <= 0 -> viola chk_pedidos_corte_medida_positiva
INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 0, 'm', 1, 'expedicao');

-- (b) quantidade <= 0 -> viola pedidos_corte_quantidade_check
INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 10, 'm', 0, 'expedicao');

-- (c) local_material inválido -> viola chk_pedidos_corte_local_material
INSERT INTO pedidos_corte (vendedor, cliente, categoria, produto, medida, unidade, quantidade, local_material)
VALUES ('Teste', 'Cliente Teste', 'fios_cabos_eletricos', 'Cabo 2,5mm', 10, 'm', 1, 'almoxarifado');

-- (d) status fora do CHECK -> viola pedidos_corte_status_check
UPDATE pedidos_corte
SET status = 'FINALIZADO'
WHERE id = 1;
*/
