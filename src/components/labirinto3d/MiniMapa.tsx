"use client";

import { useEffect, useRef } from "react";
import type { Bloco } from "@/lib/planta";
import { PLANTA, type Movimento } from "./estado";

/**
 * Mini-mapa, no canto superior direito: a planta em traço simples, o fio já percorrido,
 * as salas e onde o visitante está. Tocar num ponto leva o novelo até lá.
 */

const TAM = 116;

export function MiniMapa({ trilha, movimento, aoTocar }: { trilha: Bloco[]; movimento: React.MutableRefObject<Movimento>; aoTocar: (b: Bloco) => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const trilhaRef = useRef(trilha);
  trilhaRef.current = trilha;

  useEffect(() => {
    const c = tela.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = TAM * dpr; c.height = TAM * dpr;
    const g = c.getContext("2d")!;
    const k = (TAM * dpr) / PLANTA.lado;
    let quadro = 0;
    const desenhar = () => {
      g.clearRect(0, 0, c.width, c.height);
      // muros
      g.fillStyle = "rgba(214,228,255,0.55)";
      for (let y = 0; y < PLANTA.lado; y++) for (let x = 0; x < PLANTA.lado; x++) if (PLANTA.parede[y][x]) g.fillRect(x * k, y * k, k + 0.5, k + 0.5);
      // salas e centro
      g.fillStyle = "rgba(111,155,255,0.9)";
      for (const s of PLANTA.salas) g.fillRect((s.meio.x - 0.5) * k, (s.meio.y - 0.5) * k, k, k);
      g.strokeStyle = "#f2b544"; g.lineWidth = 1.2 * dpr;
      g.strokeRect((PLANTA.centro.x - 1.5) * k, (PLANTA.centro.y - 1.5) * k, 3 * k, 3 * k);
      // o fio
      const t = trilhaRef.current;
      if (t.length > 1) {
        g.strokeStyle = "#f2b544"; g.lineWidth = 1.6 * dpr; g.lineJoin = "round";
        g.beginPath();
        t.forEach((b, i) => (i ? g.lineTo((b.x + 0.5) * k, (b.y + 0.5) * k) : g.moveTo((b.x + 0.5) * k, (b.y + 0.5) * k)));
        g.stroke();
      }
      // o visitante (a posição contínua do novelo)
      const m = movimento.current;
      const meio = (PLANTA.lado - 1) / 2;
      g.fillStyle = "#ffd987";
      g.beginPath();
      g.arc((m.pos.x + meio + 0.5) * k, (m.pos.z + meio + 0.5) * k, 2.6 * dpr, 0, Math.PI * 2);
      g.fill();
      quadro = requestAnimationFrame(desenhar);
    };
    desenhar();
    return () => cancelAnimationFrame(quadro);
  }, [movimento]);

  return (
    <canvas
      ref={tela}
      role="img"
      aria-label="Mapa do labirinto. Toque num ponto para ir até lá."
      className="h-[116px] w-[116px] cursor-pointer rounded-xl border border-white/15 bg-[#04102e]/70 p-1 backdrop-blur"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const k = r.width / PLANTA.lado;
        aoTocar({ x: Math.floor((e.clientX - r.left) / k), y: Math.floor((e.clientY - r.top) / k) });
      }}
    />
  );
}
