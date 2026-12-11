"use client";

import { useEffect, useRef } from "react";
import type { Bloco } from "@/lib/planta";
import { PLANTA, naPlanta, type Movimento } from "./estado";

/**
 * Mini-mapa, no canto superior direito, com cara de mapa antigo em tons de pedra.
 * Só mostra o que o visitante já viu (o resto do labirinto fica no escuro), o fio percorrido,
 * as câmaras descobertas e onde ele está. Tocar num ponto já visto leva o novelo até lá.
 */

const TAM = 120;
const VISTA = 3; // quantos blocos em volta do personagem ficam "vistos"

export function MiniMapa({ rastro, movimento, aoTocar }: {
  rastro: React.MutableRefObject<{ x: number; z: number }[]>;
  movimento: React.MutableRefObject<Movimento>;
  aoTocar: (b: Bloco) => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const visto = useRef<Uint8Array>(new Uint8Array(PLANTA.lado * PLANTA.lado));

  useEffect(() => {
    const c = tela.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = TAM * dpr; c.height = TAM * dpr;
    const g = c.getContext("2d")!;
    const k = (TAM * dpr) / PLANTA.lado;
    let quadro = 0;
    let ultimo = -1;
    const desenhar = () => {
      const m = movimento.current;
      // marca como visto o que está em volta do personagem
      const b = { x: Math.round(m.pos.x), y: Math.round(m.pos.y) };
      const kb = b.y * PLANTA.lado + b.x;
      if (kb !== ultimo) {
        ultimo = kb;
        for (let y = b.y - VISTA; y <= b.y + VISTA; y++) for (let x = b.x - VISTA; x <= b.x + VISTA; x++) {
          if (x >= 0 && y >= 0 && x < PLANTA.lado && y < PLANTA.lado) visto.current[y * PLANTA.lado + x] = 1;
        }
      }
      g.clearRect(0, 0, c.width, c.height);
      for (let y = 0; y < PLANTA.lado; y++) for (let x = 0; x < PLANTA.lado; x++) {
        if (!visto.current[y * PLANTA.lado + x]) continue;
        g.fillStyle = PLANTA.parede[y][x] ? "rgba(176,128,88,0.85)" : "rgba(60,36,22,0.9)";
        g.fillRect(x * k, y * k, k + 0.4, k + 0.4);
      }
      // câmaras já vistas
      for (const s of PLANTA.salas) {
        if (!visto.current[s.meio.y * PLANTA.lado + s.meio.x]) continue;
        g.strokeStyle = "rgba(255,190,110,0.9)"; g.lineWidth = 1 * dpr;
        g.strokeRect((s.meio.x - 2.5) * k, (s.meio.y - 2.5) * k, 5 * k, 5 * k);
      }
      // o fio
      const r = rastro.current;
      if (r.length > 1) {
        g.strokeStyle = "#f2b544"; g.lineWidth = 1.3 * dpr; g.lineJoin = "round";
        g.beginPath();
        r.forEach((p, i) => { const q = naPlanta(p.x, p.z); if (i) g.lineTo((q.x + 0.5) * k, (q.y + 0.5) * k); else g.moveTo((q.x + 0.5) * k, (q.y + 0.5) * k); });
        g.stroke();
      }
      // o visitante: uma brasa
      g.fillStyle = "#ffd987";
      g.shadowColor = "rgba(255,150,60,0.9)"; g.shadowBlur = 6 * dpr;
      g.beginPath(); g.arc((m.pos.x + 0.5) * k, (m.pos.y + 0.5) * k, 2.4 * dpr, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      quadro = requestAnimationFrame(desenhar);
    };
    desenhar();
    return () => cancelAnimationFrame(quadro);
  }, [movimento, rastro]);

  return (
    <canvas
      ref={tela}
      role="img"
      aria-label="Mapa do labirinto: mostra o que você já explorou. Toque num ponto para ir até lá."
      className="h-[120px] w-[120px] cursor-pointer rounded-lg border border-[#b0805a]/30 bg-[#120a06]/80 p-1 shadow-[0_0_30px_rgba(0,0,0,.6)]"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const k = r.width / PLANTA.lado;
        const b = { x: Math.floor((e.clientX - r.left) / k), y: Math.floor((e.clientY - r.top) / k) };
        // só dá para ir a um lugar já visto
        if (visto.current[b.y * PLANTA.lado + b.x]) aoTocar(b);
      }}
    />
  );
}
