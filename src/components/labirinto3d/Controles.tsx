"use client";

import { useEffect } from "react";
import type { Movimento } from "./estado";

/**
 * Teclado, em movimento contínuo: enquanto as setas ou WASD estão pressionadas, o novelo anda
 * naquela direção (com peso, no Novelo.tsx). Soltar faz ele deslizar até parar.
 * Como a câmera tem ângulo fixo, "para cima" na tela é sempre o norte do labirinto.
 * Esc ou Enter saem da visão do personagem.
 */
const DIRECAO: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function useTeclado({ movimento, aoAndar, aoSairDaLeitura, ativo }: {
  movimento: React.MutableRefObject<Movimento>;
  aoAndar: () => void;
  aoSairDaLeitura: () => void;
  ativo: boolean;
}) {
  useEffect(() => {
    if (!ativo) return;
    const apertadas = new Set<string>();
    const atualizar = () => {
      let x = 0, y = 0;
      for (const c of apertadas) { const d = DIRECAO[c]; if (d) { x += d[0]; y += d[1]; } }
      movimento.current.teclas = { x: Math.sign(x), y: Math.sign(y) };
    };
    const descer = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "Escape" || e.key === "Enter") { aoSairDaLeitura(); return; }
      if (!DIRECAO[e.code]) return;
      e.preventDefault();
      if (!apertadas.has(e.code)) { apertadas.add(e.code); atualizar(); aoAndar(); }
    };
    const subir = (e: KeyboardEvent) => { if (apertadas.delete(e.code)) atualizar(); };
    const perdeuFoco = () => { apertadas.clear(); atualizar(); };
    window.addEventListener("keydown", descer);
    window.addEventListener("keyup", subir);
    window.addEventListener("blur", perdeuFoco);
    return () => {
      window.removeEventListener("keydown", descer);
      window.removeEventListener("keyup", subir);
      window.removeEventListener("blur", perdeuFoco);
    };
  }, [movimento, aoAndar, aoSairDaLeitura, ativo]);
}
