"use client";

import { useEffect } from "react";
import { PASSO, livre, type Direcao } from "@/lib/planta";
import { PLANTA, type Movimento } from "./estado";

/**
 * Teclado: setas ou WASD andam um bloco por toque (segurar repete, pelo próprio teclado).
 * Esc ou Enter saem da visão do personagem.
 * Clicar ou tocar no chão é tratado na cena (Cena.tsx), que chama `irPara`.
 */
const TECLAS: Record<string, Direcao> = {
  ArrowUp: "norte", KeyW: "norte",
  ArrowRight: "leste", KeyD: "leste",
  ArrowDown: "sul", KeyS: "sul",
  ArrowLeft: "oeste", KeyA: "oeste",
};

export function useTeclado({ movimento, aoAndar, aoSairDaLeitura, ativo }: {
  movimento: React.MutableRefObject<Movimento>;
  aoAndar: () => void;
  aoSairDaLeitura: () => void;
  ativo: boolean;
}) {
  useEffect(() => {
    if (!ativo) return;
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape" || e.key === "Enter") { aoSairDaLeitura(); return; }
      const d = TECLAS[e.code];
      if (!d) return;
      e.preventDefault();
      const m = movimento.current;
      // anda a partir do último destino já na fila, para as teclas se somarem
      const de = m.fila[m.fila.length - 1] ?? m.bloco;
      if (m.fila.length > 2) return;
      const prox = { x: de.x + PASSO[d].x, y: de.y + PASSO[d].y };
      if (!livre(PLANTA, prox)) return;
      m.fila.push(prox);
      aoAndar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [movimento, aoAndar, aoSairDaLeitura, ativo]);
}
