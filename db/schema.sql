-- ============================================================================
-- Equipe NEXO – Sistema Web de Solicitação de Cortes (Ferramental Ltda.)
-- Modelagem Relacional PostgreSQL (RF01, RF02, RF04, RF05, RNF06, RNF08)
-- Responsável pela modelagem: Isabelly Costa Silva
-- ============================================================================

SET TIME ZONE 'America/Bahia';

CREATE TABLE IF NOT EXISTS pedidos_corte (
  id BIGSERIAL PRIMARY KEY,
  vendedor VARCHAR(100) NOT NULL CHECK (char_length(trim(vendedor)) > 0),
  cliente VARCHAR(120) NOT NULL CHECK (char_length(trim(cliente)) > 0),
  categoria VARCHAR(40) NOT NULL CHECK (
    categoria IN (
      'fios_cabos_eletricos',
      'mangueiras_tubos',
      'correntes_cabos_aco',
      'cordas_cintas',
      'tubos_conexoes_fracionadas',
      'telas_alambrados',
      'lonas_plasticos'
    )
  ),
  produto VARCHAR(160) NOT NULL CHECK (char_length(trim(produto)) > 0),
  medida NUMERIC(10, 2) NOT NULL CHECK (medida > 0),
  unidade VARCHAR(5) NOT NULL CHECK (unidade IN ('m', 'cm')),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  pedido_venda VARCHAR(40),
  local_material VARCHAR(20) NOT NULL DEFAULT 'expedicao'
    CONSTRAINT chk_pedidos_corte_local_material
    CHECK (local_material IN ('expedicao', 'conferencia')),
  observacao VARCHAR(300),
  status VARCHAR(20) NOT NULL DEFAULT 'SOLICITADO' CHECK (
    status IN ('SOLICITADO', 'EM_CORTE', 'PRONTO', 'CANCELADO')
  ),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Campos operacionais da Ferramental e migração idempotente de bancos existentes
-- para medida linear única (lonas e telas possuem largura fixa por item).
ALTER TABLE pedidos_corte
  ADD COLUMN IF NOT EXISTS pedido_venda VARCHAR(40),
  ADD COLUMN IF NOT EXISTS local_material VARCHAR(20) NOT NULL DEFAULT 'expedicao';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_pedidos_corte_local_material'
      AND conrelid = 'pedidos_corte'::regclass
  ) THEN
    ALTER TABLE pedidos_corte
      ADD CONSTRAINT chk_pedidos_corte_local_material
      CHECK (local_material IN ('expedicao', 'conferencia'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'pedidos_corte'
      AND column_name = 'medida'
  ) THEN
    ALTER TABLE pedidos_corte ADD COLUMN medida NUMERIC(10, 2);

    IF EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name = 'pedidos_corte'
        AND column_name = 'medida_linear'
    ) THEN
      UPDATE pedidos_corte
      SET medida = COALESCE(medida_linear, comprimento, largura)
      WHERE medida IS NULL;
    END IF;

    ALTER TABLE pedidos_corte
      ALTER COLUMN medida SET NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_pedidos_corte_medida_positiva'
      AND conrelid = 'pedidos_corte'::regclass
  ) THEN
    ALTER TABLE pedidos_corte
      ADD CONSTRAINT chk_pedidos_corte_medida_positiva
      CHECK (medida > 0);
  END IF;
END
$$;

ALTER TABLE pedidos_corte
  DROP CONSTRAINT IF EXISTS chk_dimensoes_por_tipo,
  DROP COLUMN IF EXISTS tipo_medida,
  DROP COLUMN IF EXISTS medida_linear,
  DROP COLUMN IF EXISTS largura,
  DROP COLUMN IF EXISTS comprimento;

-- Auditoria de transições de status com timestamp em fuso local (RNF08 / RF07)
CREATE TABLE IF NOT EXISTS historico_status_corte (
  id BIGSERIAL PRIMARY KEY,
  pedido_id BIGINT NOT NULL REFERENCES pedidos_corte(id) ON DELETE CASCADE,
  status_anterior VARCHAR(20) CHECK (
    status_anterior IS NULL
    OR status_anterior IN ('SOLICITADO', 'EM_CORTE', 'PRONTO', 'CANCELADO')
  ),
  status_novo VARCHAR(20) NOT NULL CHECK (
    status_novo IN ('SOLICITADO', 'EM_CORTE', 'PRONTO', 'CANCELADO')
  ),
  responsavel VARCHAR(100) NOT NULL CHECK (char_length(trim(responsavel)) > 0),
  registrado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índice parcial para ordenação cronológica FIFO da fila ativa do depósito (RF05)
CREATE INDEX IF NOT EXISTS idx_pedidos_corte_fila_fifo
  ON pedidos_corte (criado_em ASC, id ASC)
  WHERE status IN ('SOLICITADO', 'EM_CORTE');

CREATE INDEX IF NOT EXISTS idx_historico_status_pedido
  ON historico_status_corte (pedido_id, registrado_em ASC);
