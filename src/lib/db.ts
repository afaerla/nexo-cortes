import { Pool } from "pg";

declare global {
  // Evita múltiplas instâncias do Pool durante hot-reload no Next.js em dev
  // eslint-disable-next-line no-var
  var __nexoPgPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__nexoPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "Variável DATABASE_URL não configurada. Consulte o arquivo .env.example."
      );
    }

    globalThis.__nexoPgPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  return globalThis.__nexoPgPool;
}

export async function closePool(): Promise<void> {
  if (globalThis.__nexoPgPool) {
    await globalThis.__nexoPgPool.end();
    globalThis.__nexoPgPool = undefined;
  }
}
