-- ============================================================================
-- Dados iniciais de exemplo para desenvolvimento e demonstração (Ferramental)
-- ============================================================================

INSERT INTO pedidos_corte (
  vendedor,
  cliente,
  categoria,
  tipo_medida,
  produto,
  medida_linear,
  largura,
  comprimento,
  unidade,
  quantidade,
  pedido_venda,
  local_material,
  observacao,
  status
)
VALUES
  (
    'Carlos Henrique',
    'Construtora Vale do Sol',
    'fios_cabos_eletricos',
    'linear',
    'Cabo Flexível 2,5mm Preto (750V)',
    25.00,
    NULL,
    NULL,
    'm',
    2,
    'PV-1041',
    'expedicao',
    'Cliente aguardando no balcão',
    'SOLICITADO'
  ),
  (
    'Fernanda Alves',
    'Fazenda Boa Esperança',
    'telas_alambrados',
    'bidimensional',
    'Tela Galvanizada Malha 2" Fio 14',
    NULL,
    1.50,
    12.00,
    'm',
    1,
    'PV-1042',
    'conferencia',
    'Enrolar firme para transporte em picape',
    'SOLICITADO'
  ),
  (
    'Marcos Souza',
    'Oficina Central Juazeiro',
    'mangueiras_tubos',
    'linear',
    'Mangueira Trançada 1/2" Alta Pressão',
    8.50,
    NULL,
    NULL,
    'm',
    3,
    'PV-1043',
    'expedicao',
    NULL,
    'EM_CORTE'
  );

INSERT INTO historico_status_corte (pedido_id, status_anterior, status_novo, responsavel)
SELECT id, NULL, status, vendedor
FROM pedidos_corte
WHERE NOT EXISTS (
  SELECT 1 FROM historico_status_corte h WHERE h.pedido_id = pedidos_corte.id
);
