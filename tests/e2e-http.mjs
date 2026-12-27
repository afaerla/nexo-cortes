import assert from "node:assert/strict";

const BASE_URL = process.env.BASE_URL ?? "http://127.0.0.1:3000";

async function run() {
  // 1. Verificar páginas principais (SSR / rotas Next.js)
  for (const rota of ["/", "/vendedor", "/deposito"]) {
    const resp = await fetch(`${BASE_URL}${rota}`);
    assert.equal(
      resp.status,
      200,
      `Rota ${rota} deveria responder HTTP 200, recebeu ${resp.status}`
    );
    const html = await resp.text();
    assert.ok(
      html.includes("NEXO Cortes"),
      `Rota ${rota} deveria renderizar o cabeçalho NEXO Cortes`
    );
  }
  console.log("✔ Páginas /, /vendedor e /deposito responderam HTTP 200");

  // 2. Verificar endpoint /api/health conectado ao PostgreSQL
  const healthResp = await fetch(`${BASE_URL}/api/health`);
  assert.equal(healthResp.status, 200);
  const health = await healthResp.json();
  assert.equal(health.status, "ok");
  assert.equal(health.banco, "postgresql");
  console.log("✔ GET /api/health conectado ao PostgreSQL:", health.horarioServidor);

  // 3. Verificar bloqueio de pedido inválido (RF03)
  const invalidResp = await fetch(`${BASE_URL}/api/pedidos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vendedor: "",
      cliente: "",
      categoria: "fios_cabos_eletricos",
      produto: "",
      medida: -5,
      unidade: "m",
      quantidade: 0,
    }),
  });
  assert.equal(invalidResp.status, 400);
  const invalidBody = await invalidResp.json();
  assert.ok(invalidBody.erros?.vendedor);
  assert.ok(invalidBody.erros?.medida);
  console.log("✔ POST /api/pedidos bloqueou payload inválido com HTTP 400 (RF03)");

  // 4. Criar pedido linear válido (RF01, RF02, RF04)
  const createResp = await fetch(`${BASE_URL}/api/pedidos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vendedor: "Carlos Henrique",
      cliente: "Construtora Vale do Sol",
      categoria: "mangueiras_tubos",
      produto: 'Mangueira Trançada 1/2"',
      medida: 12.5,
      unidade: "m",
      quantidade: 2,
      localDoMaterial: "conferencia",
      observacao: "Teste E2E on-line",
      pedidoDeVenda: "PV-1042",
    }),
  });
  assert.equal(createResp.status, 201);
  const created = await createResp.json();
  assert.ok(created.pedido?.protocolo?.startsWith("#"));
  assert.equal(created.pedido?.status, "SOLICITADO");
  assert.equal(created.pedido?.local_material, "conferencia");
  assert.equal(created.pedido?.pedido_venda, "PV-1042");
  console.log(
    `✔ POST /api/pedidos criou protocolo ${created.pedido.protocolo} no PostgreSQL`
  );

  // 5. Consultar fila FIFO (RF05)
  const listResp = await fetch(`${BASE_URL}/api/pedidos`);
  assert.equal(listResp.status, 200);
  const list = await listResp.json();
  assert.ok(
    list.pedidos.some((p) => p.protocolo === created.pedido.protocolo),
    "Pedido criado deveria aparecer na fila ativa FIFO"
  );
  console.log(
    `✔ GET /api/pedidos retornou fila ativa FIFO com ${list.total} pedido(s)`
  );

  // 6. Consultar com filtro opcional por vendedor (?vendedor=...)
  const filterResp = await fetch(`${BASE_URL}/api/pedidos?vendedor=carlos`);
  assert.equal(filterResp.status, 200);
  const filtered = await filterResp.json();
  assert.ok(
    filtered.pedidos.some((p) => p.protocolo === created.pedido.protocolo),
    "Filtro ?vendedor=carlos deveria retornar o pedido de Carlos Henrique"
  );

  const emptyFilterResp = await fetch(
    `${BASE_URL}/api/pedidos?vendedor=vendedor_inexistente_xyz`
  );
  assert.equal(emptyFilterResp.status, 200);
  const emptyFiltered = await emptyFilterResp.json();
  assert.equal(emptyFiltered.total, 0);
  console.log("✔ GET /api/pedidos?vendedor=... filtrou corretamente (ILIKE)");
}

run().catch((err) => {
  console.error("✖ Falha no teste E2E HTTP:", err);
  process.exit(1);
});
