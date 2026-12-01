"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { entrar } from "@/lib/sessao";

/** Abre o sistema direto no painel do dono, no modo demonstração. */
export function BotaoDemo({ children, className = "" }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        entrar({ papel: "demo", nome: "Demonstração" });
        router.push("/painel/");
      }}
    >
      {children}
    </button>
  );
}

/** Sobe até o topo. Como o fio acompanha a rolagem, ele se enrola de volta no caminho. */
export function VoltarAoComeco({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: parado ? "auto" : "smooth" });
      }}
    >
      {children}
    </button>
  );
}
