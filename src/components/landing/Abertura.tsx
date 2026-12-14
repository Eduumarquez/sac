"use client";

import { useEffect, useState } from "react";
import { Logo } from "./Logo";

/**
 * Abertura curta: o símbolo se monta ponto a ponto, o ponto laranja acende e a página aparece.
 * Uma vez por visita; um clique pula; quem pede menos movimento não vê.
 */
export function Abertura() {
  const [estado, setEstado] = useState<"verificando" | "rodando" | "saindo" | "fim">("verificando");

  useEffect(() => {
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (parado || sessionStorage.getItem("abertura-vista")) { setEstado("fim"); return; }
    sessionStorage.setItem("abertura-vista", "1");
    setEstado("rodando");
    const a = window.setTimeout(() => setEstado("saindo"), 1500);
    const b = window.setTimeout(() => setEstado("fim"), 2200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  if (estado === "fim") return null;
  return (
    <div
      aria-hidden
      onClick={() => setEstado("fim")}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[var(--papel)] transition-[opacity,transform] duration-700 ease-[cubic-bezier(.7,0,.2,1)] ${estado === "saindo" ? "-translate-y-full" : ""} ${estado === "verificando" ? "opacity-100" : ""}`}
    >
      {estado !== "verificando" && <Logo tamanho={96} animar />}
    </div>
  );
}
