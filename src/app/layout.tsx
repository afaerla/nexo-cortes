import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEXO Cortes · Ferramental",
  description:
    "Sistema Web de Solicitação de Cortes sob medida (padrão KDS) – Equipe NEXO (UNIVASF) para Ferramental Máquinas, Ferramentas e Parafusos Ltda.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          Equipe NEXO (UNIVASF · Núcleo Temático) · Parceiro: Ferramental
          Máquinas, Ferramentas e Parafusos Ltda. (Juazeiro-BA) · Etapa 4 –
          Desenvolvimento Incremental
        </footer>
      </body>
    </html>
  );
}
