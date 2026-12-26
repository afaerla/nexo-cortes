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
  tipo_medida VARCHAR(20) NOT NULL CHECK (tipo_medida IN ('linear', 'bidimensional')),
  produto VARCHAR(160) NOT NULL CHECK (char_length(trim(produto)) > 0),
  medida_linear NUMERIC(10, 2) CHECK (medida_linear IS NULL OR medida_linear > 0),
  largura NUMERIC(10, 2) CHECK (largura IS NULL OR largura > 0),
  comprimento NUMERIC(10, 2) CHECK (comprimento IS NULL OR comprimento > 0),
  unidade VARCHAR(5) NOT NULL CHECK (unidade IN ('m', 'cm')),
  quantidade INTEGER NOT NULL CHECK (quantidade > 0),
  observacao VARCHAR(300),
  status VARCHAR(20) NOT NULL DEFAULT 'SOLICITADO' CHECK (
    status IN ('SOLICITADO', 'EM_CORTE', 'PRONTO', 'CANCELADO')
  ),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_dimensoes_por_tipo CHECK (
    (
      tipo_medida = 'linear'
      AND medida_linear IS NOT NULL
      AND largura IS NULL
      AND comprimento IS NULL
    )
    OR (
      tipo_medida = 'bidimensional'
      AND medida_linear IS NULL
      AND largura IS NOT NULL
      AND comprimento IS NOT NULL
    )
  )
);

-- Campos operacionais da Ferramental. O ALTER também atualiza bancos existentes.
ALTER TABLE pedidos_corte
  ADD COLUMN IF NOT EXISTS pedido_venda VARCHAR(40),
  ADD COLUMN IF NOT EXISTS local_material VARCHAR(20) NOT NULL DEFAULT 'expedicao'
    CONSTRAINT chk_pedidos_corte_local_material
    CHECK (local_material IN ('expedicao', 'conferencia'));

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
