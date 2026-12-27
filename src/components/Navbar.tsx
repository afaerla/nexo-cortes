"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Início" },
  { href: "/vendedor", label: "Tela do Vendedor" },
  { href: "/deposito", label: "Painel do Depósito (KDS)" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="bg-nexo-navy text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-sm font-bold tracking-wider">
            NX
          </span>
          <div>
            <p className="text-base font-bold leading-tight">NEXO Cortes</p>
            <p className="text-xs text-sky-100">
              Ferramental · Solicitações sob medida
            </p>
          </div>
        </Link>

        <nav
          aria-label="Navegação principal"
          className="flex items-center gap-2"
        >
          {LINKS.map((item) => {
            const ativo = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  ativo
                    ? "bg-white text-nexo-navy shadow-sm"
                    : "text-sky-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
