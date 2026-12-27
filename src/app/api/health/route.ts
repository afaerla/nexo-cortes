import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pool = getPool();
    const { rows } = await pool.query<{ agora: string }>(
      "SELECT NOW() AT TIME ZONE 'America/Bahia' AS agora",
    );

    return NextResponse.json({
      status: "ok",
      servico: "nexo-cortes",
      banco: "postgresql",
      fuso: "America/Bahia",
      horarioServidor: rows[0]?.agora ?? null,
    });
  } catch (error) {
    console.error("Erro na verificação de saúde do banco:", error);
    return NextResponse.json(
      {
        status: "erro",
        servico: "nexo-cortes",
        mensagem: "Não foi possível conectar ao banco PostgreSQL.",
      },
      { status: 503 },
    );
  }
}
