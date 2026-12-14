"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { entrar } from "@/lib/sessao";

/** Abre o sistema em modo demonstração, direto no painel da academia. */
export function BotaoDemo({ variante = "cheio", className = "" }: { variante?: "cheio" | "claro" | "pequeno"; className?: string }) {
  const router = useRouter();
  function abrir() {
    entrar({ papel: "demo", nome: "Demonstração" });
    router.push("/painel/");
  }
  if (variante === "pequeno") {
    return (
      <button type="button" onClick={abrir} className={`rounded-full bg-[var(--tinta)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--cobalto)] ${className}`}>
        Ver demonstração
      </button>
    );
  }
  const cores = variante === "claro"
    ? "bg-white text-[var(--tinta)] hover:bg-[var(--papel)]"
    : "bg-[var(--cobalto)] text-white shadow-[0_10px_30px_-10px_rgba(35,64,255,.7)] hover:bg-[var(--tinta)]";
  return (
    <button type="button" onClick={abrir} className={`group inline-flex items-center gap-2 rounded-full py-3.5 pl-6 pr-5 text-base font-medium transition-colors ${cores} ${className}`}>
      Ver demonstração
      <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
    </button>
  );
}
